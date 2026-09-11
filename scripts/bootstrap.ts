import dns from "node:dns";
import Module from "node:module";
import process from "node:process";

/**
 * Inicialização compartilhada para scripts CLI executados via Node.js/tsx.
 *
 * Configura:
 * 1. Resolução prioritária de IPv4 (evita timeout IPv6 com a API do Gemini no Windows).
 * 2. Bypass de importações "server-only" fora do ambiente do Next.js.
 * 3. Carregamento de variáveis de ambiente de `.env.local`.
 */

// Garante resolução IPv4 prioritária no Node.js no Windows
dns.setDefaultResultOrder("ipv4first");

// Permite importar módulos que declaram "server-only" em scripts CLI fora do Next.js
const originalRequire = Module.prototype.require;
(
  Module.prototype as unknown as {
    require: (id: string, ...args: unknown[]) => unknown;
  }
).require = function (this: unknown, id: string, ...args: unknown[]) {
  if (id === "server-only") return {};
  return (
    originalRequire as (id: string, ...args: unknown[]) => unknown
  ).apply(this, [id, ...args]);
};

try {
  (process as unknown as { loadEnvFile?: (path: string) => void }).loadEnvFile?.(".env.local");
} catch {
  // Ignora se .env.local não existir
}
