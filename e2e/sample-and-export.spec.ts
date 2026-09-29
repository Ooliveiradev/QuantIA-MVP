import { expect, test } from "./authenticated-test";

test("fluxo de amostra com 1 clique, parametrização e menu de exportação", async ({
  page,
}) => {
  await page.goto("/app");

  // 1. Verifica presença do banner de amostras com 1 clique (Marco 3)
  await expect(page.getByText(/Sem prancha no momento\?/i)).toBeVisible();
  const btnAmostra = page.getByText("Residência Unifamiliar (120m²)");
  await expect(btnAmostra).toBeVisible();

  // 2. Clica na amostra e verifica renderização imediata do dashboard
  await btnAmostra.click();

  await expect(
    page.getByText(/Demonstração com dados fictícios/i),
  ).toBeVisible();
  await expect(
    page.getByText("Planta Baixa - Residência Unifamiliar (Gabarito).pdf"),
  ).toBeVisible();

  // Verifica tabelas carregadas
  await expect(
    page.getByText("Quantitativo de materiais", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Quantitativo de materiais" })
      .getByRole("cell", { name: "Porcelanato 90x90", exact: true }),
  ).toBeVisible();

  // 3. Testa menu de exportação comercial (Marco 2)
  const btnExportar = page.getByRole("button", {
    name: /Exportar quantitativos/i,
  });
  await expect(btnExportar).toBeVisible();
  await btnExportar.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menuitem", { name: /planilha excel/i }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("menuitem", { name: /download rápido/i }),
  ).toBeFocused();
  await page.keyboard.press("End");
  await expect(
    page.getByRole("menuitem", { name: /imprimir \/ salvar pdf/i }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(btnExportar).toBeFocused();
  await page.keyboard.press("ArrowDown");

  await expect(
    page.getByRole("menuitem", { name: /planilha excel/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: /tabela universal/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: /relatório estruturado/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: /imprimir \/ salvar pdf/i }),
  ).toBeVisible();

  // Tab sai do menu, e uma exportação também funciona inteiramente por teclado.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /enviar outro arquivo/i }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(btnExportar).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowUp");
  await expect(
    page.getByRole("menuitem", { name: /relatório estruturado/i }),
  ).toBeFocused();
  const downloadPromise = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await downloadPromise).suggestedFilename()).toMatch(/\.json$/);
  await expect(btnExportar).toBeFocused();

  // 4. Testa parametrização de premissas de obra (Marco 1)
  await page.getByRole("button", { name: /ajustar premissas/i }).click();

  const inputPerda = page.getByLabel("Margem de Perda Global (%)");
  await expect(inputPerda).toBeVisible();
  await inputPerda.fill("12");

  // Verifica que o badge de premissa configurada aparece
  await expect(page.getByText("Personalizado")).toBeVisible();

  // 5. Volta para a tela inicial e verifica que o item está no histórico recente (Marco 3)
  await page.getByRole("button", { name: /enviar outro arquivo/i }).click();

  await expect(page.getByText(/Histórico neste navegador/i)).toBeVisible();
  await expect(
    page.getByText("Planta Baixa - Residência Unifamiliar (Gabarito).pdf"),
  ).toBeVisible();
});
