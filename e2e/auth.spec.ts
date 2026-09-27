import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("página e APIs recusam visitante e cookie forjado", async ({
  page,
  request,
  context,
  baseURL,
}) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Novo levantamento" }),
  ).toHaveCount(0);
  for (const route of ["/api/extract", "/api/reportes"]) {
    const response = await request.post(route, {
      data: "not a PDF",
      headers: { Origin: baseURL! },
    });
    expect(response.status()).toBe(401);
  }
  await context.addCookies([
    { name: "quantia-session", value: "forged", url: baseURL! },
  ]);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login$/);
});

test("login real, cookie HttpOnly, logout, limpeza e outra aba", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/login?next=https://evil.test");
  await page.getByLabel("E-mail", { exact: true }).fill("beta@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("synthetic-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(
    page.getByRole("heading", { name: "Novo levantamento" }),
  ).toBeVisible();
  const cookie = (await context.cookies()).find(
    (entry) => entry.name === "quantia-session",
  )!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.sameSite).toBe("Lax");
  expect(await page.evaluate(() => document.cookie)).not.toContain(
    "quantia-session",
  );
  await page.evaluate(() => {
    localStorage.setItem("quantia_historico_projetos_v1", "[]");
    localStorage.setItem("quantia_user_presets", "[]");
    localStorage.setItem("quantia_active_scope_id", "test");
    localStorage.setItem("unrelated", "keep");
  });
  const second = await context.newPage();
  await second.goto("/app");
  await expect(
    second.getByRole("button", { name: /Sair e limpar/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Sair e limpar/ }).click();
  await expect(page).toHaveURL(/\/login\?reason=logout$/);
  await expect(second).toHaveURL(/\/login\?reason=(logout|expired)$/);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("quantia_historico_projetos_v1"),
    ),
  ).toBeNull();
  expect(
    await page.evaluate(() => localStorage.getItem("quantia_user_presets")),
  ).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe(
    "keep",
  );
  expect(
    (await context.cookies()).find((entry) => entry.name === "quantia-session"),
  ).toBeUndefined();
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login$/);
  expect(new URL(page.url()).origin).toBe(baseURL);
});

test("erro genérico para senha errada e identidade não autorizada", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("beta@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const first = await page.getByRole("alert").textContent();
  await page.getByLabel("E-mail", { exact: true }).fill("other@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("synthetic-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(first!);
  await expect(page).toHaveURL(/\/login$/);
});

test("conta válida fora da allowlist recebe 403 diretamente nas APIs", async ({
  request,
  baseURL,
}) => {
  const authPort = Number(
    process.env.E2E_AUTH_PORT ?? Number(new URL(baseURL!).port) + 1,
  );
  const issued = await request.post(
    `http://127.0.0.1:${authPort}/auth/v1/token?grant_type=password`,
    {
      data: { email: "other@example.test", password: "synthetic-password" },
    },
  );
  const { access_token: token } = await issued.json();
  for (const route of ["/api/extract", "/api/reportes"]) {
    const response = await request.post(route, {
      data: {},
      headers: { Cookie: `quantia-session=${token}`, Origin: baseURL! },
    });
    expect(response.status()).toBe(403);
  }
});

test("perda de sessão ao retornar à aba remove dados e pede nova entrada", async ({
  context,
  page,
  baseURL,
}) => {
  await context.request.post("/api/auth/login", {
    headers: { Origin: baseURL!, "x-forwarded-for": randomUUID() },
    data: { email: "beta@example.test", password: "synthetic-password" },
  });
  await Promise.all([
    page.waitForResponse((response) =>
      response.url().endsWith("/api/auth/session"),
    ),
    page.goto("/app"),
  ]);
  await expect(
    page.getByRole("heading", { name: "Novo levantamento" }),
  ).toBeVisible();
  await page.evaluate(() => localStorage.setItem("quantia_user_presets", "[]"));
  await context.clearCookies();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page).toHaveURL(/reason=expired/);
  expect(
    await page.evaluate(() => localStorage.getItem("quantia_user_presets")),
  ).toBeNull();
});
