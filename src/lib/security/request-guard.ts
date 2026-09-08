/**
 * Guarda de borda da rota `/api/extract` (issue #67).
 *
 * Reúne as três verificações que precisam acontecer *antes* de o corpo da
 * requisição ser lido na memória e de a chave do Gemini ser gasta:
 * origem autorizada, tamanho do payload e limite de requisições por IP.
 */

import { MAX_FILE_SIZE_BYTES } from "@/lib/upload/validation";

import { createRateLimiter } from "./rate-limit";

export type GuardRejection = {
  status: number;
  message: string;
  headers: Record<string, string>;
};

export type ExtractRequestGuardOptions = {
  limit: number;
  windowMs: number;
  /** Origens aceitas além da própria origem da requisição (proxies, previews). */
  extraAllowedOrigins: string[];
  maxBodyBytes: number;
  now?: () => number;
};

/**
 * Margem sobre o limite do arquivo: o corpo é `multipart/form-data`, que
 * carrega boundaries e cabeçalhos de parte além dos bytes do PDF.
 */
const MULTIPART_OVERHEAD_BYTES = 512 * 1024;

export const MAX_REQUEST_BODY_BYTES =
  MAX_FILE_SIZE_BYTES + MULTIPART_OVERHEAD_BYTES;

const DEFAULT_RATE_LIMIT = 10;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

/**
 * `x-forwarded-for` pode vir como uma cadeia `cliente, proxy1, proxy2`; o
 * primeiro elemento é o cliente original.
 *
 * Requisições sem nenhum cabeçalho de IP (ambiente local, cliente direto) caem
 * num balde compartilhado em vez de escaparem do limite.
 */
export function resolveClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");

  if (forwardedFor) {
    const clientIp = forwardedFor.split(",")[0]?.trim();
    if (clientIp) return clientIp;
  }

  return headers.get("x-real-ip")?.trim() || "desconhecido";
}

/**
 * Defesa de CSRF no formato usado pelo próprio Next nas Server Actions:
 * comparar `Origin` com o host da requisição.
 *
 * Ausência de `Origin` é aceita — browsers sempre enviam esse cabeçalho em
 * `POST`, então quem não envia é cliente não-browser (curl, script), para quem
 * a barreira real é o rate limit e não a origem.
 */
export function isAllowedOrigin(
  headers: Headers,
  extraAllowedOrigins: string[],
): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;

  if (extraAllowedOrigins.includes(origin)) return true;

  const host = headers.get("host");
  if (!host) return false;

  return origin === `https://${host}` || origin === `http://${host}`;
}

/**
 * Rejeita pelo `Content-Length` anunciado, antes de `request.formData()` puxar
 * o corpo inteiro para a memória. Um corpo sem `Content-Length` (chunked)
 * segue adiante e é barrado depois pela validação do arquivo.
 */
export function exceedsMaxBodySize(
  headers: Headers,
  maxBodyBytes: number,
): boolean {
  const contentLength = Number(headers.get("content-length"));

  return Number.isFinite(contentLength) && contentLength > maxBodyBytes;
}

function readPositiveIntEnv(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveDefaultOptions(): ExtractRequestGuardOptions {
  const appOrigin = process.env.APP_ORIGIN?.trim();

  return {
    limit: readPositiveIntEnv("RATE_LIMIT_MAX_REQUESTS", DEFAULT_RATE_LIMIT),
    windowMs: readPositiveIntEnv(
      "RATE_LIMIT_WINDOW_MS",
      DEFAULT_RATE_LIMIT_WINDOW_MS,
    ),
    extraAllowedOrigins: appOrigin ? [appOrigin] : [],
    maxBodyBytes: MAX_REQUEST_BODY_BYTES,
  };
}

export type ExtractRequestGuard = (request: Request) => GuardRejection | null;

/**
 * Cria uma guarda com estado próprio. A rota usa a instância única exportada
 * abaixo; os testes criam a sua para não compartilhar contador entre casos.
 */
export function createExtractRequestGuard(
  overrides: Partial<ExtractRequestGuardOptions> = {},
): ExtractRequestGuard {
  const options = { ...resolveDefaultOptions(), ...overrides };
  const limiter = createRateLimiter({
    limit: options.limit,
    windowMs: options.windowMs,
    now: options.now,
  });

  return (request: Request): GuardRejection | null => {
    const { headers } = request;

    if (!isAllowedOrigin(headers, options.extraAllowedOrigins)) {
      return {
        status: 403,
        message: "Origem não autorizada.",
        headers: {},
      };
    }

    if (exceedsMaxBodySize(headers, options.maxBodyBytes)) {
      return {
        status: 413,
        message: "O arquivo excede o limite de 10MB.",
        headers: {},
      };
    }

    const rateLimit = limiter.check(resolveClientIp(headers));

    if (!rateLimit.allowed) {
      return {
        status: 429,
        message:
          "Muitas análises em pouco tempo. Aguarde alguns minutos e tente novamente.",
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      };
    }

    return null;
  };
}

export const guardExtractRequest = createExtractRequestGuard();
