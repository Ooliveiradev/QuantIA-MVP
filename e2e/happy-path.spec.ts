import { expect, test } from "./authenticated-test";

import { FAKE_PDF_BYTES, SUCCESS_RESPONSE } from "./fixtures";

test("upload de PDF válido até a exibição do resultado no dashboard", async ({
  page,
}) => {
  await page.route("**/api/extract", async (route) => {
    await route.fulfill({ json: SUCCESS_RESPONSE });
  });

  await page.goto("/app");

  await page.locator('input[type="file"]').setInputFiles({
    name: "planta-baixa.pdf",
    mimeType: "application/pdf",
    buffer: FAKE_PDF_BYTES,
  });

  await expect(
    page.getByRole("heading", { name: SUCCESS_RESPONSE.fileName, exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/processado com sucesso/i)).toBeVisible();

  await expect(
    page.getByText("Quantitativo de materiais", { exact: true }),
  ).toBeVisible();

  // Uma linha por acabamento informado na planta, e não um "Piso" único
  // somando tudo (issue #72). O "Piso" que resta é o ambiente sem acabamento.
  await expect(
    page
      .getByRole("region", { name: "Quantitativo de materiais" })
      .getByRole("cell", { name: "Porcelanato 90x90", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Quantitativo de materiais" })
      .getByRole("cell", { name: "Laminado", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Piso", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Argamassa Colante ACIII", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Rejunte", exact: true }),
  ).toBeVisible();

  // `filter`: o Next mantém um `role="alert"` vazio como anunciador de rota,
  // e o seletor puro casaria os dois.
  await expect(
    page.getByRole("status").filter({ hasText: /precisam? de atenção/ }),
  ).toContainText("Banheiro");

  await page.getByRole("button", { name: /enviar outro arquivo/i }).click();
  await expect(page.getByText(/arraste sua planta baixa aqui/i)).toBeVisible();
});

test("memória de cálculo expõe a fonte e a data do índice usado", async ({
  page,
}) => {
  await page.route("**/api/extract", async (route) => {
    await route.fulfill({ json: SUCCESS_RESPONSE });
  });

  await page.goto("/app");

  await page.locator('input[type="file"]').setInputFiles({
    name: "planta-baixa.pdf",
    mimeType: "application/pdf",
    buffer: FAKE_PDF_BYTES,
  });

  await page
    .getByRole("button", {
      name: "Memória de cálculo de Porcelanato 90x90",
      exact: true,
    })
    .click();

  // A linha inteira, não o `<span>` do rótulo: é ela que carrega o texto da memória.
  const memoria = page
    .getByRole("row")
    .filter({ hasText: "Memória de cálculo:" });
  await expect(memoria).toContainText("Soma das áreas de Porcelanato 90x90");
  await expect(memoria).toContainText("Fonte do índice:");
  await expect(memoria).toContainText(/atualizado em \d{4}-\d{2}-\d{2}/);
});
