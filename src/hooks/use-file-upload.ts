"use client";

import { useCallback, useRef, useState } from "react";

import { validatePdfFile } from "@/lib/upload/validation";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import { auditarAmbientes } from "@/lib/auditor/auditor";
import { salvarNoHistorico, type HistoricoItem } from "@/lib/history/storage";
import type { ProjetoAmostra } from "@/lib/samples/projects";
import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { ExtractionResult } from "@/types/extraction";
import type { ScopeItemId } from "@/types/scope";
import type { ExtractApiResponse } from "@/types/upload";

type UploadState =
  | { stage: "idle" }
  | { stage: "uploading" | "analyzing" | "calculating" }
  | {
      stage: "success";
      fileName: string;
      fileSize: number;
      resultado: ResultadoCalculo;
      inconsistencias: Inconsistencia[];
      extractionData?: ExtractionResult;
      promptVersion?: string;
      modelo?: string;
      multiDocumento?: import("@/types/multidocumento").ExtracaoMultiDocumento;
    }
  | { stage: "error"; message: string };

const ANALYZING_DELAY_MS = 1200;
const CALCULATING_DELAY_MS = 3500;

const NETWORK_ERROR_MESSAGE =
  "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.";
const SERVER_ERROR_MESSAGE =
  "Ocorreu um erro ao processar o arquivo. Tente novamente em instantes.";

function useFileUpload() {
  const [state, setState] = useState<UploadState>({ stage: "idle" });
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    setState({ stage: "idle" });
    setSelectedFileName(null);
  }, [clearTimers]);

  const selectFile = useCallback(
    async (file: File, scopeItemIds?: readonly import("@/types/scope").ScopeItemId[]) => {
      clearTimers();
      setSelectedFileName(file.name);

      let headerBytes: Uint8Array | undefined;
      try {
        if (typeof file.slice === "function") {
          const slice = await file.slice(0, 5).arrayBuffer();
          headerBytes = new Uint8Array(slice);
        }
      } catch {
        // Fallback defensivo se o browser/ambiente de teste não expuser slice/arrayBuffer
      }

      const validation = validatePdfFile(file, headerBytes);
      if (!validation.valid) {
        setState({ stage: "error", message: validation.message });
        return;
      }

      setState({ stage: "uploading" });

      timersRef.current.push(
        setTimeout(() => {
          setState((current) =>
            current.stage === "uploading" ? { stage: "analyzing" } : current,
          );
        }, ANALYZING_DELAY_MS),
        setTimeout(() => {
          setState((current) =>
            current.stage === "analyzing" ? { stage: "calculating" } : current,
          );
        }, CALCULATING_DELAY_MS),
      );

      try {
        const formData = new FormData();
        formData.append("file", file);
        if (scopeItemIds && scopeItemIds.length > 0) {
          formData.append("scope", JSON.stringify(scopeItemIds));
        }

        const response = await fetch("/api/extract", {
          method: "POST",
          body: formData,
        });

        clearTimers();

        if (!response.ok) {
          const payload = (await response
            .json()
            .catch(() => null)) as ExtractApiResponse | null;

          setState({
            stage: "error",
            message:
              payload?.status === "error"
                ? payload.message
                : SERVER_ERROR_MESSAGE,
          });
          return;
        }

        const payload = (await response
          .json()
          .catch(() => null)) as ExtractApiResponse | null;

        if (payload?.status !== "ok") {
          setState({
            stage: "error",
            message:
              payload?.status === "error"
                ? payload.message
                : SERVER_ERROR_MESSAGE,
          });
          return;
        }

        salvarNoHistorico({
          fileName: payload.fileName,
          areaTotalM2: payload.resultado.areaTotalM2,
          ambientesCount: payload.data.ambientes.length,
          resultado: payload.resultado,
          ambientes: payload.data.ambientes,
          inconsistencias: payload.inconsistencias,
        });

        setState({
          stage: "success",
          fileName: payload.fileName,
          fileSize: payload.fileSize,
          resultado: payload.resultado,
          inconsistencias: payload.inconsistencias,
          extractionData: payload.data,
          promptVersion: payload.promptVersion,
          modelo: payload.modelo,
        });
      } catch {
        clearTimers();
        setState({ stage: "error", message: NETWORK_ERROR_MESSAGE });
      }
    },
    [clearTimers],
  );

  const loadSampleProject = useCallback(
    (sample: ProjetoAmostra, scopeItemIds?: readonly ScopeItemId[]) => {
      clearTimers();
      setSelectedFileName(sample.fileName);
      const resultado = calcularQuantitativos(sample.ambientes, {
        scopeItemIds,
        peDireitoM: sample.peDireitoM,
        esquadrias: sample.esquadrias,
      });
      const inconsistencias = auditarAmbientes(sample.ambientes);

      const extractionData: ExtractionResult = {
        projeto: sample.titulo,
        ambientes: sample.ambientes,
        pe_direito_m: sample.peDireitoM,
        esquadrias: sample.esquadrias,
      };

      salvarNoHistorico({
        fileName: sample.fileName,
        areaTotalM2: resultado.areaTotalM2,
        ambientesCount: sample.ambientes.length,
        resultado,
        ambientes: sample.ambientes,
        inconsistencias,
        isSample: true,
      });

      setState({
        stage: "success",
        fileName: sample.fileName,
        fileSize: 1024 * 50,
        resultado,
        inconsistencias,
        extractionData,
        promptVersion: "v1.2-amostra",
        modelo: "Amostra Pré-auditada",
      });
    },
    [clearTimers],
  );

  const loadHistoryProject = useCallback(
    (item: HistoricoItem) => {
      clearTimers();
      setSelectedFileName(item.fileName);

      const extractionData: ExtractionResult = {
        projeto: item.fileName,
        ambientes: item.ambientes,
      };

      setState({
        stage: "success",
        fileName: item.fileName,
        fileSize: 1024 * 50,
        resultado: item.resultado,
        inconsistencias: item.inconsistencias,
        extractionData,
        promptVersion: "v1.2-historico",
        modelo: "Histórico Local",
      });
    },
    [clearTimers],
  );

  const processMultiFiles = useCallback(
    async (
      arquivos: Array<{ file: File; disciplina: import("@/types/multidocumento").DisciplinaDocumento }>,
      dataReferencia?: string,
      scopeItemIds?: readonly ScopeItemId[],
    ) => {
      clearTimers();
      setSelectedFileName(`${arquivos.length} pranchas`);
      setState({ stage: "uploading" });

      timersRef.current.push(
        setTimeout(() => {
          setState((current) =>
            current.stage === "uploading" ? { stage: "analyzing" } : current,
          );
        }, ANALYZING_DELAY_MS),
        setTimeout(() => {
          setState((current) =>
            current.stage === "analyzing" ? { stage: "calculating" } : current,
          );
        }, CALCULATING_DELAY_MS),
      );

      try {
        const formData = new FormData();
        const mapaDisc: Record<string, string> = {};
        for (const item of arquivos) {
          formData.append("files", item.file);
          mapaDisc[item.file.name] = item.disciplina;
        }
        formData.append("disciplinas", JSON.stringify(mapaDisc));

        if (dataReferencia) {
          formData.append("dataReferencia", dataReferencia);
        }
        if (scopeItemIds && scopeItemIds.length > 0) {
          formData.append("scope", JSON.stringify(scopeItemIds));
        }

        const response = await fetch("/api/extract", {
          method: "POST",
          body: formData,
        });

        clearTimers();

        if (!response.ok) {
          const payload = (await response
            .json()
            .catch(() => null)) as ExtractApiResponse | null;
          setState({
            stage: "error",
            message:
              payload?.status === "error"
                ? payload.message
                : SERVER_ERROR_MESSAGE,
          });
          return;
        }

        const payload = (await response
          .json()
          .catch(() => null)) as ExtractApiResponse | null;

        if (payload?.status !== "ok") {
          setState({
            stage: "error",
            message:
              payload?.status === "error"
                ? payload.message
                : SERVER_ERROR_MESSAGE,
          });
          return;
        }

        salvarNoHistorico({
          fileName: payload.fileName,
          areaTotalM2: payload.resultado.areaTotalM2,
          ambientesCount: payload.data.ambientes.length,
          resultado: payload.resultado,
          ambientes: payload.data.ambientes,
          inconsistencias: payload.inconsistencias,
        });

        setState({
          stage: "success",
          fileName: payload.fileName,
          fileSize: payload.fileSize,
          resultado: payload.resultado,
          inconsistencias: payload.inconsistencias,
          extractionData: payload.data,
          promptVersion: payload.promptVersion,
          modelo: payload.modelo,
          multiDocumento: payload.multiDocumento,
        });
      } catch {
        clearTimers();
        setState({ stage: "error", message: NETWORK_ERROR_MESSAGE });
      }
    },
    [clearTimers],
  );

  return {
    state,
    selectedFileName,
    selectFile,
    processMultiFiles,
    loadSampleProject,
    loadHistoryProject,
    reset,
  };
}

export { useFileUpload };
