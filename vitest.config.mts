import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // `**/e2e/**` e nao `e2e/**`: o segundo so casa a raiz, e deixava passar as
    // specs do Playwright dentro de .claude/worktrees/*/e2e/, que quebram no vitest.
    exclude: ["**/node_modules/**", "**/e2e/**", "**/.claude/**"],
  },
});
