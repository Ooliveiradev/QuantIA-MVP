import { NextResponse } from "next/server";
import { z } from "zod";
import { createAuthClient } from "@/lib/auth/client";
import {
  guardAuthOrigin,
  guardLoginRate,
  readLoginBody,
} from "@/lib/auth/guards";
import {
  PRIVATE_HEADERS,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth/session";

const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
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
  const auth = createAuthClient();
  if (!auth)
    return failure(503, "O acesso à beta está temporariamente indisponível.");
  const parsed = credentials.safeParse(await readLoginBody(request));
  const invalidMessage =
    "Não foi possível entrar. Confira os dados e seu acesso à beta.";
  if (!parsed.success) return failure(400, invalidMessage);

  try {
    const { data, error } = await auth.client.auth.signInWithPassword(
      parsed.data,
    );
    if (error || !data.session)
      return failure(
        error && (!error.status || error.status >= 500) ? 503 : 401,
        invalidMessage,
      );

    // Authorize only an identity returned by Auth, never client email/metadata.
    const { data: verified, error: verificationError } =
      await auth.client.auth.getUser(data.session.access_token);
    if (verificationError || verified.user?.id !== auth.allowedUserId) {
      await auth.client.auth.admin
        .signOut(data.session.access_token, "local")
        .catch(() => undefined);
      return failure(401, invalidMessage);
    }
    const expiresAt = data.session.expires_at;
    if (!expiresAt || expiresAt <= Date.now() / 1000)
      return failure(401, invalidMessage);

    const response = NextResponse.json(
      { status: "ok" },
      { headers: PRIVATE_HEADERS },
    );
    setSessionCookie(response, data.session.access_token, expiresAt);
    return response;
  } catch {
    return failure(
      503,
      "Não foi possível entrar agora. Tente novamente em alguns instantes.",
    );
  }
}
