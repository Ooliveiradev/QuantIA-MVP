import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAuthClient } from "@/lib/auth/client";

export const SESSION_COOKIE =
  process.env.NODE_ENV === "production"
    ? "__Host-quantia-session"
    : "quantia-session";
export const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};

export type BetaAccess =
  | { authorized: true; userId: string }
  | { authorized: false; status: 401 | 403 | 503; message: string };

export async function verifyBetaToken(token?: string): Promise<BetaAccess> {
  const auth = createAuthClient();
  if (!auth)
    return {
      authorized: false,
      status: 503,
      message: "O acesso à beta está temporariamente indisponível.",
    };
  if (!token)
    return {
      authorized: false,
      status: 401,
      message: "Entre novamente para continuar.",
    };

  try {
    const { data, error } = await auth.client.auth.getUser(token);
    if (error || !data.user) {
      return {
        authorized: false,
        status: error && (!error.status || error.status >= 500) ? 503 : 401,
        message:
          "Não foi possível validar a sessão. Entre novamente para continuar.",
      };
    }
    if (data.user.id !== auth.allowedUserId) {
      return {
        authorized: false,
        status: 403,
        message: "Esta conta não possui acesso à beta.",
      };
    }
    return { authorized: true, userId: data.user.id };
  } catch {
    return {
      authorized: false,
      status: 503,
      message: "O acesso à beta está temporariamente indisponível.",
    };
  }
}

export async function getBetaAccess(): Promise<BetaAccess> {
  const jar = await cookies();
  return verifyBetaToken(jar.get(SESSION_COOKIE)?.value);
}

export function accessDenied(
  access: Exclude<BetaAccess, { authorized: true }>,
) {
  return NextResponse.json(
    { status: "error" as const, message: access.message },
    { status: access.status, headers: PRIVATE_HEADERS },
  );
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: number,
) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(0, Math.floor(expiresAt - Date.now() / 1000)),
  });
}

export function clearSessionCookie(response: NextResponse) {
  setSessionCookie(response, "", 0);
}
