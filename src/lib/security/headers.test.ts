import { describe, expect, it } from "vitest";

import { buildContentSecurityPolicy, buildSecurityHeaders } from "./headers";

function headersMap(options: {
  isDevelopment: boolean;
  enforceContentSecurityPolicy: boolean;
}) {
  return new Map(
    buildSecurityHeaders(options).map(({ key, value }) => [key, value]),
  );
}

const PRODUCTION = {
  isDevelopment: false,
  enforceContentSecurityPolicy: true,
};

describe("buildSecurityHeaders", () => {
  it("envia HSTS com dois anos, subdomínios e preload", () => {
    expect(headersMap(PRODUCTION).get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
  });

  it("bloqueia sniffing de tipo, enquadramento e vazamento de referrer", () => {
    const headers = headersMap(PRODUCTION);

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
  });

  it("desabilita câmera, microfone e geolocalização", () => {
    const permissionsPolicy = headersMap(PRODUCTION).get("Permissions-Policy");

    expect(permissionsPolicy).toContain("camera=()");
    expect(permissionsPolicy).toContain("microphone=()");
    expect(permissionsPolicy).toContain("geolocation=()");
  });

  it("aplica a CSP em modo bloqueante quando habilitada", () => {
    const headers = headersMap(PRODUCTION);

    expect(headers.has("Content-Security-Policy")).toBe(true);
    expect(headers.has("Content-Security-Policy-Report-Only")).toBe(false);
  });

  it("usa Report-Only enquanto a CSP não é promovida", () => {
    const headers = headersMap({
      isDevelopment: false,
      enforceContentSecurityPolicy: false,
    });

    expect(headers.has("Content-Security-Policy-Report-Only")).toBe(true);
    expect(headers.has("Content-Security-Policy")).toBe(false);
  });
});

describe("buildContentSecurityPolicy", () => {
  it("restringe origens padrão, iframes e plugins", () => {
    const csp = buildContentSecurityPolicy(false);

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
  });

  it("serve as fontes do próprio domínio, sem liberar o Google Fonts", () => {
    const csp = buildContentSecurityPolicy(false);

    expect(csp).toContain("font-src 'self'");
    expect(csp).not.toContain("fonts.gstatic.com");
  });

  it("força upgrade para HTTPS apenas fora do desenvolvimento", () => {
    expect(buildContentSecurityPolicy(false)).toContain(
      "upgrade-insecure-requests",
    );
    expect(buildContentSecurityPolicy(true)).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("libera eval e WebSocket somente para o HMR do desenvolvimento", () => {
    expect(buildContentSecurityPolicy(true)).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy(true)).toContain("ws:");
    expect(buildContentSecurityPolicy(false)).not.toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy(false)).not.toContain("ws:");
  });

  it("permite só os endpoints necessários ao Firebase Auth e Analytics", () => {
    const csp = buildContentSecurityPolicy(false);
    expect(csp).toContain("https://identitytoolkit.googleapis.com");
    expect(csp).toContain("https://securetoken.googleapis.com");
    expect(csp).toContain("https://firebaseinstallations.googleapis.com");
    expect(csp).toContain("https://www.googletagmanager.com");
    expect(csp).toContain("https://*.google-analytics.com");
    expect(csp).not.toContain("http://127.0.0.1:9099");
  });
});
