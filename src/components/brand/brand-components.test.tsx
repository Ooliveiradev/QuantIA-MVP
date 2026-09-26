// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandLogo } from "@/components/brand/brand-logo";
import { DataValue } from "@/components/brand/data-value";
import { StatusBadge } from "@/components/brand/status-badge";

describe("componentes de marca", () => {
  it("expõe o nome da marca e escolhe o símbolo para fundo escuro", () => {
    const { container } = render(<BrandLogo inverse />);

    expect(screen.getByText("QuantIA", { selector: ".sr-only" })).toBeDefined();
    expect(
      container.querySelector('img[src="/quantia-mark-on-dark.svg"]'),
    ).toBeTruthy();
  });

  it("formata grandezas em português com unidade separada", () => {
    const { container } = render(<DataValue value={1234.5} unit="m²" />);

    expect(container.textContent).toBe("1.234,5\u00a0m²");
    expect(container.querySelector(".data-unit")?.textContent).toBe("\u00a0m²");
  });

  it("mantém o texto do estado ao lado do ícone", () => {
    render(<StatusBadge tone="audit">Conferir área</StatusBadge>);

    expect(screen.getByText("Conferir área")).toBeDefined();
    expect(screen.getByText("warning").getAttribute("aria-hidden")).toBe(
      "true",
    );
  });
});
