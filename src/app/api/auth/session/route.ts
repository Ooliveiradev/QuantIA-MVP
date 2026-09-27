import { NextResponse } from "next/server";
import {
  getBetaAccess,
  accessDenied,
  PRIVATE_HEADERS,
} from "@/lib/auth/session";

export async function GET() {
  const access = await getBetaAccess();
  if (!access.authorized) return accessDenied(access);
  return NextResponse.json({ status: "ok" }, { headers: PRIVATE_HEADERS });
}
