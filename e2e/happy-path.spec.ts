import { expect, test } from "@playwright/test";

import { FAKE_PDF_BYTES, SUCCESS_RESPONSE } from "./fixtures";

test("upload de PDF válido até a exibição do resultado no dashboard", async ({
  page,
}) => {
  await page.route("**/api/extract", async (route) => {
    await route.fulfill({ json: SUCCESS_RESPONSE });
  });

  await page.goto("/");

  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "planta-baixa.pdf",
      mimeType: "application/pdf",
      buffer: FAKE_PDF_BYTES,
    });

  await expect(page.getByText(SUCCESS_RESPONSE.fileName)).toBeVisible();
  await expect(page.getByText(/processado com sucesso/i)).toBeVisible();

  await expect(
    page.getByText("Quantitativo de materiais", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("cell", { name: "Piso" })).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Argamassa Colante ACIII" }),
  ).toBeVisible();
  await expect(page.getByRole("cell", { name: "Rejunte" })).toBeVisible();

  await page.getByRole("button", { name: /enviar outro arquivo/i }).click();
  await expect(
    page.getByText(/arraste sua planta baixa aqui/i),
  ).toBeVisible();
});
