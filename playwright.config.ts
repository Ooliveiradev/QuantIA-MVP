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
  webServer: {
    command: `npx next dev --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      GEMINI_API_KEY: "e2e-placeholder-key",
    },
  },
});
