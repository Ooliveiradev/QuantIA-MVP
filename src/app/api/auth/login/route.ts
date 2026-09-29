import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guardAuthOrigin,
  guardLoginRate,
  readLoginBody,
} from "@/lib/auth/guards";
import {
  PRIVATE_HEADERS,
  SESSION_DURATION_MS,
  getAllowedFirebaseUid,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth/session";

export const runtime = "nodejs";

const tokenInput = z.object({
  idToken: z.string().min(100).max(8192),
});

function failure(status: number, message: string) {
  const response = NextResponse.json(
    { status: "error", message },
    { status, headers: PRIVATE_HEADERS },
  );
  clearSessionCookie(response);
  return response;
}

export async function POST(request: Request) {
  const rejection = guardAuthOrigin(request) ?? guardLoginRate(request);
  if (rejection) return rejection;
  const allowedUid = getAllowedFirebaseUid();
  if (!allowedUid)
    return failure(503, "O acesso à beta está temporariamente indisponível.");

  const parsed = tokenInput.safeParse(await readLoginBody(request));
  const invalidMessage =
    "Não foi possível entrar. Confira os dados e seu acesso à beta.";
  if (!parsed.success) return failure(400, invalidMessage);

  let stage = "load-admin";
  try {
    const { getFirebaseAdminAuth } = await import("@/lib/firebase/admin");
    stage = "initialize-admin";
    const auth = getFirebaseAdminAuth();
    if (!auth)
      return failure(503, "O acesso à beta está temporariamente indisponível.");
    stage = "verify-token";
    const claims = await auth.verifyIdToken(parsed.data.idToken, true);
    const authTime = claims.auth_time;
    const recentlyAuthenticated =
      typeof authTime === "number" &&
      authTime <= Date.now() / 1000 &&
      Date.now() / 1000 - authTime < 5 * 60;
    if (
      claims.uid !== allowedUid ||
      claims.email_verified !== true ||
      !recentlyAuthenticated
    )
      return failure(401, invalidMessage);

    stage = "create-session";
    const session = await auth.createSessionCookie(parsed.data.idToken, {
      expiresIn: SESSION_DURATION_MS,
    });
    const response = NextResponse.json(
      { status: "ok" },
      { headers: PRIVATE_HEADERS },
    );
    setSessionCookie(response, session);
    return response;
  } catch (error) {
    const code = (error as { code?: string }).code;
    console.error("Firebase login failed", {
      stage,
      code: typeof code === "string" ? code : "unknown",
      name: error instanceof Error ? error.name : "unknown",
      ...(stage === "load-admin" && error instanceof Error
        ? { message: error.message.slice(0, 300) }
        : {}),
    });
    return failure(
      code?.startsWith("auth/") && code !== "auth/internal-error" ? 401 : 503,
      code?.startsWith("auth/") && code !== "auth/internal-error"
        ? invalidMessage
        : "Não foi possível entrar agora. Tente novamente em alguns instantes.",
    );
  }
}
