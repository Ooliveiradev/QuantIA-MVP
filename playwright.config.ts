import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;

/**
 * Configuração do Playwright para os testes E2E (issue #40).
 * O servidor Next.js sobe com uma chave do Gemini falsa: os testes nunca
 * chegam à API real, pois interceptam a requisição `/api/extract` no
 * próprio browser (ver e2e/fixtures.ts), garantindo execuções
 * determinísticas e sem custo/latência de rede externa.
 */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/support/seed-firebase.mjs",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "line" : "html",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command:
        "npx -y firebase-tools@15.32.0 emulators:start --only auth,firestore --project quantia-d533b",
      url: "http://127.0.0.1:9099/",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npx next dev --port ${PORT}`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        GEMINI_API_KEY: "e2e-placeholder-key",
        NEXT_PUBLIC_FIREBASE_API_KEY: "e2e-public-placeholder",
        NEXT_PUBLIC_FIREBASE_APP_ID: "1:949042029362:web:e2e-placeholder",
        NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
        FIREBASE_SERVICE_ACCOUNT_JSON: "",
        GOOGLE_APPLICATION_CREDENTIALS: "",
        FIREBASE_BETA_ALLOWED_UID: "beta-e2e-user",
        APP_ORIGIN: baseURL,
        CSP_ENFORCE: "true",
      },
    },
  ],
});
