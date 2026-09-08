import { describe, expect, it } from "vitest";

import {
  createExtractRequestGuard,
  exceedsMaxBodySize,
  isAllowedOrigin,
  MAX_REQUEST_BODY_BYTES,
  resolveClientIp,
} from "./request-guard";

const APP_HOST = "quantia.app";

function makeRequest(headers: Record<string, string> = {}) {
  return new Request(`https://${APP_HOST}/api/extract`, {
    method: "POST",
    headers: { host: APP_HOST, ...headers },
  });
}

function makeGuard(overrides = {}) {
  return createExtractRequestGuard({
    limit: 2,
    windowMs: 60_000,
    extraAllowedOrigins: [],
    maxBodyBytes: MAX_REQUEST_BODY_BYTES,
    ...overrides,
  });
}

describe("resolveClientIp", () => {
  it("usa o primeiro endereço de x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.5, 70.41.3.18",
    });

    expect(resolveClientIp(headers)).toBe("203.0.113.5");
  });

  it("cai para x-real-ip quando não há x-forwarded-for", () => {
    expect(resolveClientIp(new Headers({ "x-real-ip": "203.0.113.9" }))).toBe(
      "203.0.113.9",
    );
  });

  it("usa um balde compartilhado quando nenhum IP é anunciado", () => {
    expect(resolveClientIp(new Headers())).toBe("desconhecido");
  });
});

describe("isAllowedOrigin", () => {
  it("aceita a origem que corresponde ao host da requisição", () => {
    const headers = new Headers({
      host: APP_HOST,
      origin: `https://${APP_HOST}`,
    });

    expect(isAllowedOrigin(headers, [])).toBe(true);
  });

  it("recusa origem de outro domínio", () => {
    const headers = new Headers({
      host: APP_HOST,
      origin: "https://atacante.example",
    });

    expect(isAllowedOrigin(headers, [])).toBe(false);
  });

  it("aceita origem extra configurada, como um domínio de preview", () => {
    const headers = new Headers({
      host: APP_HOST,
      origin: "https://preview.quantia.app",
    });

    expect(isAllowedOrigin(headers, ["https://preview.quantia.app"])).toBe(
      true,
    );
  });

  it("aceita requisição sem Origin, que não parte de um browser", () => {
    expect(isAllowedOrigin(new Headers({ host: APP_HOST }), [])).toBe(true);
  });
});

describe("exceedsMaxBodySize", () => {
  it("rejeita corpo maior que o limite anunciado em Content-Length", () => {
    const headers = new Headers({
      "content-length": String(MAX_REQUEST_BODY_BYTES + 1),
    });

    expect(exceedsMaxBodySize(headers, MAX_REQUEST_BODY_BYTES)).toBe(true);
  });

  it("aceita corpo exatamente no limite", () => {
    const headers = new Headers({
      "content-length": String(MAX_REQUEST_BODY_BYTES),
    });

    expect(exceedsMaxBodySize(headers, MAX_REQUEST_BODY_BYTES)).toBe(false);
  });

  it("aceita corpo sem Content-Length, barrado depois pela validação do arquivo", () => {
    expect(exceedsMaxBodySize(new Headers(), MAX_REQUEST_BODY_BYTES)).toBe(
      false,
    );
  });
});

describe("guardExtractRequest", () => {
  it("libera a requisição legítima dentro do limite", () => {
    const guard = makeGuard();

    expect(guard(makeRequest({ origin: `https://${APP_HOST}` }))).toBeNull();
  });

  it("responde 403 para origem não autorizada", () => {
    const guard = makeGuard();

    expect(guard(makeRequest({ origin: "https://atacante.example" }))).toEqual({
      status: 403,
      message: "Origem não autorizada.",
      headers: {},
    });
  });

  it("responde 413 antes de ler o corpo quando o payload excede o limite", () => {
    const guard = makeGuard();
    const rejection = guard(
      makeRequest({ "content-length": String(MAX_REQUEST_BODY_BYTES + 1) }),
    );

    expect(rejection?.status).toBe(413);
  });

  it("responde 429 com Retry-After quando o limite por IP estoura", () => {
    let currentTime = 0;
    const guard = makeGuard({ now: () => currentTime });
    const request = () => makeRequest({ "x-forwarded-for": "203.0.113.5" });

    expect(guard(request())).toBeNull();
    expect(guard(request())).toBeNull();

    currentTime = 15_000;
    expect(guard(request())).toEqual({
      status: 429,
      message:
        "Muitas análises em pouco tempo. Aguarde alguns minutos e tente novamente.",
      headers: { "Retry-After": "45" },
    });
  });

  it("conta o limite por IP, sem punir outro cliente", () => {
    const guard = makeGuard();
    const from = (ip: string) => makeRequest({ "x-forwarded-for": ip });

    guard(from("203.0.113.5"));
    guard(from("203.0.113.5"));

    expect(guard(from("203.0.113.5"))?.status).toBe(429);
    expect(guard(from("198.51.100.7"))).toBeNull();
  });

  it("não gasta cota do limite em requisição já rejeitada pela origem", () => {
    const guard = makeGuard();
    const ip = "203.0.113.5";

    guard(
      makeRequest({
        origin: "https://atacante.example",
        "x-forwarded-for": ip,
      }),
    );

    expect(guard(makeRequest({ "x-forwarded-for": ip }))).toBeNull();
    expect(guard(makeRequest({ "x-forwarded-for": ip }))).toBeNull();
    expect(guard(makeRequest({ "x-forwarded-for": ip }))?.status).toBe(429);
  });
});
