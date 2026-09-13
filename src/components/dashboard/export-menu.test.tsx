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
      screen.getByRole("button", { name: /opções de exportação/i }),
    ).toBeDefined();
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

  it("dispara exportação para Excel ao clicar na respectiva opção", async () => {
    const spyExcel = vi
      .spyOn(excelExporter, "exportarParaExcel")
      .mockResolvedValue();

    render(<ExportMenu dados={DADOS_MOCK} />);

    fireEvent.click(
      screen.getByRole("button", { name: /opções de exportação/i }),
    );
    const btnExcel = screen.getByRole("menuitem", { name: /planilha excel/i });
    fireEvent.click(btnExcel);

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
