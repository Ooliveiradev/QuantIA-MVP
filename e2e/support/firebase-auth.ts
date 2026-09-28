import type { APIRequestContext } from "@playwright/test";

/** Obtain a real emulator ID token; the application still verifies it normally. */
export async function emulatorIdToken(
  request: APIRequestContext,
  email = "beta@example.test",
) {
  const response = await request.post(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=e2e-public-placeholder",
    {
      data: { email, password: "synthetic-password", returnSecureToken: true },
    },
  );
  if (!response.ok())
    throw new Error(`Firebase emulator login: ${response.status()}`);
  const { idToken } = (await response.json()) as { idToken: string };
  return idToken;
}
