// @vitest-environment happy-dom
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportMenu } from "./export-menu";
import * as excelExporter from "@/lib/export/excel-exporter";
import * as csvExporter from "@/lib/export/csv-exporter";
import * as downloadHelper from "@/lib/export/download";
import type { DadosExportacao } from "@/lib/export/types";

const DADOS_MOCK: DadosExportacao = {
  fileName: "Planta Teste.pdf",
  premissas: { margemPerdaPercentual: 8, peDireitoM: 2.7 },
  resultado: { areaTotalM2: 50, areaComPerdaM2: 54, itens: [] },
  ambientes: [],
  inconsistencias: [],
};

describe("ExportMenu", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renderiza o botão principal de exportação", () => {
    render(<ExportMenu dados={DADOS_MOCK} />);
    expect(
      screen.getByRole("button", { name: /Exportar quantitativos/i }),
    ).toBeDefined();
  });

  it("navega pelas opções com setas, Home, End e devolve foco com Escape", () => {
    render(<ExportMenu dados={DADOS_MOCK} />);
    const trigger = screen.getByRole("button", {
      name: /Exportar quantitativos/i,
    });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(5);
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[4]);
    fireEvent.keyDown(items[4], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "End" });
    expect(document.activeElement).toBe(items[4]);
    fireEvent.keyDown(items[4], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("abre as opções ao clicar e dispara a exportação para CSV", () => {
    const spyGerarCsv = vi
      .spyOn(csvExporter, "gerarRelatorioCsv")
      .mockReturnValue("csv-content");
    const spyDownload = vi
      .spyOn(downloadHelper, "baixarBlobNoNavegador")
      .mockImplementation(() => {});

    render(<ExportMenu dados={DADOS_MOCK} />);

    const trigger = screen.getByRole("button", {
      name: /opções de exportação/i,
    });
    fireEvent.click(trigger);

    const btnCsv = screen.getByRole("menuitem", { name: /tabela universal/i });
    expect(btnCsv).toBeDefined();
    fireEvent.click(btnCsv);

    expect(spyGerarCsv).toHaveBeenCalledWith(DADOS_MOCK);
    expect(spyDownload).toHaveBeenCalled();
  });

  it("abre o modal do Agente ao clicar em Planilha Excel e dispara o download ao confirmar", async () => {
    const spyExcel = vi
      .spyOn(excelExporter, "exportarParaExcel")
      .mockResolvedValue();

    render(<ExportMenu dados={DADOS_MOCK} />);

    fireEvent.click(
      screen.getByRole("button", { name: /opções de exportação/i }),
    );
    const btnExcel = screen.getByRole("menuitem", { name: /planilha excel/i });
    fireEvent.click(btnExcel);

    // Modal deve estar aberto
    expect(
      screen.getByText(/Personalizar Planilha Executiva \(Excel\)/i),
    ).toBeDefined();

    const btnConfirmar = screen.getByRole("button", {
      name: /Exportar Planilha Executiva/i,
    });
    fireEvent.click(btnConfirmar);

    expect(spyExcel).toHaveBeenCalledWith(
      DADOS_MOCK,
      expect.objectContaining({
        nomeProjeto: expect.any(String),
        perfil: "comercial",
      }),
    );
  });

  it("dispara exportação rápida direta ao clicar no atalho de download rápido", async () => {
    const spyExcel = vi
      .spyOn(excelExporter, "exportarParaExcel")
      .mockResolvedValue();

    render(<ExportMenu dados={DADOS_MOCK} />);

    fireEvent.click(
      screen.getByRole("button", { name: /opções de exportação/i }),
    );
    const btnRapido = screen.getByRole("menuitem", {
      name: /download rápido/i,
    });
    fireEvent.click(btnRapido);

    expect(spyExcel).toHaveBeenCalledWith(DADOS_MOCK);
  });

  it("dispara exportação para JSON estruturado ao clicar na respectiva opção (Issue #139)", () => {
    const spyDownload = vi
      .spyOn(downloadHelper, "baixarBlobNoNavegador")
      .mockImplementation(() => {});

    render(<ExportMenu dados={DADOS_MOCK} />);

    fireEvent.click(
      screen.getByRole("button", { name: /opções de exportação/i }),
    );
    const btnJson = screen.getByRole("menuitem", {
      name: /relatório estruturado/i,
    });
    expect(btnJson).toBeDefined();
    fireEvent.click(btnJson);

    expect(spyDownload).toHaveBeenCalledWith(
      expect.stringContaining('"fileName": "Planta Teste.pdf"'),
      expect.stringMatching(/\.json$/),
      "application/json;charset=utf-8;",
    );
  });
});
