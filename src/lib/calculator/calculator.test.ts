import { describe, expect, it } from "vitest";
import type { Ambiente } from "@/types/extraction";
import { calcularQuantitativos } from "@/lib/calculator/calculator";

function ambiente(nome: string, area_m2: number | null): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado: null };
}

describe("calcularQuantitativos", () => {
  it("aplica 8% de perda sobre a soma das áreas", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto", 12),
    ]);

    expect(resultado.areaTotalM2).toBe(36);
    expect(resultado.areaComPerdaM2).toBeCloseTo(38.88, 6);
  });

  it("calcula o consumo de argamassa colante a 5 kg/m² sobre a área com perda", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto", 12),
    ]);
    const argamassa = resultado.itens.find(
      (item) => item.material === "Argamassa Colante ACIII",
    );

    expect(argamassa?.quantidade).toBeCloseTo(38.88 * 5, 6);
    expect(argamassa?.unidade).toBe("kg");
  });

  it("calcula o consumo de rejunte a 0,5 kg/m² sobre a área com perda", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto", 12),
    ]);
    const rejunte = resultado.itens.find((item) => item.material === "Rejunte");

    expect(rejunte?.quantidade).toBeCloseTo(38.88 * 0.5, 6);
    expect(rejunte?.unidade).toBe("kg");
  });

  it("gera a memória de cálculo textual do piso a partir dos dados reais", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto", 12),
    ]);
    const piso = resultado.itens.find((item) => item.material === "Piso");

    expect(piso?.memoria).toBe(
      "Soma das áreas (Sala 24,00m² + Quarto 12,00m²) = 36,00m². + 8% de perda = 38,88m² de Piso.",
    );
  });

  it("gera memória de cálculo consistente para argamassa e rejunte", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto", 12),
    ]);
    const argamassa = resultado.itens.find(
      (item) => item.material === "Argamassa Colante ACIII",
    );
    const rejunte = resultado.itens.find((item) => item.material === "Rejunte");

    expect(argamassa?.memoria).toBe(
      "Área com perda (38,88m²) × 5,00kg/m² = 194,40kg de Argamassa Colante ACIII.",
    );
    expect(rejunte?.memoria).toBe(
      "Área com perda (38,88m²) × 0,50kg/m² = 19,44kg de Rejunte.",
    );
  });

  it("lida com múltiplos ambientes (mais de dois)", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto 1", 12),
      ambiente("Quarto 2", 10),
      ambiente("Banheiro", 4),
    ]);

    expect(resultado.areaTotalM2).toBe(50);
    expect(resultado.areaComPerdaM2).toBeCloseTo(54, 6);
  });

  it("lida com valores decimais de área", () => {
    const resultado = calcularQuantitativos([ambiente("Varanda", 7.35)]);

    expect(resultado.areaComPerdaM2).toBeCloseTo(7.35 * 1.08, 6);
  });

  it("lida com ambiente sem área (área zero)", () => {
    const resultado = calcularQuantitativos([ambiente("Área externa", 0)]);

    expect(resultado.areaTotalM2).toBe(0);
    expect(resultado.areaComPerdaM2).toBe(0);
    resultado.itens.forEach((item) => expect(item.quantidade).toBe(0));
  });

  it("lida com lista vazia de ambientes", () => {
    const resultado = calcularQuantitativos([]);

    expect(resultado.areaTotalM2).toBe(0);
    expect(resultado.areaComPerdaM2).toBe(0);
    const piso = resultado.itens.find((item) => item.material === "Piso");
    expect(piso?.memoria).toBe(
      "Nenhum ambiente informado. Área total = 0m² de Piso.",
    );
  });

  it("ignora ambientes com área ausente (null) na soma e na memória do piso", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Banheiro", null),
    ]);

    expect(resultado.areaTotalM2).toBe(24);
    expect(resultado.areaComPerdaM2).toBeCloseTo(24 * 1.08, 6);
    const piso = resultado.itens.find((item) => item.material === "Piso");
    expect(piso?.memoria).toBe(
      "Soma das áreas (Sala 24,00m²) = 24,00m². + 8% de perda = 25,92m² de Piso.",
    );
  });

  it("zera o piso quando nenhum ambiente tem área informada", () => {
    const resultado = calcularQuantitativos([
      ambiente("Banheiro", null),
      ambiente("Varanda", null),
    ]);

    expect(resultado.areaTotalM2).toBe(0);
    const piso = resultado.itens.find((item) => item.material === "Piso");
    expect(piso?.quantidade).toBe(0);
    expect(piso?.memoria).toBe(
      "Nenhum ambiente com área informada. Área total = 0m² de Piso.",
    );
  });
});
