import { expect, test } from "@playwright/test";

import { BLANK_PDF_ERROR_RESPONSE, FAKE_PDF_BYTES } from "./fixtures";

test("arquivo em formato inválido exibe mensagem amigável sem quebrar a aplicação", async ({
  page,
}) => {
  let apiCalled = false;
  await page.route("**/api/extract", async (route) => {
    apiCalled = true;
    await route.continue();
  });

  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "planta-baixa.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("apenas texto, não é um pdf"),
    });

  await expect(
    page.getByText("Envie um arquivo no formato PDF."),
  ).toBeVisible();
  expect(apiCalled).toBe(false);

  await page.getByRole("button", { name: /tentar novamente/i }).click();
  await expect(
    page.getByText(/arraste sua planta baixa aqui/i),
  ).toBeVisible();
});

test("PDF em branco/ilegível retorna mensagem específica e acionável do servidor", async ({
  page,
}) => {
  await page.route("**/api/extract", async (route) => {
    await route.fulfill({ status: 422, json: BLANK_PDF_ERROR_RESPONSE });
  });

  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "planta-em-branco.pdf",
      mimeType: "application/pdf",
      buffer: FAKE_PDF_BYTES,
    });

  await expect(
    page.getByText(BLANK_PDF_ERROR_RESPONSE.message),
  ).toBeVisible();

  await page.getByRole("button", { name: /tentar novamente/i }).click();
  await expect(
    page.getByText(/arraste sua planta baixa aqui/i),
  ).toBeVisible();
});
