/**
 * Cabeçalhos de segurança HTTP da aplicação (issue #68).
 *
 * Vive fora de `next.config.ts` para ser testável de forma isolada: o config do
 * Next é carregado pelo runtime do framework e não pelo Vitest.
 *
 * Módulo intencionalmente sem dependências — `next.config.ts` o importa por
 * caminho relativo, antes de qualquer resolução de alias `@/*`.
 */

export type SecurityHeader = { key: string; value: string };

export type SecurityHeadersOptions = {
  /** Em desenvolvimento o Next precisa de `eval` e de WebSocket para o HMR. */
  isDevelopment: boolean;
  /**
   * `false` envia a CSP como `Report-Only`: o browser reporta violações sem
   * bloquear nada. É o modo de estreia pedido pela issue — a CSP só passa a
   * valer depois de observada em produção sem falso positivo.
   */
  enforceContentSecurityPolicy: boolean;
};

/** Dois anos, o mínimo exigido pela lista de preload do HSTS. */
const HSTS_MAX_AGE_SECONDS = 63_072_000;

/**
 * Monta a Content-Security-Policy.
 *
 * As fontes (Geist via `next/font/google` e Material Symbols via npm) são
 * servidas pelo próprio domínio — `next/font` baixa os arquivos em build e o
 * pacote `material-symbols` entra no bundle de CSS. Por isso `font-src 'self'`
 * basta e nenhum domínio do Google precisa ser liberado.
 */
export function buildContentSecurityPolicy(isDevelopment: boolean): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    "https://www.googletagmanager.com",
  ];
  const connectSrc = [
    "'self'",
    "https://identitytoolkit.googleapis.com",
    "https://securetoken.googleapis.com",
    "https://firebaseinstallations.googleapis.com",
    "https://firebase.googleapis.com",
    "https://www.googletagmanager.com",
    "https://*.google-analytics.com",
  ];

  if (isDevelopment) {
    // O runtime de desenvolvimento do Next avalia código do HMR dinamicamente.
    scriptSrc.push("'unsafe-eval'");
    connectSrc.push("ws:");
    // Only the local test emulator is allowed in development.
    if (process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9099")
      connectSrc.push("http://127.0.0.1:9099");
  }

  const directives: Record<string, string[] | null> = {
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    // Equivalente moderno de X-Frame-Options: DENY — bloqueia clickjacking.
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      "https://www.googletagmanager.com",
      "https://*.google-analytics.com",
    ],
    "font-src": ["'self'"],
    // O Next injeta estilos críticos inline; sem `unsafe-inline` a página perde
    // o CSS do primeiro paint.
    "style-src": ["'self'", "'unsafe-inline'"],
    "script-src": scriptSrc,
    "connect-src": connectSrc,
    // Em desenvolvimento a origem é http://localhost e o upgrade atrapalha.
    ...(isDevelopment ? {} : { "upgrade-insecure-requests": null }),
  };

  return Object.entries(directives)
    .map(([directive, values]) =>
      values === null ? directive : `${directive} ${values.join(" ")}`,
    )
    .join("; ");
}

export function buildSecurityHeaders({
  isDevelopment,
  enforceContentSecurityPolicy,
}: SecurityHeadersOptions): SecurityHeader[] {
  return [
    {
      // Ignorado pelo browser em respostas HTTP simples, então é seguro enviar
      // sempre: só passa a valer sob TLS, que é onde ele importa.
      key: "Strict-Transport-Security",
      value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains; preload`,
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Redundante com `frame-ancestors`, mantido para browsers antigos.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    },
    {
      key: enforceContentSecurityPolicy
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
      value: buildContentSecurityPolicy(isDevelopment),
    },
  ];
}
