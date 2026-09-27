// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SampleProjectsBanner } from "./sample-projects-banner";
import { RecentHistoryList } from "./recent-history-list";
import { PROJETOS_AMOSTRA } from "@/lib/samples/projects";
import type { HistoricoItem } from "@/lib/history/storage";

describe("SampleProjectsBanner (Marco 3)", () => {
  afterEach(cleanup);

  it("renderiza os projetos de amostra sugeridos", () => {
    const handleSelect = vi.fn();
    render(<SampleProjectsBanner onSelectSample={handleSelect} />);

    expect(screen.getByText(/Sem prancha no momento\?/i)).toBeDefined();
    expect(screen.getByText("Residência Unifamiliar (120m²)")).toBeDefined();
    expect(screen.getByText("Apartamento 2 Quartos (68m²)")).toBeDefined();
  });

  it("dispara callback com o projeto selecionado ao clicar no card", () => {
    const handleSelect = vi.fn();
    render(<SampleProjectsBanner onSelectSample={handleSelect} />);

    fireEvent.click(screen.getByText("Residência Unifamiliar (120m²)"));
    expect(handleSelect).toHaveBeenCalledWith(PROJETOS_AMOSTRA[0]);
  });
});

describe("RecentHistoryList (Marco 3)", () => {
  afterEach(cleanup);

  const ITENS_MOCK: HistoricoItem[] = [
    {
      id: "hist_1",
      fileName: "Projeto Exemplo 01.pdf",
      timestamp: "2026-09-11T20:00:00.000Z",
      areaTotalM2: 150,
      ambientesCount: 6,
      resultado: { areaTotalM2: 150, areaComPerdaM2: 162, itens: [] },
      ambientes: [],
      inconsistencias: [],
    },
  ];

  it("renderiza a lista de projetos recentes e permite abrir", () => {
    const handleSelect = vi.fn();
    const handleRemove = vi.fn();
    const handleClear = vi.fn();

    render(
      <RecentHistoryList
        itens={ITENS_MOCK}
        onSelectHistory={handleSelect}
        onRemoveHistory={handleRemove}
        onClearHistory={handleClear}
      />,
    );

    expect(screen.getByText("Projeto Exemplo 01.pdf")).toBeDefined();
    expect(screen.getByText(/150,00 m²/i)).toBeDefined();

    fireEvent.click(
      screen.getByRole("button", { name: "Abrir Projeto Exemplo 01.pdf" }),
    );
    expect(handleSelect).toHaveBeenCalledWith(ITENS_MOCK[0]);
  });

  it("permite remover item específico ou limpar todo o histórico", () => {
    const handleSelect = vi.fn();
    const handleRemove = vi.fn();
    const handleClear = vi.fn();

    render(
      <RecentHistoryList
        itens={ITENS_MOCK}
        onSelectHistory={handleSelect}
        onRemoveHistory={handleRemove}
        onClearHistory={handleClear}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /remover projeto exemplo 01\.pdf/i }),
    );
    expect(handleRemove).toHaveBeenCalledWith("hist_1");

    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(handleClear).toHaveBeenCalled();
  });
});
