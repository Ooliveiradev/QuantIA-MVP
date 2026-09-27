// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { Inconsistencia } from "@/types/auditor";
import { AuditorWarning } from "./auditor-warning";

describe("AuditorWarning Component", () => {
  afterEach(cleanup);
  it("não renderiza nada quando a lista de inconsistências está vazia", () => {
    const { container } = render(<AuditorWarning inconsistencias={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renderiza aviso no singular quando há exatamente 1 inconsistência", () => {
    const inconsistencias: Inconsistencia[] = [
      {
        tipo: "AREA_AUSENTE",
        ambiente: "Banheiro",
        mensagem:
          "Banheiro: ambiente identificado na planta, mas sem área informada.",
      },
    ];

    render(<AuditorWarning inconsistencias={inconsistencias} />);

    expect(screen.getByRole("status")).toBeDefined();
    expect(screen.getByText("1 ponto precisa de atenção")).toBeDefined();
    expect(
      screen.getByText(
        "Banheiro: ambiente identificado na planta, mas sem área informada.",
      ),
    ).toBeDefined();
  });

  it("renderiza aviso no plural quando há múltiplas inconsistências", () => {
    const inconsistencias: Inconsistencia[] = [
      {
        tipo: "AREA_AUSENTE",
        ambiente: "Banheiro 1",
        mensagem: "Banheiro 1: sem área informada.",
      },
      {
        tipo: "AREA_AUSENTE",
        ambiente: "Varanda",
        mensagem: "Varanda: sem área informada.",
      },
    ];

    render(<AuditorWarning inconsistencias={inconsistencias} />);

    expect(screen.getByText("2 pontos precisam de atenção")).toBeDefined();
    expect(screen.getByText("Banheiro 1: sem área informada.")).toBeDefined();
    expect(screen.getByText("Varanda: sem área informada.")).toBeDefined();
  });

  it("renderiza badges de severidade (Alta, Média, Aviso)", () => {
    const inconsistencias: Inconsistencia[] = [
      {
        tipo: "AREA_AUSENTE",
        ambiente: "Banheiro",
        mensagem: "Banheiro sem área.",
        severidade: "alta",
      },
      {
        tipo: "AREA_FORA_DE_FAIXA",
        ambiente: "Lavabo",
        mensagem: "Lavabo área atípica.",
        severidade: "media",
      },
      {
        tipo: "ACABAMENTO_AUSENTE",
        ambiente: "Depósito",
        mensagem: "Depósito sem acabamento.",
        severidade: "baixa",
      },
    ];

    render(<AuditorWarning inconsistencias={inconsistencias} />);

    expect(screen.getByText("Alta")).toBeDefined();
    expect(screen.getByText("Média")).toBeDefined();
    expect(screen.getByText("Aviso")).toBeDefined();
  });
});
