import "server-only";
import { ApiError, createPartFromBase64, createUserContent } from "@google/genai";
import { geminiClient, GEMINI_MODEL } from "./client";
import { EXTRACT_AMBIENTES_PROMPT } from "./prompt";
import { GEMINI_RESPONSE_SCHEMA, extractionResultSchema } from "./schema";
import type { ExtractionResult } from "@/types/extraction";

export type ExtractionErrorCode =
  | "EMPTY_RESPONSE"
  | "INVALID_JSON"
  | "NO_AMBIENTES_FOUND"
  | "RATE_LIMITED"
  | "SCHEMA_MISMATCH"
  | "TIMEOUT"
  | "UPSTREAM_ERROR";

const RATE_LIMIT_HTTP_STATUS = 429;

export class ExtractionError extends Error {
  constructor(
    message: string,
    readonly code: ExtractionErrorCode,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "ExtractionError";
  }
}

interface ExtractAmbientesOptions {
  /** Tempo máximo (ms) aguardando a resposta do Gemini antes de abortar a chamada. */
  timeoutMs?: number;
}

/**
 * Envia o PDF da planta ao Gemini, força a saída em JSON via Structured Output e
 * valida a resposta contra `extractionResultSchema` antes de repassá-la adiante.
 */
export async function extractAmbientes(
  pdfBuffer: Buffer,
  { timeoutMs }: ExtractAmbientesOptions = {},
): Promise<ExtractionResult> {
  const abortController = new AbortController();
  const timeoutId = timeoutMs
    ? setTimeout(() => abortController.abort(), timeoutMs)
    : undefined;

  let response: Awaited<ReturnType<typeof geminiClient.models.generateContent>>;
  try {
    response = await geminiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: createUserContent([
        EXTRACT_AMBIENTES_PROMPT,
        createPartFromBase64(pdfBuffer.toString("base64"), "application/pdf"),
      ]),
      config: {
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        abortSignal: abortController.signal,
      },
    });
  } catch (error) {
    if (abortController.signal.aborted) {
      throw new ExtractionError(
        "Tempo limite excedido ao consultar o Gemini.",
        "TIMEOUT",
        error,
      );
    }
    if (error instanceof ApiError && error.status === RATE_LIMIT_HTTP_STATUS) {
      throw new ExtractionError(
        "O serviço de IA está com alta demanda no momento. Aguarde alguns instantes e tente novamente.",
        "RATE_LIMITED",
        error,
      );
    }
    throw new ExtractionError(
      "O serviço de IA está indisponível no momento. Tente novamente em instantes.",
      "UPSTREAM_ERROR",
      error,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const text = response.text;
  if (!text) {
    throw new ExtractionError(
      "O Gemini retornou uma resposta vazia.",
      "EMPTY_RESPONSE",
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch (cause) {
    throw new ExtractionError(
      "A resposta do Gemini não é um JSON válido.",
      "INVALID_JSON",
      cause,
    );
  }

  const result = extractionResultSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new ExtractionError(
      "A resposta do Gemini não corresponde ao schema esperado.",
      "SCHEMA_MISMATCH",
      result.error,
    );
  }

  if (result.data.ambientes.length === 0) {
    throw new ExtractionError(
      "Não conseguimos identificar nenhum ambiente nesta planta. Verifique se o PDF não está em branco ou ilegível e tente novamente.",
      "NO_AMBIENTES_FOUND",
    );
  }

  return result.data;
}
