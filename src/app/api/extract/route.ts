import { NextResponse } from "next/server";

import { auditarAmbientes } from "@/lib/auditor/auditor";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import { GEMINI_MODEL } from "@/lib/ia/client";
import {
  extractAmbientes,
  ExtractionError,
  type ExtractionErrorCode,
} from "@/lib/ia/extract";
import { EXTRACT_AMBIENTES_PROMPT_VERSION } from "@/lib/ia/prompt";
import { guardExtractRequest } from "@/lib/security/request-guard";
import { validatePdfFile } from "@/lib/upload/validation";
import type { ExtractApiResponse } from "@/types/upload";

// Buffer/Node APIs são necessários para lidar com o PDF — não roda no Edge Runtime.
export const runtime = "nodejs";
export const maxDuration = 60;

// 50s deixa 10s de margem de segurança antes do encerramento forçado da plataforma em 60s (issue #78).
const GEMINI_TIMEOUT_MS = 50_000;

const HTTP_STATUS_BY_ERROR_CODE: Record<ExtractionErrorCode, number> = {
  EMPTY_RESPONSE: 502,
  INVALID_JSON: 502,
  // Modelo indisponível é erro de configuração do servidor, não falha do upstream.
  MODEL_NOT_FOUND: 500,
  NO_AMBIENTES_FOUND: 422,
  RATE_LIMITED: 429,
  SCHEMA_MISMATCH: 422,
  TIMEOUT: 504,
  UPSTREAM_ERROR: 502,
};

export async function POST(request: Request) {
  // Antes de qualquer leitura do corpo: origem, tamanho e limite por IP (#67).
  const rejection = guardExtractRequest(request);

  if (rejection) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: rejection.message },
      { status: rejection.status, headers: rejection.headers },
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json<ExtractApiResponse>(
      {
        status: "error",
        message: "Não foi possível processar o arquivo enviado.",
      },
      { status: 400 },
    );
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: "Nenhum arquivo foi enviado." },
      { status: 400 },
    );
  }

  // Validação preliminar de metadados (extensão, MIME e tamanho máximo)
  const metaValidation = validatePdfFile(file);

  if (!metaValidation.valid) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: metaValidation.message },
      { status: 400 },
    );
  }

  const pdfBuffer = Buffer.from(await file.arrayBuffer());

  // Validação estrita de tipo real via assinatura de bytes (magic number %PDF-)
  const magicValidation = validatePdfFile(file, pdfBuffer);

  if (!magicValidation.valid) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: magicValidation.message },
      { status: 400 },
    );
  }

  const scopeRaw = formData.get("scope");
  let scopeItemIds: import("@/types/scope").ScopeItemId[] | undefined;
  if (typeof scopeRaw === "string" && scopeRaw.trim()) {
    try {
      const parsed = JSON.parse(scopeRaw);
      if (Array.isArray(parsed)) {
        scopeItemIds = parsed.filter(
          (id): id is import("@/types/scope").ScopeItemId =>
            typeof id === "string",
        );
      }
    } catch {
      // Ignora payload malformado e utiliza o escopo padrão
    }
  }

  try {
    const data = await extractAmbientes(pdfBuffer, {
      timeoutMs: GEMINI_TIMEOUT_MS,
    });
    const resultado = calcularQuantitativos(data.ambientes, {
      scopeItemIds,
      esquadrias: data.esquadrias,
      peDireitoM: data.pe_direito_m ?? undefined,
    });
    const inconsistencias = auditarAmbientes(data.ambientes);

    return NextResponse.json<ExtractApiResponse>({
      status: "ok",
      fileName: file.name,
      fileSize: file.size,
      data,
      resultado,
      inconsistencias,
      promptVersion: EXTRACT_AMBIENTES_PROMPT_VERSION,
      modelo: GEMINI_MODEL,
    });
  } catch (error) {
    if (error instanceof ExtractionError) {
      return NextResponse.json<ExtractApiResponse>(
        { status: "error", message: error.message },
        { status: HTTP_STATUS_BY_ERROR_CODE[error.code] },
      );
    }
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: "Erro inesperado ao processar o PDF." },
      { status: 500 },
    );
  }
}
