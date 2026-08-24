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
};

export type ExtractApiErrorResponse = {
  status: "error";
  message: string;
};

export type ExtractApiResponse =
  ExtractApiSuccessResponse | ExtractApiErrorResponse;
