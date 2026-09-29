// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LandingMotion } from "@/components/landing/landing-motion";
import Home from "@/app/page";

const runtime = vi.hoisted(() => ({ dispose: vi.fn(), mount: vi.fn() }));
vi.mock("@/components/landing/scroll-runtime", () => ({
  mountScrollStory: runtime.mount,
}));
let preference: MediaQueryList;
beforeEach(() => {
  const events = new EventTarget();
  preference = Object.assign(events, {
    matches: false,
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
  }) as MediaQueryList;
  vi.spyOn(window, "matchMedia").mockReturnValue(preference);
  runtime.mount.mockReturnValue(runtime.dispose);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("landing pública e movimento progressivo", () => {
  it("mantém a narrativa e os destinos reais sem carregar ferramentas privadas", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Da prancha ao quantitativo que você consegue conferir.",
    );
    expect(
      screen.getAllByText("Demonstração com dados fictícios."),
    ).toHaveLength(3);
    screen
      .getAllByRole("link", { name: "Entrar" })
      .forEach((link) => expect(link.getAttribute("href")).toBe("/login"));
    expect(
      screen.getByRole("heading", {
        name: "Um resultado com caminho de volta.",
      }),
    ).toBeDefined();
    expect(
      screen.queryByRole("button", { name: /Reportar problema/ }),
    ).toBeNull();
  });
  it("monta automaticamente sem controles e limpa ao sair", async () => {
    const { unmount } = render(
      <LandingMotion>
        <p>Conteúdo sempre disponível</p>
      </LandingMotion>,
    );
    await waitFor(() => expect(runtime.mount).toHaveBeenCalledOnce());
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    expect(runtime.dispose).toHaveBeenCalledOnce();
  });
  it("mantém conteúdo estático sem runtime com preferência inicial reduzida", async () => {
    Object.assign(preference, { matches: true });
    render(
      <LandingMotion>
        <p>Visível</p>
      </LandingMotion>,
    );
    await Promise.resolve();
    expect(runtime.mount).not.toHaveBeenCalled();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Visível").parentElement?.dataset.motion).toBe(
      "off",
    );
  });
  it("desmonta e reinicia ao alternar preferência, removendo o listener ao sair", async () => {
    const { unmount } = render(
      <LandingMotion>
        <p>Visível</p>
      </LandingMotion>,
    );
    await waitFor(() => expect(runtime.mount).toHaveBeenCalledOnce());
    Object.assign(preference, { matches: true });
    preference.dispatchEvent(new Event("change"));
    expect(runtime.dispose).toHaveBeenCalledOnce();
    expect(screen.getByText("Visível").parentElement?.dataset.motion).toBe(
      "off",
    );
    Object.assign(preference, { matches: false });
    preference.dispatchEvent(new Event("change"));
    await waitFor(() => expect(runtime.mount).toHaveBeenCalledTimes(2));
    unmount();
    expect(runtime.dispose).toHaveBeenCalledTimes(2);
    preference.dispatchEvent(new Event("change"));
    await Promise.resolve();
    expect(runtime.mount).toHaveBeenCalledTimes(2);
  });
  it("não monta um import pendente após redução de movimento ou desmontagem", async () => {
    const { unmount } = render(
      <LandingMotion>
        <p>Visível</p>
      </LandingMotion>,
    );
    Object.assign(preference, { matches: true });
    preference.dispatchEvent(new Event("change"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(runtime.mount).not.toHaveBeenCalled();
    Object.assign(preference, { matches: false });
    preference.dispatchEvent(new Event("change"));
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(runtime.mount).not.toHaveBeenCalled();
  });
  it("preserva o conteúdo estático se o runtime falhar", async () => {
    runtime.mount.mockImplementationOnce(() => {
      throw new Error("Chunk indisponível");
    });
    render(
      <LandingMotion>
        <p>Conteúdo disponível</p>
      </LandingMotion>,
    );
    await waitFor(() =>
      expect(
        screen.getByText("Conteúdo disponível").parentElement?.dataset.motion,
      ).toBe("off"),
    );
  });
});
