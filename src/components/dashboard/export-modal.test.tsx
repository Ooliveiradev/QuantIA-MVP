// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportModal } from "./export-modal";
import * as excelExporter from "@/lib/export/excel-exporter";
import type { DadosExportacao } from "@/lib/export/types";

const DADOS_MOCK: DadosExportacao = {
  fileName: "Planta Baixa Residencial Alpha.pdf",
  premissas: { margemPerdaPercentual: 10, peDireitoM: 2.8 },
  resultado: {
    areaTotalM2: 80,
    areaComPerdaM2: 88,
    itens: [
      {
        material: "Piso Porcelanato 60x60",
        unidade: "m²",
        quantidade: 88,
        memoria: "80m² + 10%",
      },
    ],
  },
  ambientes: [
    {
      nome: "Sala",
      area_m2: 50,
      tipo_acabamento_informado: null,
      confianca: "alta",
    },
    {
      nome: "Quarto",
      area_m2: 30,
      tipo_acabamento_informado: null,
      confianca: "alta",
    },
  ],
  inconsistencias: [],
};

describe("ExportModal", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("não renderiza quando open é false", () => {
    render(
      <ExportModal open={false} onOpenChange={() => {}} dados={DADOS_MOCK} />,
    );
    expect(screen.queryByText(/Personalizar Planilha Executiva/i)).toBeNull();
  });

  it("renderiza campos de identificação e padrão inteligente quando open é true", () => {
    render(
      <ExportModal open={true} onOpenChange={() => {}} dados={DADOS_MOCK} />,
    );

    expect(
      screen.getByText(/Personalizar Planilha Executiva \(Excel\)/i),
    ).toBeDefined();
    expect(screen.getByLabelText(/Nome do Projeto \/ Obra/i)).toBeDefined();
    expect(screen.getByLabelText(/Cliente \/ Contratante/i)).toBeDefined();
    expect(
      screen.getByLabelText(/Responsável Técnico \(CREA\/CAU\)/i),
    ).toBeDefined();

    // Nome extraído inteligente
    const inputProjeto = screen.getByLabelText(
      /Nome do Projeto \/ Obra/i,
    ) as HTMLInputElement;
    expect(inputProjeto.value).toContain("Planta Baixa Residencial Alpha");

    // Perfis
    expect(
      screen.getByRole("button", { name: /Levantamento Executivo/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Levantamento Técnico de Obra/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Auditoria & Conformidade/i }),
    ).toBeDefined();

    // Temas
    expect(
      screen.getByRole("button", { name: /Executive Navy/i }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: /Emerald Obra/i })).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Graphite Índigo/i }),
    ).toBeDefined();

    // Parecer do Agente
    expect(
      screen.getByText(/Parecer Executivo Gerado pelo Agente/i),
    ).toBeDefined();
  });

  it("permite alterar cliente, perfil e tema, e dispara exportação personalizada", async () => {
    const spyExportar = vi
      .spyOn(excelExporter, "exportarParaExcel")
      .mockResolvedValue();
    const mockOnOpenChange = vi.fn();

    render(
      <ExportModal
        open={true}
        onOpenChange={mockOnOpenChange}
        dados={DADOS_MOCK}
      />,
    );

    // Altera cliente
    const inputCliente = screen.getByLabelText(/Cliente \/ Contratante/i);
    fireEvent.change(inputCliente, {
      target: { value: "Incorporadora Teste" },
    });

    // Seleciona perfil técnico
    const btnTecnico = screen.getByRole("button", {
      name: /Levantamento Técnico de Obra/i,
    });
    fireEvent.click(btnTecnico);

    // Seleciona tema emerald
    const btnEmerald = screen.getByRole("button", {
      name: /Emerald Obra/i,
    });
    fireEvent.click(btnEmerald);

    // Clica no botão de exportar
    const btnExportar = screen.getByRole("button", {
      name: /Exportar Planilha Executiva/i,
    });
    fireEvent.click(btnExportar);

    await waitFor(() => {
      expect(spyExportar).toHaveBeenCalledWith(
        DADOS_MOCK,
        expect.objectContaining({
          nomeCliente: "Incorporadora Teste",
          perfil: "tecnico",
          tema: "emerald",
        }),
      );
      expect(mockOnOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("regenera parecer do agente ao clicar no botão de regenerar", () => {
    render(
      <ExportModal open={true} onOpenChange={() => {}} dados={DADOS_MOCK} />,
    );

    const btnRegenerar = screen.getByRole("button", { name: /Regenerar/i });
    expect(btnRegenerar).toBeDefined();
    fireEvent.click(btnRegenerar);

    const textarea = screen.getByPlaceholderText(
      /Síntese técnica e comercial do levantamento/i,
    ) as HTMLTextAreaElement;
    expect(textarea.value.length).toBeGreaterThan(10);
  });
});
