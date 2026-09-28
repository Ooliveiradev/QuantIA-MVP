import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { getFirebaseAdminAuth, getFirebaseAdminDb } from "./admin";

afterEach(() => vi.unstubAllEnvs());

it("falha fechado se um emulador for configurado em produção", () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099");
  expect(getFirebaseAdminAuth()).toBeNull();
  vi.stubEnv("FIREBASE_AUTH_EMULATOR_HOST", "");
  vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080");
  expect(getFirebaseAdminDb()).toBeNull();
});

it("recusa credenciais Admin de outro projeto", () => {
  vi.stubEnv("FIREBASE_AUTH_EMULATOR_HOST", "");
  vi.stubEnv("GOOGLE_APPLICATION_CREDENTIALS", "");
  vi.stubEnv(
    "FIREBASE_SERVICE_ACCOUNT_JSON",
    JSON.stringify({ project_id: "wrong-project" }),
  );
  expect(getFirebaseAdminAuth()).toBeNull();
});
