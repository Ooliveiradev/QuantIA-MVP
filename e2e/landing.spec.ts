import { expect, test } from "@playwright/test";

test("visitante entende o produto, navega por âncoras e chega ao login", async ({
  page,
}) => {
  const privateRequests: string[] = [];
  page.on("request", (request) => {
    if (/api\/(extract|reportes|auth\/session)/.test(request.url()))
      privateRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page).toHaveTitle("QuantIA");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Da prancha ao quantitativo que você consegue conferir.",
  );
  await expect(
    page.getByRole("button", { name: /Reportar problema/ }),
  ).toHaveCount(0);
  expect(privateRequests).toEqual([]);
  await page.getByRole("link", { name: "Ver como funciona" }).click();
  await expect(page).toHaveURL(/#como-funciona$/);
  await expect(
    page.getByRole("heading", { name: /Menos transcrição/ }),
  ).toBeInViewport();
  await page.getByRole("link", { name: "Entrar", exact: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
});

for (const width of [320, 390, 540, 768, 1024, 1440, 2560]) {
  test(`landing sem cortes em ${width}px e com capturas carregadas`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    // Reserve a classic scrollbar gutter: 100vw can overflow the usable width
    // even when scrollWidth remains smaller than window.innerWidth.
    await page.addStyleTag({ content: "html { scrollbar-gutter: stable; }" });
    await page
      .getByRole("heading", { name: /Uma ferramenta de apoio/ })
      .scrollIntoViewIfNeeded();
    for (const image of await page.locator("main img").all()) {
      await expect(image).toBeVisible();
      await expect(image).toHaveJSProperty("complete", true);
      expect(
        await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
      ).toBeGreaterThan(0);
    }
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
          document.documentElement.clientWidth ||
        document.body.scrollWidth > document.body.clientWidth,
    );
    expect(overflow).toBe(false);
    await expect(page.locator("figcaption")).toHaveCount(3);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`landing-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
  });
}

test("conteúdo, navegação e imagens continuam acessíveis sem JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(baseURL!);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Ver como funciona" }).click();
  await expect(
    page.getByRole("heading", { name: /Menos transcrição/ }),
  ).toBeInViewport();
  await expect(
    page.getByText("O PDF é enviado a um serviço externo", { exact: false }),
  ).toBeVisible();
  await context.close();
});

test("mantém navegação por teclado com movimento sempre ativo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Ir para o conteúdo" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.locator("#produto").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-story]")).toHaveAttribute(
    "data-story-enhanced",
    "",
  );
});
