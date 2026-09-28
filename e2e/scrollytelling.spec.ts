import { test, expect } from "@playwright/test";

test("chapters transition and reverse regardless of system preference", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const story = page.locator("[data-story]");
  await expect(story).toHaveAttribute("data-story-enhanced", "");
  await page.locator("#etapa-revisao").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-story-review]")).toHaveCSS("opacity", "1");
  await page.locator("#etapa-calculo").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-story-result]")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "test-results/scrollytelling-calculo.png" });
  await page.locator("#etapa-origem").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-story-plan]")).toHaveCSS("opacity", "1");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(story).toHaveAttribute("data-story-enhanced", "");
});
test("responsive fallback, anchor links and route teardown preserve native navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("[data-story]")).toHaveAttribute(
    "data-story-enhanced",
    "",
  );
  await page.getByRole("link", { name: "Ir direto ao produto" }).click();
  await expect(page).toHaveURL(/#produto$/);
  await expect(page.locator("#product-title")).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("[data-story]")).not.toHaveAttribute(
    "data-story-enhanced",
  );
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.locator("#como-funciona").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "test-results/scrollytelling-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator("[data-story]")).toHaveAttribute(
    "data-story-enhanced",
    "",
  );
  await page.getByRole("link", { name: "Entrar", exact: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("motion stays enabled regardless of system preference and has no toggle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const story = page.locator("[data-story]");
  await expect(page.getByRole("button", { name: /movimento/i })).toHaveCount(0);
  await expect(story).toHaveAttribute("data-story-enhanced", "");
  await page.locator("#etapa-revisao").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-story-review]")).toHaveCSS("opacity", "1");
  await page.mouse.wheel(0, 450);
  await expect(page.locator("html")).toHaveClass(/lenis-smooth/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(story).toHaveAttribute("data-story-enhanced", "");
});
