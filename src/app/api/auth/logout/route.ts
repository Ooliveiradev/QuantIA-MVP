import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAuthClient } from "@/lib/auth/client";
import { guardAuthOrigin } from "@/lib/auth/guards";
import {
  SESSION_COOKIE,
  PRIVATE_HEADERS,
  clearSessionCookie,
} from "@/lib/auth/session";

export async function POST(request: Request) {
  const rejection = guardAuthOrigin(request);
  if (rejection) return rejection;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const auth = createAuthClient();
  if (token && auth) {
    // Best effort revocation at the provider; local logout always clears cookies.
    await auth.client.auth.admin.signOut(token, "local").catch(() => undefined);
  }
  const response = NextResponse.json(
    { status: "ok" },
    { headers: PRIVATE_HEADERS },
  );
  clearSessionCookie(response);
  return response;
}
