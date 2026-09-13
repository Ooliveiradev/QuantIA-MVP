import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { ExtractionResult } from "@/types/extraction";

export type UploadStage =
  "idle" | "uploading" | "analyzing" | "calculating" | "success" | "error";

export type UploadErrorSource = "validation" | "network" | "server";

export type UploadError = {
  source: UploadErrorSource;
  message: string;
};

export type ExtractApiSuccessResponse = {
  status: "ok";
  fileName: string;
  fileSize: number;
  data: ExtractionResult;
  resultado: ResultadoCalculo;
  /** Inconsistências encontradas pelo Agente Auditor (Epic #6). Lista vazia quando não há alertas. */
  inconsistencias: Inconsistencia[];
  promptVersion?: string;
  modelo?: string;
  /** Metadados consolidados de ingestão multi-documento (Issue #87). */
  multiDocumento?: import("@/types/multidocumento").ExtracaoMultiDocumento;
  documentosProcessados?: import("@/types/multidocumento").DocumentoProcessadoInfo[];
};

export type ExtractApiErrorResponse = {
  status: "error";
  message: string;
};

export type ExtractApiResponse =
  ExtractApiSuccessResponse | ExtractApiErrorResponse;
