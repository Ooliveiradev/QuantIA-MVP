"use client";

import { useCallback, useRef, useState } from "react";

import { validatePdfFile } from "@/lib/upload/validation";
import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { ExtractionResult } from "@/types/extraction";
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

  return { state, selectedFileName, selectFile, reset };
}

export { useFileUpload };
