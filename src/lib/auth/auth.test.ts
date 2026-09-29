import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  verifySessionCookie: vi.fn(),
  createSessionCookie: vi.fn(),
  token: undefined as string | undefined,
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (mocks.token ? { value: mocks.token } : undefined),
  }),
}));
vi.mock("@/lib/firebase/admin", () => ({
  getFirebaseAdminAuth: vi.fn(() => ({
    verifyIdToken: mocks.verifyIdToken,
    verifySessionCookie: mocks.verifySessionCookie,
    createSessionCookie: mocks.createSessionCookie,
  })),
}));

import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import {
  getBetaAccess,
  verifyBetaToken,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as session } from "@/app/api/auth/session/route";

const userId = "firebase-beta-user";
let ip = 0;
function request(
  body: unknown = { idToken: "x".repeat(200) },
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
  vi.stubEnv("FIREBASE_BETA_ALLOWED_UID", userId);
  vi.stubEnv("APP_ORIGIN", "");
  mocks.token = undefined;
  mocks.verifySessionCookie.mockResolvedValue({
    uid: userId,
    email_verified: true,
  });
  mocks.verifyIdToken.mockResolvedValue({
    uid: userId,
    email_verified: true,
    auth_time: Math.floor(Date.now() / 1000),
  });
  mocks.createSessionCookie.mockResolvedValue("firebase-session-cookie");
});
afterEach(() => vi.unstubAllEnvs());

describe("sessão beta Firebase validada no servidor", () => {
  it.each(["", "has whitespace", "x".repeat(129)])(
    "nega UID ausente/inválido (%s)",
    async (uid) => {
      vi.stubEnv("FIREBASE_BETA_ALLOWED_UID", uid);
      expect(await verifyBetaToken("untrusted")).toMatchObject({
        authorized: false,
        status: 503,
      });
      expect(mocks.verifySessionCookie).not.toHaveBeenCalled();
    },
  );
  it("nega anônimo, cookie inválido e identidade fora da allowlist", async () => {
    expect(await getBetaAccess()).toMatchObject({ status: 401 });
    mocks.verifySessionCookie.mockRejectedValueOnce({
      code: "auth/session-cookie-expired",
    });
    expect(await verifyBetaToken("forged")).toMatchObject({ status: 401 });
    mocks.verifySessionCookie.mockResolvedValueOnce({
      uid: "other-user",
      email_verified: true,
    });
    expect(await verifyBetaToken("other")).toMatchObject({ status: 403 });
  });
  it("exige e-mail verificado e somente o UID retornado pelo Firebase", async () => {
    mocks.verifySessionCookie.mockResolvedValueOnce({
      uid: userId,
      email_verified: false,
    });
    expect(await verifyBetaToken("unverified")).toMatchObject({ status: 403 });
    mocks.token = "verified-cookie";
    expect(await getBetaAccess()).toEqual({ authorized: true, userId });
    expect(mocks.verifySessionCookie).toHaveBeenCalledWith(
      "verified-cookie",
      true,
    );
  });
  it("falha fechada em indisponibilidade do provedor", async () => {
    mocks.verifySessionCookie.mockRejectedValueOnce(new Error("network"));
    expect(await verifyBetaToken("cookie")).toMatchObject({ status: 503 });
    vi.mocked(getFirebaseAdminAuth).mockReturnValueOnce(null);
    expect(await verifyBetaToken("cookie")).toMatchObject({ status: 503 });
  });
  it("mantém o login acessível se a inicialização do Admin falhar", async () => {
    vi.mocked(getFirebaseAdminAuth).mockImplementationOnce(() => {
      throw new Error("private admin initialization error");
    });
    expect(await getBetaAccess()).toMatchObject({ status: 401 });
    expect(getFirebaseAdminAuth).not.toHaveBeenCalled();
    expect(await verifyBetaToken("cookie")).toMatchObject({ status: 503 });
  });
});

describe("entrada e saída", () => {
  it("responde 503 se o Admin falhar ao iniciar no POST", async () => {
    vi.mocked(getFirebaseAdminAuth).mockImplementationOnce(() => {
      throw new Error("private admin initialization error");
    });
    expect((await login(request())).status).toBe(503);
  });
  it("troca ID token por cookie HttpOnly sem devolver identidade", async () => {
    const response = await login(
      request({ idToken: "x".repeat(200), next: "https://evil.test" }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(mocks.verifyIdToken).toHaveBeenCalledWith("x".repeat(200), true);
    expect(mocks.createSessionCookie).toHaveBeenCalledWith("x".repeat(200), {
      expiresIn: 8 * 60 * 60 * 1000,
    });
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toContain(`${SESSION_COOKIE}=firebase-session-cookie`);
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
  it("não revela se o token ou a autorização falhou", async () => {
    mocks.verifyIdToken.mockRejectedValueOnce({
      code: "auth/invalid-id-token",
    });
    const invalid = await login(request());
    mocks.verifyIdToken.mockResolvedValueOnce({
      uid: "unauthorized",
      email_verified: true,
      auth_time: Math.floor(Date.now() / 1000),
    });
    const unauthorized = await login(request());
    expect(invalid.status).toBe(401);
    expect(unauthorized.status).toBe(401);
    expect(await invalid.json()).toEqual(await unauthorized.json());
    expect(unauthorized.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(mocks.createSessionCookie).not.toHaveBeenCalled();
  });
  it("recusa token sem verificação de e-mail ou autenticação recente", async () => {
    mocks.verifyIdToken.mockResolvedValueOnce({
      uid: userId,
      email_verified: false,
      auth_time: Math.floor(Date.now() / 1000),
    });
    expect((await login(request())).status).toBe(401);
    mocks.verifyIdToken.mockResolvedValueOnce({
      uid: userId,
      email_verified: true,
      auth_time: Math.floor(Date.now() / 1000) - 3600,
    });
    expect((await login(request())).status).toBe(401);
  });
  it.each(["https://evil.test", ""])(
    "barra CSRF antes de ler token (%s)",
    async (origin) => {
      const req = request(undefined, origin);
      const read = vi.spyOn(req.body!, "getReader");
      expect((await login(req)).status).toBe(403);
      expect(read).not.toHaveBeenCalled();
      expect(mocks.verifyIdToken).not.toHaveBeenCalled();
    },
  );
  it("limita o corpo real, mesmo sem Content-Length", async () => {
    expect((await login(request({ idToken: "x".repeat(9000) }))).status).toBe(
      400,
    );
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });
  it("não abre login se faltar configuração", async () => {
    vi.stubEnv("FIREBASE_BETA_ALLOWED_UID", "");
    expect((await login(request())).status).toBe(503);
  });
  it("limita tentativas por IP", async () => {
    for (let i = 0; i < 11; i++) {
      const req = request({});
      req.headers.set("x-forwarded-for", "firebase-fixed-login-ip");
      const response = await login(req);
      expect(response.status).toBe(i < 10 ? 400 : 429);
      if (i === 10) expect(response.headers.get("Retry-After")).toBeTruthy();
    }
  });
  it("limpa a sessão local e não aceita logout cross-site", async () => {
    mocks.token = "cookie";
    const response = await logout(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await logout(request({}, "https://evil.test"))).status).toBe(403);
  });
  it("endpoint de sessão não revela identidade", async () => {
    expect((await session()).status).toBe(401);
    mocks.token = "cookie";
    expect(await (await session()).json()).toEqual({ status: "ok" });
    mocks.verifySessionCookie.mockRejectedValueOnce({
      code: "auth/session-cookie-expired",
    });
    expect((await session()).status).toBe(401);
  });
});
