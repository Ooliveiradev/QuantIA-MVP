#!/usr/bin/env node
/**
 * Verifica que nenhuma chave de servidor alcançou o bundle do browser (#63).
 *
 * `GEMINI_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY` são lidas apenas em módulos
 * marcados com `server-only`. Essa marcação quebra o build quando violada, mas
 * só cobre o caminho do import: uma leitura direta de `process.env` dentro de um
 * Client Component passaria batido. Este script fecha a lacuna olhando o
 * artefato final, que é onde a evidência realmente está.
 *
 * Roda depois de `next build`. Uso: `npm run security:bundle`.
 */

import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const BUNDLE_DIR = ".next/static";
const SCANNED_EXTENSIONS = [".js", ".mjs", ".css", ".json", ".map"];

/** Vazam por valor, não por nome: o Next substitui a leitura por `undefined`. */
const SERVER_ONLY_ENV_VARS = [
  "GEMINI_API_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "BETA_ALLOWED_USER_ID",
];

/**
 * Rede de segurança para quando o CI não tem os valores reais em mãos: procura
 * o formato conhecido de cada credencial.
 */
const SECRET_PATTERNS = [
  {
    label: "chave de API do Google (AIza…)",
    regex: /AIza[0-9A-Za-z_-]{35}/,
  },
  {
    label: "chave secreta do Supabase (sb_secret_…)",
    regex: /sb_secret_[A-Za-z0-9_-]{20,}/,
  },
  {
    // `c2VydmljZV9yb2xl` é "service_role" em base64url — o payload de um JWT de
    // service role do Supabase. A chave anônima não casa, e é pública por design.
    label: "JWT de service role do Supabase",
    regex: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*c2VydmljZV9yb2xl[A-Za-z0-9_-]*\./,
  },
];

async function collectBundleFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(dir, entry.name);

      if (entry.isDirectory()) return collectBundleFiles(path);

      return SCANNED_EXTENSIONS.some((ext) => entry.name.endsWith(ext))
        ? [path]
        : [];
    }),
  );

  return files.flat();
}

function buildMatchers() {
  const matchers = SECRET_PATTERNS.map(({ label, regex }) => ({
    label,
    test: (content) => regex.test(content),
  }));

  for (const name of SERVER_ONLY_ENV_VARS) {
    const value = process.env[name];

    // Valores curtos demais para serem uma credencial gerariam falso positivo.
    if (value && value.length >= 12) {
      matchers.push({
        label: `valor de ${name}`,
        test: (content) => content.includes(value),
      });
    }
  }

  return matchers;
}

async function main() {
  let files;

  try {
    files = await collectBundleFiles(BUNDLE_DIR);
  } catch {
    console.error(
      `Não encontrei "${BUNDLE_DIR}". Rode \`npm run build\` antes desta verificação.`,
    );
    process.exit(1);
  }

  const matchers = buildMatchers();
  const findings = [];

  for (const file of files) {
    const content = await readFile(file, "utf-8");

    for (const matcher of matchers) {
      if (matcher.test(content)) {
        findings.push({ file: relative(".", file), label: matcher.label });
      }
    }
  }

  if (findings.length > 0) {
    console.error("Segredo de servidor encontrado no bundle do browser:\n");
    for (const { file, label } of findings) {
      console.error(`  ${file} — ${label}`);
    }
    console.error(
      "\nA credencial exposta precisa ser rotacionada. Ver docs/CONVENTIONS.md.",
    );
    process.exit(1);
  }

  console.log(
    `Nenhum segredo de servidor no bundle (${files.length} arquivos verificados).`,
  );
}

await main();
