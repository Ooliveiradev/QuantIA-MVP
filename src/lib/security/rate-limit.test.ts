import { beforeEach, describe, expect, it } from "vitest";

import { createRateLimiter } from "./rate-limit";

const WINDOW_MS = 60_000;

describe("createRateLimiter", () => {
  let currentTime: number;

  function makeLimiter(limit = 3) {
    return createRateLimiter({
      limit,
      windowMs: WINDOW_MS,
      now: () => currentTime,
    });
  }

  beforeEach(() => {
    currentTime = 1_000_000;
  });

  it("permite requisições até o limite e informa o saldo restante", () => {
    const limiter = makeLimiter(3);

    expect(limiter.check("ip")).toEqual({ allowed: true, remaining: 2 });
    expect(limiter.check("ip")).toEqual({ allowed: true, remaining: 1 });
    expect(limiter.check("ip")).toEqual({ allowed: true, remaining: 0 });
  });

  it("bloqueia a requisição seguinte com o tempo de espera em segundos", () => {
    const limiter = makeLimiter(1);

    limiter.check("ip");
    currentTime += 10_000;

    expect(limiter.check("ip")).toEqual({
      allowed: false,
      retryAfterSeconds: 50,
    });
  });

  it("nunca devolve Retry-After zero no último instante da janela", () => {
    const limiter = makeLimiter(1);

    limiter.check("ip");
    currentTime += WINDOW_MS - 1;

    expect(limiter.check("ip")).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    });
  });

  it("libera novamente quando a janela expira", () => {
    const limiter = makeLimiter(1);

    limiter.check("ip");
    currentTime += WINDOW_MS;

    expect(limiter.check("ip")).toEqual({ allowed: true, remaining: 0 });
  });

  it("conta cada chave de forma independente", () => {
    const limiter = makeLimiter(1);

    limiter.check("ip-a");

    expect(limiter.check("ip-b")).toEqual({ allowed: true, remaining: 0 });
    expect(limiter.check("ip-a").allowed).toBe(false);
  });

  it("descarta janelas expiradas em vez de acumulá-las", () => {
    const limiter = makeLimiter(1);

    limiter.check("ip-antigo");
    currentTime += WINDOW_MS;
    // A escrita de uma janela nova é o gatilho da varredura.
    limiter.check("ip-novo");
    // Volta o relógio: só assim uma janela sobrevivente de "ip-antigo" ainda
    // estaria válida — é o que torna a remoção observável de fora.
    currentTime -= WINDOW_MS;

    // Se "ip-antigo" tivesse sobrevivido, a contagem dele ainda estaria em 1.
    expect(limiter.check("ip-antigo")).toEqual({ allowed: true, remaining: 0 });
  });
});
