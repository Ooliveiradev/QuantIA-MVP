import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE =
  process.env.NODE_ENV === "production"
    ? "__Host-quantia-session"
    : "quantia-session";
export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
export const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};

export type BetaAccess =
  | { authorized: true; userId: string }
  | { authorized: false; status: 401 | 403 | 503; message: string };

export function getAllowedFirebaseUid(): string | null {
  const uid = process.env.FIREBASE_BETA_ALLOWED_UID?.trim();
  return uid && uid.length <= 128 && !/\s/.test(uid) ? uid : null;
}

export async function verifyBetaToken(token?: string): Promise<BetaAccess> {
  const allowedUid = getAllowedFirebaseUid();
  if (!allowedUid)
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
    const { getFirebaseAdminAuth } = await import("@/lib/firebase/admin");
    const auth = getFirebaseAdminAuth();
    if (!auth)
      return {
        authorized: false,
        status: 503,
        message: "O acesso à beta está temporariamente indisponível.",
      };
    const claims = await auth.verifySessionCookie(token, true);
    if (claims.uid !== allowedUid || claims.email_verified !== true) {
      return {
        authorized: false,
        status: 403,
        message: "Esta conta não possui acesso à beta.",
      };
    }
    return { authorized: true, userId: claims.uid };
  } catch (error) {
    const code = (error as { code?: string }).code;
    const invalid =
      code?.startsWith("auth/") &&
      !["auth/internal-error", "auth/invalid-credential"].includes(code);
    return {
      authorized: false,
      status: invalid ? 401 : 503,
      message:
        "Não foi possível validar a sessão. Entre novamente para continuar.",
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

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
