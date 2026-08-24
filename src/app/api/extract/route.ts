import { NextResponse } from "next/server";
import {
  extractAmbientes,
  ExtractionError,
  type ExtractionErrorCode,
} from "@/lib/ia/extract";

// Buffer/Node APIs são necessários para lidar com o PDF — não roda no Edge Runtime.
export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB
const GEMINI_TIMEOUT_MS = 55_000;

const HTTP_STATUS_BY_ERROR_CODE: Record<ExtractionErrorCode, number> = {
  EMPTY_RESPONSE: 502,
  INVALID_JSON: 502,
  SCHEMA_MISMATCH: 422,
  TIMEOUT: 504,
  UPSTREAM_ERROR: 502,
};

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Requisição deve ser multipart/form-data." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      {
        success: false,
        error: "Campo 'file' é obrigatório e deve ser um arquivo.",
      },
      { status: 400 },
    );
  }

  if (file.type !== "application/pdf") {
    return NextResponse.json(
      { success: false, error: "Apenas arquivos PDF são aceitos." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      {
        success: false,
        error: `Arquivo excede o tamanho máximo permitido de ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB.`,
      },
      { status: 413 },
    );
  }

  const pdfBuffer = Buffer.from(await file.arrayBuffer());

  try {
    const data = await extractAmbientes(pdfBuffer, {
      timeoutMs: GEMINI_TIMEOUT_MS,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof ExtractionError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: HTTP_STATUS_BY_ERROR_CODE[error.code] },
      );
    }
    return NextResponse.json(
      { success: false, error: "Erro inesperado ao processar o PDF." },
      { status: 500 },
    );
  }
}
