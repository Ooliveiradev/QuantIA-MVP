import "server-only";
import { createClient } from "@supabase/supabase-js";

/** One fresh, non-persistent client per operation; never share user sessions. */
export function createAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const allowedUserId = process.env.BETA_ALLOWED_USER_ID?.trim();
  if (
    !url ||
    !key ||
    !allowedUserId ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(allowedUserId)
  )
    return null;

  try {
    return {
      allowedUserId,
      client: createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: {
          fetch: (input, init) =>
            fetch(input, {
              ...init,
              cache: "no-store",
              signal: AbortSignal.timeout(10_000),
            }),
        },
      }),
    };
  } catch {
    return null;
  }
}
