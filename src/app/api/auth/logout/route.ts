import { NextResponse } from "next/server";
import { guardAuthOrigin } from "@/lib/auth/guards";
import { PRIVATE_HEADERS, clearSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request) {
  const rejection = guardAuthOrigin(request);
  if (rejection) return rejection;
  const response = NextResponse.json(
    { status: "ok" },
    { headers: PRIVATE_HEADERS },
  );
  clearSessionCookie(response);
  return response;
}
