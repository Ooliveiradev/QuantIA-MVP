import "server-only";
import { NextResponse } from "next/server";
import { createRateLimiter } from "@/lib/security/rate-limit";
import { resolveClientIp } from "@/lib/security/request-guard";
import { PRIVATE_HEADERS } from "@/lib/auth/session";

const loginLimiter = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });
const identityLimiter = createRateLimiter({
  limit: 10,
  windowMs: 10 * 60 * 1000,
});

/** Cookies require CSRF protection even when no JSON/body is submitted. */
export function guardAuthOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected =
    process.env.APP_ORIGIN?.trim() || new URL(request.url).origin;
  if (
    !origin ||
    origin !== expected ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return NextResponse.json(
      { status: "error" as const, message: "Origem não autorizada." },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }
  return null;
}

export function guardLoginRate(request: Request) {
  const rate = loginLimiter.check(resolveClientIp(request.headers));
  return rate.allowed
    ? null
    : NextResponse.json(
        {
          status: "error" as const,
          message:
            "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.",
        },
        {
          status: 429,
          headers: {
            ...PRIVATE_HEADERS,
            "Retry-After": String(rate.retryAfterSeconds),
          },
        },
      );
}

export function guardIdentityRate(
  userId: string,
  operation: "extract" | "reportes",
) {
  const rate = identityLimiter.check(`${operation}:${userId}`);
  return rate.allowed
    ? null
    : NextResponse.json(
        {
          status: "error" as const,
          message: "Limite de uso atingido. Aguarde alguns minutos.",
        },
        {
          status: 429,
          headers: {
            ...PRIVATE_HEADERS,
            "Retry-After": String(rate.retryAfterSeconds),
          },
        },
      );
}

/** Bound streamed bodies too: Content-Length is not trusted. */
export async function readLoginBody(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
