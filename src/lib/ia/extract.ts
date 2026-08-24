import "server-only";
import { createPartFromBase64, createUserContent } from "@google/genai";
import { geminiClient, GEMINI_MODEL } from "./client";
import { EXTRACT_AMBIENTES_PROMPT } from "./prompt";
import { GEMINI_RESPONSE_SCHEMA, extractionResultSchema } from "./schema";
import type { ExtractionResult } from "@/types/extraction";

export type ExtractionErrorCode =
  | "EMPTY_RESPONSE"
  | "INVALID_JSON"
  | "SCHEMA_MISMATCH"
  | "TIMEOUT"
  | "UPSTREAM_ERROR";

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

  try {
    const response = await geminiClient.models.generateContent({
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

    return result.data;
  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }
    if (abortController.signal.aborted) {
      throw new ExtractionError(
        "Tempo limite excedido ao consultar o Gemini.",
        "TIMEOUT",
        error,
      );
    }
    throw new ExtractionError(
      "Falha ao consultar o Gemini.",
      "UPSTREAM_ERROR",
      error,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
