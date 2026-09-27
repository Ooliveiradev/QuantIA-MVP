import { readFile } from "node:fs/promises";
import { expect, test } from "./authenticated-test";
import { FAKE_PDF_BYTES, SUCCESS_RESPONSE } from "./fixtures";
import type { DadosExportacao } from "../src/lib/export/types";

for (const width of [390, 1440]) {
  test(`revisão e exportação acessíveis em ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/app");
    await expect(
      page.getByRole("heading", { name: "Novo levantamento" }),
    ).toBeVisible();
    await expect(page.getByTestId("scope-indicator")).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`entrada-${width}.png`),
      fullPage: true,
    });
    await page.getByRole("button", { name: /Residência Unifamiliar/ }).click();
    await expect(
      page.getByText(/Demonstração com dados fictícios/),
    ).toBeVisible();
    await page.getByRole("button", { name: /Revisar alvenaria/ }).click();
    await expect(page.getByLabel(/Bloco cerâmico/)).toBeVisible();
    await page.getByLabel("Margem de Perda Global (%)").fill("12");
    const memoria = page.getByRole("button", {
      name: "Memória de cálculo de Porcelanato 90x90",
      exact: true,
    });
    await memoria.focus();
    await page.keyboard.press("Enter");
    await expect(memoria).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Space");
    await expect(memoria).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("button", { name: /Opções de exportação/ }).click();
    const downloaded = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: /Relatório Estruturado/ }).click();
    const dados = JSON.parse(
      await readFile((await (await downloaded).path())!, "utf8"),
    ) as DadosExportacao;
    expect(dados.premissas.margemPerdaPercentual).toBe(12);
    const piso = dados.resultado.itens.find(
      (item) => item.material === "Porcelanato 90x90",
    )!;
    const linha = page
      .getByRole("region", { name: "Quantitativo de materiais" })
      .getByRole("row")
      .filter({
        has: page.getByRole("cell", { name: "Porcelanato 90x90", exact: true }),
      });
    await expect(linha).toContainText(
      piso.quantidadeCompra!.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    );
    await page.getByRole("button", { name: /Ocultar premissas/ }).click();
    await page
      .getByRole("region", { name: "Quantitativo de materiais" })
      .locator('[data-slot="table-container"]')
      .evaluate((element) => {
        element.scrollLeft = 0;
      });
    await page.screenshot({
      path: testInfo.outputPath(`resultados-${width}.png`),
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: /Materiais \(/ }).click();
    await page.getByRole("button", { name: /Visão Completa/ }).click();
    await page.getByLabel("Filtrar cômodos").fill("Sala de Estar e Jantar");
    await expect(
      page
        .getByRole("region", { name: "Ambientes para revisão" })
        .getByRole("row"),
    ).toHaveCount(2);
    await page.getByRole("button", { name: /Materiais \(/ }).click();
    await expect(
      page.getByRole("heading", { name: "Ambientes para revisão" }),
    ).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("heading", { name: "Ambientes para revisão" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Quantitativo de materiais" }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Ambientes para revisão" })
        .getByRole("row"),
    ).toHaveCount(12);
  });
}

test("múltiplos PDFs mantêm seleção e escopo após erro e retry", async ({
  page,
}) => {
  let chamadas = 0;
  await page.route("**/api/extract", async (route) => {
    chamadas += 1;
    await route.fulfill(
      chamadas === 1
        ? {
            status: 503,
            json: {
              status: "error",
              message: "Serviço temporariamente indisponível.",
            },
          }
        : { json: SUCCESS_RESPONSE },
    );
  });
  await page.goto("/app");
  await page.getByRole("button", { name: "Múltiplos PDFs" }).click();
  await page.getByLabel("Selecionar PDFs complementares").setInputFiles([
    {
      name: "arquitetura.pdf",
      mimeType: "application/pdf",
      buffer: FAKE_PDF_BYTES,
    },
    {
      name: "estrutura.pdf",
      mimeType: "application/pdf",
      buffer: FAKE_PDF_BYTES,
    },
  ]);
  await page
    .getByLabel("Disciplina para estrutura.pdf")
    .selectOption("estrutural");
  await page.getByRole("button", { name: /Processar 2/ }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Serviço temporariamente" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByLabel("Disciplina para estrutura.pdf")).toHaveValue(
    "estrutural",
  );
  await expect(page.getByTestId("scope-indicator")).toContainText(
    "Padrão Completo",
  );
  await page.getByRole("button", { name: /Processar 2/ }).click();
  await expect(page.getByText("processado com sucesso")).toBeVisible();
  expect(chamadas).toBe(2);
});

test("a apresentação pública permanece disponível com sessão", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Da prancha ao quantitativo",
  );
});

test("troca de escopo por teclado persiste após recarregar em celular", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const erros: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") erros.push(message.text());
  });
  let body = "";
  await page.route("**/api/extract", async (route) => {
    body = route.request().postDataBuffer()?.toString("utf8") ?? "";
    await route.fulfill({ json: SUCCESS_RESPONSE });
  });
  await page.goto("/app");
  await page.getByRole("button", { name: /Personalizar escopo/ }).focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: /Apenas Revestimento Cerâmico/ })
    .click();
  await page
    .getByRole("button", { name: "Aplicar Escopo", exact: true })
    .click();
  await expect(page.getByTestId("scope-indicator")).toContainText(
    "Apenas Revestimento Cerâmico",
  );
  await page.reload();
  await expect(page.getByTestId("scope-indicator")).toContainText(
    "Apenas Revestimento Cerâmico",
  );
  await page
    .getByLabel("Selecionar e analisar PDF de arquitetura")
    .setInputFiles({
      name: "arquitetura.pdf",
      mimeType: "application/pdf",
      buffer: FAKE_PDF_BYTES,
    });
  await expect(page.getByText("processado com sucesso")).toBeVisible();
  expect(body).toContain('name="scope"');
  expect(body).toContain('"piso"');
  expect(body).not.toContain('"alvenaria"');
  expect(erros.filter((error) => /hydrat/i.test(error))).toEqual([]);
});
