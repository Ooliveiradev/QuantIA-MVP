import "server-only";
import {
  ApiError,
  createPartFromBase64,
  createUserContent,
} from "@google/genai";
import { geminiClient, GEMINI_MODEL } from "./client";
import { EXTRACT_AMBIENTES_PROMPT } from "./prompt";
import { GEMINI_RESPONSE_SCHEMA, extractionResultSchema } from "./schema";
import type {
  Ambiente,
  ExtractionResult,
  NivelConfianca,
} from "@/types/extraction";

/**
 * Calcula o nível de confiança determinístico do ambiente extraído.
 *
 * Em conformidade com a auditoria de extraibilidade (docs/EXTRAIBILIDADE.md)
 * e Issue #95, a autoavaliação da IA é desconsiderada por ser hiperconfiante (ruído).
 * A pontuação é atribuída matematicamente com base em regras objetivas:
 * - "alta": ambiente com nome e área numérica explícita lida na prancha (area_m2 > 0).
 * - "media": ambiente identificado pelo nome, porém com área ausente (area_m2 === null),
 *   demandando revisão e atenção do orçamentista.
 * - "baixa": ambiente com nome não identificado ou anômalo.
 */
export function calcularConfiancaAmbiente(
  ambiente: Omit<Ambiente, "confianca">,
): NivelConfianca {
  const nomeLimpo = ambiente.nome?.trim().toLowerCase() ?? "";
  const semNomeValido =
    !nomeLimpo ||
    nomeLimpo.includes("sem identificação") ||
    nomeLimpo.includes("não identificado") ||
    nomeLimpo.includes("desconhecido");

  if (semNomeValido) {
    return "baixa";
  }

  if (ambiente.area_m2 === null || ambiente.area_m2 <= 0) {
    return "media";
  }

  return "alta";
}

export type ExtractionErrorCode =
  | "EMPTY_RESPONSE"
  | "INVALID_JSON"
  | "MODEL_NOT_FOUND"
  | "NO_AMBIENTES_FOUND"
  | "RATE_LIMITED"
  | "SCHEMA_MISMATCH"
  | "TIMEOUT"
  | "UPSTREAM_ERROR";

const RATE_LIMIT_HTTP_STATUS = 429;
const MODEL_NOT_FOUND_HTTP_STATUS = 404;

/** A chave da API viaja na query string; nunca pode chegar a um log. */
function redigirSegredos(texto: string): string {
  return texto.replace(/key=[^&\s"']+/gi, "key=[REDACTED]");
}

/**
 * Registra a falha original do SDK antes de convertê-la em `ExtractionError`.
 * Sem isso, mensagens acionáveis da API do Google são descartadas: o 404 de
 * modelo descontinuado dizia qual modelo usar no lugar, e essa informação se
 * perdia antes de chegar a qualquer log (issue #75).
 */
function registrarFalhaDoGemini(error: unknown): void {
  const status = error instanceof ApiError ? error.status : undefined;
  const message = error instanceof Error ? error.message : String(error);

  console.error("[ia/extract] falha ao consultar o Gemini", {
    model: GEMINI_MODEL,
    status,
    message: redigirSegredos(message),
  });
}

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

export const TIMEOUT_ERROR_MESSAGE =
  "Tempo limite excedido ao analisar a planta. O arquivo pode ser muito complexo ou conter muitas pranchas. Tente enviar um PDF contendo apenas a prancha da planta baixa.";

function isTransientError(error: unknown): boolean {
  if (error instanceof ApiError) {
    // 503 (Service Unavailable / Spikes), 429 (Rate limit spike), 500 (Internal upstream error)
    return error.status === 503 || error.status === 429 || error.status === 500;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("fetch failed") ||
      msg.includes("econnreset") ||
      msg.includes("etimedout") ||
      msg.includes("network error")
    );
  }
  return false;
}

function calcularDelayComBackoff(tentativa: number, baseMs: number): number {
  const backoff = baseMs * Math.pow(2, tentativa - 1);
  const jitter = Math.floor(Math.random() * (baseMs * 0.2));
  return backoff + jitter;
}

function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      return reject(signal.reason ?? new Error("aborted"));
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason ?? new Error("aborted"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function tratarErroDefinitivo(error: unknown): never {
  if (
    error instanceof ApiError &&
    error.status === MODEL_NOT_FOUND_HTTP_STATUS
  ) {
    throw new ExtractionError(
      `O modelo de IA configurado (${GEMINI_MODEL}) não está disponível para esta conta. ` +
        "Isso é uma falha de configuração do servidor: repetir o envio não resolve. " +
        "Avise o responsável pelo sistema.",
      "MODEL_NOT_FOUND",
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
}

function processarRespostaGemini(
  response: Awaited<ReturnType<typeof geminiClient.models.generateContent>>,
): ExtractionResult {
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

  const ambientesComConfianca = result.data.ambientes.map((ambiente) => ({
    ...ambiente,
    confianca: ambiente.confianca ?? calcularConfiancaAmbiente(ambiente),
  }));

  return {
    ...result.data,
    ambientes: ambientesComConfianca,
  };
}

export interface ExtractAmbientesOptions {
  /** Tempo máximo (ms) aguardando a resposta do Gemini antes de abortar a chamada. */
  timeoutMs?: number;
  /** Número máximo de tentativas em caso de falhas transitórias (503, 429, rede). Default: 3 */
  maxRetries?: number;
  /** Delay base inicial para retry (ms). Default: 1000 */
  initialRetryDelayMs?: number;
}

/**
 * Envia o PDF da planta ao Gemini, força a saída em JSON via Structured Output e
 * valida a resposta contra `extractionResultSchema` antes de repassá-la adiante.
 * Implementa retry com backoff exponencial para contornar picos temporários (issue #78).
 */
export async function extractAmbientes(
  pdfBuffer: Buffer,
  {
    timeoutMs,
    maxRetries = 3,
    initialRetryDelayMs = 1000,
  }: ExtractAmbientesOptions = {},
): Promise<ExtractionResult> {
  const abortController = new AbortController();
  const timeoutId = timeoutMs
    ? setTimeout(() => abortController.abort(), timeoutMs)
    : undefined;

  let ultimoErro: unknown;

  try {
    for (let tentativa = 1; tentativa <= maxRetries; tentativa++) {
      try {
        const response = await geminiClient.models.generateContent({
          model: GEMINI_MODEL,
          contents: createUserContent([
            EXTRACT_AMBIENTES_PROMPT,
            createPartFromBase64(
              pdfBuffer.toString("base64"),
              "application/pdf",
            ),
          ]),
          config: {
            responseMimeType: "application/json",
            responseSchema: GEMINI_RESPONSE_SCHEMA,
            abortSignal: abortController.signal,
          },
        });

        return processarRespostaGemini(response);
      } catch (error) {
        if (error instanceof ExtractionError) {
          throw error;
        }

        if (abortController.signal.aborted) {
          throw new ExtractionError(TIMEOUT_ERROR_MESSAGE, "TIMEOUT", error);
        }

        ultimoErro = error;
        registrarFalhaDoGemini(error);

        // Se for erro definitivo (404, 400 etc.), falha imediatamente sem retry
        if (!isTransientError(error)) {
          tratarErroDefinitivo(error);
        }

        // Se atingiu a última tentativa, interrompe o loop
        if (tentativa === maxRetries) {
          break;
        }

        // Aguarda delay com backoff exponencial antes da próxima tentativa
        const delayMs = calcularDelayComBackoff(tentativa, initialRetryDelayMs);
        try {
          await sleepWithAbort(delayMs, abortController.signal);
        } catch (sleepErr) {
          if (abortController.signal.aborted) {
            throw new ExtractionError(
              TIMEOUT_ERROR_MESSAGE,
              "TIMEOUT",
              sleepErr,
            );
          }
        }
      }
    }

    // Esgotou todas as tentativas
    tratarErroDefinitivo(ultimoErro);
  } finally {
    clearTimeout(timeoutId);
  }
}
