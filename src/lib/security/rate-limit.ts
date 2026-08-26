/**
 * Rate limiting por janela fixa, em memória (issue #67).
 *
 * Cada chamada a `/api/extract` envia um PDF ao Gemini e consome a cota da
 * `GEMINI_API_KEY` do projeto. Sem limite, a rota é uma conta de API aberta ao
 * público.
 *
 * Limitação conhecida: o contador vive na memória da instância. Em ambiente
 * serverless, cada instância tem o seu, então o teto efetivo é
 * `limite × instâncias ativas`. Isso é uma contenção, não uma garantia — o
 * limite duro fica na borda (WAF da plataforma, ver `docs/SECURITY.md`), e a
 * cota por usuário chega junto com a autenticação (issue #60).
 */

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number };

export type RateLimiterOptions = {
  /** Requisições permitidas por janela, para uma mesma chave. */
  limit: number;
  windowMs: number;
  /** Injetável para os testes não dependerem do relógio real. */
  now?: () => number;
};

export type RateLimiter = {
  check(key: string): RateLimitResult;
};

type Window = { count: number; expiresAt: number };

export function createRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: RateLimiterOptions): RateLimiter {
  const windows = new Map<string, Window>();

  /**
   * Sem isto o Map cresceria indefinidamente sob tráfego de muitos IPs. A
   * varredura acontece na escrita de uma janela nova, que é justamente quando
   * uma janela antiga acabou de expirar.
   */
  function pruneExpired(currentTime: number) {
    for (const [key, window] of windows) {
      if (window.expiresAt <= currentTime) {
        windows.delete(key);
      }
    }
  }

  return {
    check(key) {
      const currentTime = now();
      const window = windows.get(key);

      if (!window || window.expiresAt <= currentTime) {
        pruneExpired(currentTime);
        windows.set(key, { count: 1, expiresAt: currentTime + windowMs });
        return { allowed: true, remaining: limit - 1 };
      }

      if (window.count >= limit) {
        return {
          allowed: false,
          // Arredonda para cima: um `Retry-After: 0` convidaria a repetir na hora.
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((window.expiresAt - currentTime) / 1000),
          ),
        };
      }

      window.count += 1;
      return { allowed: true, remaining: limit - window.count };
    },
  };
}
