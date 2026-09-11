import { MAX_FILE_SIZE_BYTES } from "@/lib/upload/validation";
import { createRateLimiter } from "./rate-limit";
import {
  isAllowedOrigin,
  resolveClientIp,
  type GuardRejection,
} from "./request-guard";

const MULTIPART_OVERHEAD_BYTES = 512 * 1024;
export const MAX_REPORTE_BODY_BYTES =
  MAX_FILE_SIZE_BYTES + MULTIPART_OVERHEAD_BYTES;

const DEFAULT_REPORTE_RATE_LIMIT = 10;
const DEFAULT_REPORTE_WINDOW_MS = 10 * 60 * 1000;

export type ReporteRequestGuardOptions = {
  limit: number;
  windowMs: number;
  extraAllowedOrigins: string[];
  maxBodyBytes: number;
  now?: () => number;
};

export type ReporteRequestGuard = (request: Request) => GuardRejection | null;

export function createReporteRequestGuard(
  overrides: Partial<ReporteRequestGuardOptions> = {},
): ReporteRequestGuard {
  const appOrigin = process.env.APP_ORIGIN?.trim();
  const limit = overrides.limit ?? DEFAULT_REPORTE_RATE_LIMIT;
  const windowMs = overrides.windowMs ?? DEFAULT_REPORTE_WINDOW_MS;
  const extraAllowedOrigins =
    overrides.extraAllowedOrigins ?? (appOrigin ? [appOrigin] : []);
  const maxBodyBytes = overrides.maxBodyBytes ?? MAX_REPORTE_BODY_BYTES;

  const limiter = createRateLimiter({
    limit,
    windowMs,
    now: overrides.now,
  });

  return (request: Request): GuardRejection | null => {
    const { headers } = request;

    if (!isAllowedOrigin(headers, extraAllowedOrigins)) {
      return {
        status: 403,
        message: "Origem não autorizada.",
        headers: {},
      };
    }

    const contentLength = Number(headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
      return {
        status: 413,
        message: "Payload da requisição excede o limite máximo permitido.",
        headers: {},
      };
    }

    const clientIp = resolveClientIp(headers);
    const rateLimit = limiter.check(clientIp);

    if (!rateLimit.allowed) {
      return {
        status: 429,
        message:
          "Limite de requisições atingido. Aguarde alguns minutos antes de tentar novamente.",
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "X-RateLimit-Limit": String(limit),
          "X-RateLimit-Remaining": "0",
        },
      };
    }

    return null;
  };
}

export const guardReporteRequest = createReporteRequestGuard();
