// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import { ResultsDashboard } from "./results-dashboard";

const RESULTADO_EXEMPLO: ResultadoCalculo = {
  areaTotalM2: 50.0,
  areaComPerdaM2: 54.0,
  itens: [
    {
      material: "Porcelanato 90x90",
      quantidade: 54.0,
      unidade: "m²",
      memoria: "50,00 m² + 8% = 54,00 m²",
    },
    {
      material: "Argamassa Colante ACIII",
      quantidade: 270.0,
      unidade: "kg",
      memoria: "54,00 m² × 5 kg/m² = 270,00 kg",
    },
  ],
};

describe("ResultsDashboard Component", () => {
  afterEach(cleanup);

  it("renderiza o cabeçalho com o nome do arquivo e mensagem de sucesso", () => {
    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText("planta-executiva.pdf")).toBeDefined();
    expect(screen.getByText("processado com sucesso")).toBeDefined();
  });

  it("chama onReset quando o botão 'Enviar outro arquivo' é clicado", () => {
    const onReset = vi.fn();
    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        onReset={onReset}
      />,
    );

    const button = screen.getByRole("button", { name: /enviar outro arquivo/i });
    fireEvent.click(button);

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("renderiza o card de visão geral com a área total formatada", () => {
    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText(/área total extraída/i)).toBeDefined();
    expect(screen.getByText("50,00")).toBeDefined();
  });

  it("renderiza a tabela quantitativa de materiais", () => {
    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText(/Quantitativo de Materiais/i)).toBeDefined();
    expect(screen.getByText("Porcelanato 90x90")).toBeDefined();
    expect(screen.getByText("Argamassa Colante ACIII")).toBeDefined();
  });

  it("exibe aviso do auditor quando inconsistências estão presentes", () => {
    const inconsistencias: Inconsistencia[] = [
      {
        tipo: "AREA_AUSENTE",
        ambiente: "Cozinha",
        mensagem: "Cozinha: sem área informada na planta.",
      },
    ];

    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={inconsistencias}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.getByText("1 ambiente precisa de atenção")).toBeDefined();
    expect(screen.getByText("Cozinha: sem área informada na planta.")).toBeDefined();
  });

  it("mantém layout limpo sem banners intrusivos de reporte no dashboard", () => {
    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        onReset={vi.fn()}
      />,
    );

    expect(
      screen.queryByText(
        /Identificou áreas divergentes, ambientes faltando ou incoerência nos materiais\?/i,
      ),
    ).toBeNull();
  });

  it("renderiza ambientes auditados e recalcula materiais ao editar a área (RF-14)", () => {
    const ambientesIniciais = [
      {
        nome: "Quarto 1",
        area_m2: 10,
        tipo_acabamento_informado: "Porcelanato 90x90",
        pagina_origem: 1,
        confianca: "alta" as const,
      },
    ];

    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        ambientes={ambientesIniciais}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText(/Ambientes Auditados na Prancha/i)).toBeDefined();
    expect(screen.getByDisplayValue("Quarto 1")).toBeDefined();

    // Edita a área de 10 para 20
    const inputArea = screen.getByLabelText("Área de Quarto 1");
    fireEvent.change(inputArea, { target: { value: "20" } });

    // A área total calculada reativamente no OverviewCard deve subir para 20,00 m²
    expect(screen.getByText("20,00")).toBeDefined();
  });

  it("permite alternar entre os modos de exibição (Visão Completa, Ambientes, Materiais)", () => {
    const ambientesIniciais = [
      {
        nome: "Sala",
        area_m2: 30,
        tipo_acabamento_informado: null,
        pagina_origem: 1,
        confianca: "alta" as const,
      },
    ];

    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        ambientes={ambientesIniciais}
        onReset={vi.fn()}
      />,
    );

    // No modo completo, ambos os cards estão visíveis
    expect(screen.getByText(/Ambientes Auditados na Prancha/i)).toBeDefined();
    expect(screen.getByText(/Quantitativo de Materiais/i)).toBeDefined();

    // Clica para ver apenas Materiais
    fireEvent.click(screen.getByRole("button", { name: /Materiais \(\d+\)/i }));
    expect(screen.queryByText(/Ambientes Auditados na Prancha/i)).toBeNull();
    expect(screen.getByText(/Quantitativo de Materiais/i)).toBeDefined();

    // Clica para ver apenas Ambientes
    fireEvent.click(screen.getByRole("button", { name: /Ambientes \(1\)/i }));
    expect(screen.getByText(/Ambientes Auditados na Prancha/i)).toBeDefined();
    expect(screen.queryByText(/Quantitativo de Materiais/i)).toBeNull();
  });
});

