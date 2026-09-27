// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LandingMotion } from "@/components/landing/landing-motion";
import Home from "@/app/page";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("landing pública e movimento progressivo", () => {
  it("expõe a narrativa e destinos reais sem carregar reporte ou upload", () => {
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
      screen.queryByRole("button", { name: /Reportar problema/ }),
    ).toBeNull();
    expect(screen.queryByLabelText(/Enviar.*PDF/)).toBeNull();
  });

  it("anima uma vez e cancela animações quando o usuário reduz movimento", async () => {
    let onIntersection: IntersectionObserverCallback;
    const observe = vi.fn();
    const unobserve = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          onIntersection = callback;
        }
        observe = observe;
        unobserve = unobserve;
        disconnect = disconnect;
      },
    );
    const preference = {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.spyOn(window, "matchMedia").mockReturnValue(
      preference as unknown as MediaQueryList,
    );
    const animation = {
      cancel: vi.fn(),
      finished: new Promise<void>(() => {}),
    };
    const { container, unmount } = render(
      <LandingMotion>
        <section data-reveal>Conteúdo independente do movimento</section>
      </LandingMotion>,
    );
    const section = container.querySelector("section")!;
    const animate = vi.fn(() => animation);
    Object.defineProperty(section, "animate", { value: animate });
    onIntersection!(
      [
        { isIntersecting: false, target: section },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
    expect(animate).not.toHaveBeenCalled();
    onIntersection!(
      [
        { isIntersecting: true, target: section },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
    expect(unobserve).toHaveBeenCalledWith(section);
    expect(animate).toHaveBeenCalledOnce();
    preference.matches = true;
    preference.addEventListener.mock.calls[0][1]();
    expect(animation.cancel).toHaveBeenCalledOnce();
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
    expect(preference.removeEventListener).toHaveBeenCalled();
  });

  it("não anima quando movimento reduzido já está ativo", () => {
    let callback: IntersectionObserverCallback;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);
    const { container } = render(
      <LandingMotion>
        <section data-reveal>Visível</section>
      </LandingMotion>,
    );
    const section = container.querySelector("section")!;
    const animate = vi.fn();
    Object.defineProperty(section, "animate", { value: animate });
    callback!(
      [
        { isIntersecting: true, target: section },
      ] as unknown as IntersectionObserverEntry[],
      {} as IntersectionObserver,
    );
    expect(animate).not.toHaveBeenCalled();
    expect(screen.getByText("Visível")).toBeDefined();
  });
});
