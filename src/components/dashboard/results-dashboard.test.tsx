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

    expect(screen.getByText("Quantitativo de materiais")).toBeDefined();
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

  it("exibe o botão e banner de reportar problemas em destaque", () => {
    render(
      <ResultsDashboard
        fileName="planta-executiva.pdf"
        resultado={RESULTADO_EXEMPLO}
        inconsistencias={[]}
        onReset={vi.fn()}
      />,
    );

    const reportButtons = screen.getAllByRole("button", {
      name: /reportar problema/i,
    });
    expect(reportButtons.length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(
        /Identificou áreas divergentes, ambientes faltando ou incoerência nos materiais\?/i,
      ),
    ).toBeDefined();
  });
});

