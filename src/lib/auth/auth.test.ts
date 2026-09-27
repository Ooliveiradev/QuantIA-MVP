import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  token: undefined as string | undefined,
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (mocks.token ? { value: mocks.token } : undefined),
  }),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: mocks.getUser,
      signInWithPassword: mocks.signIn,
      admin: { signOut: mocks.signOut },
    },
  })),
}));

import { createClient } from "@supabase/supabase-js";
import { createAuthClient } from "@/lib/auth/client";
import {
  getBetaAccess,
  verifyBetaToken,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as session } from "@/app/api/auth/session/route";

const userId = "11111111-1111-4111-8111-111111111111";
let ip = 0;
function request(
  body: unknown = { email: "beta@example.test", password: "test-password" },
  origin = "http://localhost:3000",
) {
  return new Request("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      "x-forwarded-for": `192.0.2.${++ip}`,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-test-key");
  vi.stubEnv("BETA_ALLOWED_USER_ID", userId);
  vi.stubEnv("APP_ORIGIN", "");
  mocks.token = undefined;
  mocks.getUser.mockResolvedValue({
    data: { user: { id: userId } },
    error: null,
  });
  mocks.signIn.mockResolvedValue({
    data: {
      session: {
        access_token: "test-access-token",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      },
    },
    error: null,
  });
  mocks.signOut.mockResolvedValue({ error: null });
});
afterEach(() => vi.unstubAllEnvs());

describe("sessão beta validada no servidor", () => {
  it.each(["", "not-an-id"])(
    "nega configuração ausente/inválida (%s)",
    async (id) => {
      vi.stubEnv("BETA_ALLOWED_USER_ID", id);
      expect(await verifyBetaToken("untrusted")).toMatchObject({
        authorized: false,
        status: 503,
      });
      expect(mocks.getUser).not.toHaveBeenCalled();
    },
  );
  it("nega anônimo, JWT inválido e conta fora da allowlist", async () => {
    expect(await getBetaAccess()).toMatchObject({ status: 401 });
    mocks.getUser.mockResolvedValueOnce({
      data: { user: null },
      error: { status: 401 },
    });
    expect(await verifyBetaToken("forged")).toMatchObject({ status: 401 });
    mocks.getUser.mockResolvedValueOnce({
      data: {
        user: {
          id: "other-user",
          email: "beta@example.test",
          user_metadata: { role: "admin" },
        },
      },
      error: null,
    });
    expect(await verifyBetaToken("other")).toMatchObject({ status: 403 });
  });
  it("autoriza somente o ID retornado pelo provedor e não persiste sessão", async () => {
    mocks.token = "verified-token";
    expect(await getBetaAccess()).toEqual({ authorized: true, userId });
    expect(mocks.getUser).toHaveBeenCalledWith("verified-token");
    expect(createClient).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      expect.objectContaining({
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }),
    );
  });
  it("falha fechada em timeout ou indisponibilidade do provedor", async () => {
    mocks.getUser.mockRejectedValueOnce(new Error("private diagnostic"));
    expect(await verifyBetaToken("token")).toMatchObject({ status: 503 });
    mocks.getUser.mockResolvedValueOnce({
      data: { user: null },
      error: { status: 503 },
    });
    expect(await verifyBetaToken("token")).toMatchObject({ status: 503 });
  });
  it("cliente sem configuração não é criado", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(createAuthClient()).toBeNull();
  });
});

describe("entrada e saída", () => {
  it("retorna apenas status, grava cookie HttpOnly e ignora redirecionamento externo", async () => {
    const response = await login(
      request({
        email: "beta@example.test",
        password: "test-password",
        next: "https://evil.test",
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toContain(`${SESSION_COOKIE}=test-access-token`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Path=\//);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("Location")).toBeNull();
  });
  it("usa Secure em produção", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect((await login(request())).headers.get("set-cookie")).toMatch(
      /Secure/i,
    );
  });
  it("não revela se a senha ou a autorização falhou", async () => {
    mocks.signIn.mockResolvedValueOnce({
      data: { session: null },
      error: { status: 400, message: "secret details" },
    });
    const wrongPassword = await login(request());
    mocks.getUser.mockResolvedValueOnce({
      data: { user: { id: "unauthorized" } },
      error: null,
    });
    const unauthorized = await login(request());
    expect(wrongPassword.status).toBe(401);
    expect(unauthorized.status).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unauthorized.json());
    expect(mocks.signOut).toHaveBeenCalled();
    expect(unauthorized.headers.get("set-cookie")).toContain("Max-Age=0");
  });
  it("recusa sessão já expirada no login", async () => {
    mocks.signIn.mockResolvedValueOnce({
      data: { session: { access_token: "expired", expires_at: 1 } },
      error: null,
    });
    expect((await login(request())).status).toBe(401);
  });
  it.each(["https://evil.test", ""])(
    "barra CSRF antes de ler credenciais (%s)",
    async (origin) => {
      const req = request(undefined, origin);
      const read = vi.spyOn(req.body!, "getReader");
      expect((await login(req)).status).toBe(403);
      expect(read).not.toHaveBeenCalled();
      expect(mocks.signIn).not.toHaveBeenCalled();
    },
  );
  it("limita o corpo real, mesmo sem Content-Length", async () => {
    expect((await login(request({ password: "x".repeat(9000) }))).status).toBe(
      400,
    );
    expect(mocks.signIn).not.toHaveBeenCalled();
  });
  it("não abre o login se faltar configuração", async () => {
    vi.stubEnv("BETA_ALLOWED_USER_ID", "");
    expect((await login(request())).status).toBe(503);
  });
  it("limita tentativas por IP e fornece Retry-After", async () => {
    for (let i = 0; i < 11; i++) {
      const req = request({});
      req.headers.set("x-forwarded-for", "fixed-login-ip");
      const response = await login(req);
      expect(response.status).toBe(i < 10 ? 400 : 429);
      if (i === 10) expect(response.headers.get("Retry-After")).toBeTruthy();
    }
  });
  it("sai mesmo com provedor fora do ar e não aceita logout cross-site", async () => {
    mocks.token = "expired-token";
    mocks.signOut.mockRejectedValueOnce(new Error("network"));
    const response = await logout(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await logout(request({}, "https://evil.test"))).status).toBe(403);
  });
  it("endpoint de sessão não revela identidade e recusa expiração", async () => {
    expect((await session()).status).toBe(401);
    mocks.token = "token";
    expect(await (await session()).json()).toEqual({ status: "ok" });
    mocks.getUser.mockResolvedValueOnce({
      data: { user: null },
      error: { status: 401 },
    });
    expect((await session()).status).toBe(401);
  });
});
