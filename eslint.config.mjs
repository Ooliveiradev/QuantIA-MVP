import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettierConfig from "eslint-config-prettier";

/**
 * Variáveis `NEXT_PUBLIC_` são embutidas no bundle do browser: o valor vira
 * público. Publicar é uma decisão de segurança, então cada nova variável passa
 * por esta lista antes de existir (issue #63).
 */
const PUBLIC_ENV_ALLOWLIST = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID",
  "NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST",
];

// Só `process.env.NOME` é substituído em build pelo Next — acesso por colchetes
// não chega ao browser com valor, então a notação de ponto cobre o que importa.
const UNAPPROVED_PUBLIC_ENV_SELECTOR =
  "MemberExpression[object.object.name='process'][object.property.name='env']" +
  "[property.name=/^NEXT_PUBLIC_/]" +
  `:not([property.name=/^(${PUBLIC_ENV_ALLOWLIST.join("|")})$/])`;

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Desativa regras de formatação do ESLint que conflitam com o Prettier.
  prettierConfig,
  {
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: UNAPPROVED_PUBLIC_ENV_SELECTOR,
          message:
            "Variável NEXT_PUBLIC_ não aprovada: o valor vai para o bundle do browser. " +
            "Se ela precisa mesmo ser pública, adicione-a a PUBLIC_ENV_ALLOWLIST em eslint.config.mjs; " +
            "se for segredo, remova o prefixo e leia-a só no servidor.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    // Worktrees do Claude Code: copias completas do projeto, incluindo node_modules.
    ".claude/**",
  ]),
]);

export default eslintConfig;
