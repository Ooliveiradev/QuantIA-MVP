import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";

const baseUrl = process.env.CAPTURAS_BASE_URL ?? "http://127.0.0.1:3000";
const outputDirectory = path.join(process.cwd(), "public", "capturas");
const sampleName = /Residência Unifamiliar/;

async function hideDevelopmentChrome(page: import("@playwright/test").Page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}

async function saveWebp(
  page: import("@playwright/test").Page,
  fileName: string,
) {
  const png = await page.screenshot({ type: "png" });
  const encoded = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D indisponível para exportação.");
    context.drawImage(image, 0, 0);

    const webp = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("Falha ao codificar WebP.")),
        "image/webp",
        0.92,
      );
    });
    const bytes = new Uint8Array(await webp.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }, png.toString("base64"));

  const filePath = path.join(outputDirectory, fileName);
  await writeFile(filePath, Buffer.from(encoded, "base64"));
  return filePath;
}

async function authenticateCapture(page: import("@playwright/test").Page) {
  const email = process.env.CAPTURAS_EMAIL;
  const password = process.env.CAPTURAS_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Defina CAPTURAS_EMAIL e CAPTURAS_PASSWORD conforme docs/CAPTURAS-UI-BETA.md.",
    );
  }
  await page.goto(`${baseUrl}/login`);
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
}

async function main() {
  await mkdir(outputDirectory, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    const desktop = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
    });
    await authenticateCapture(desktop);
    await desktop.goto(`${baseUrl}/app`, { waitUntil: "networkidle" });
    await hideDevelopmentChrome(desktop);
    await expect(
      desktop.getByRole("heading", { name: "Novo levantamento" }),
    ).toBeVisible();
    const entryPath = await saveWebp(desktop, "beta-entrada-desktop.webp");

    await desktop.getByRole("button", { name: sampleName }).click();
    await expect(
      desktop.getByText("Demonstração com dados fictícios"),
    ).toBeVisible();
    const materialRegion = desktop.getByRole("region", {
      name: "Quantitativo de materiais",
    });
    await materialRegion.scrollIntoViewIfNeeded();
    const memory = desktop.getByRole("button", {
      name: "Memória de cálculo de Porcelanato 90x90",
      exact: true,
    });
    await memory.scrollIntoViewIfNeeded();
    await memory.click();
    await expect(memory).toHaveAttribute("aria-expanded", "true");
    const materialsPath = await saveWebp(
      desktop,
      "beta-materiais-memoria-desktop.webp",
    );

    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    await authenticateCapture(mobile);
    await mobile.goto(`${baseUrl}/app`, { waitUntil: "networkidle" });
    await hideDevelopmentChrome(mobile);
    await mobile.getByRole("button", { name: sampleName }).click();
    await expect(
      mobile.getByText("Demonstração com dados fictícios"),
    ).toBeVisible();
    const mobilePath = await saveWebp(mobile, "beta-revisao-mobile.webp");

    for (const filePath of [entryPath, materialsPath, mobilePath]) {
      const { size } = await stat(filePath);
      process.stdout.write(
        `${path.relative(process.cwd(), filePath)} ${size} bytes\n`,
      );
    }
  } finally {
    await browser.close();
  }
}

void main();
