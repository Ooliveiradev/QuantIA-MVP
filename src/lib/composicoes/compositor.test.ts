import { describe, expect, it } from "vitest";
import { quantificarGrandezas } from "@/lib/quantificador/quantificador";
import { aplicarComposicoes } from "./compositor";
import type { Ambiente } from "@/types/extraction";
import { MATERIAIS } from "@/lib/calculator/composicoes";

function criarAmbiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado, confianca: "alta" };
}

describe("Agente de Composições (src/lib/composicoes)", () => {
  it("converte grandezas físicas em quantitativos de materiais com perdas normativas", () => {
    const ambientes = [
      criarAmbiente("Sala", 24, "Porcelanato 90x90"),
      criarAmbiente("Quarto", 12, "Laminado"),
    ];

    const grandezas = quantificarGrandezas(ambientes);
    const resultado = aplicarComposicoes(grandezas, undefined, ambientes);

    expect(resultado.areaTotalM2).toBe(36);
    // Porcelanato: 24 * 1.08 = 25.92
    // Laminado: 12 * 1.08 = 12.96
    // Total com perda: 38.88 m²
    expect(resultado.areaComPerdaM2).toBeCloseTo(38.88, 4);

    const porcelanato = resultado.itens.find((i) => i.material === "Porcelanato 90x90");
    expect(porcelanato).toBeDefined();
    expect(porcelanato?.quantidade).toBeCloseTo(25.92, 4);
    expect(porcelanato?.memoriaEstruturada?.composicao?.fonte).toContain("SINAPI");

    const argamassa = resultado.itens.find((i) =>
      i.material.includes("Argamassa"),
    );
    expect(argamassa?.quantidade).toBeCloseTo(38.88 * 5, 4);
  });

  it("permite customização de margem de perda global sobre os materiais", () => {
    const ambientes = [criarAmbiente("Sala", 100, "Porcelanato 90x90")];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      { margemPerdaGlobal: 0.15 },
      ambientes,
    );

    const itemPiso = resultado.itens.find((i) => i.material.includes("Porcelanato"));
    expect(itemPiso?.quantidade).toBe(115);
    expect(itemPiso?.memoria).toContain("+ 15% de perda (premissa de obra configurada)");
  });

  it("filtra itens conforme os IDs de escopo especificados", () => {
    const ambientes = [criarAmbiente("Sala", 25, "Porcelanato")];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      { scopeItemIds: ["argamassa"] },
      ambientes,
    );

    expect(resultado.itens.length).toBe(1);
    expect(resultado.itens[0].material).toBe(MATERIAIS.ARGAMASSA_COLANTE_ACIII.material);
  });

  it("produz resultado coerente a partir apenas de GrandezasFisicas sem lista original de ambientes", () => {
    const ambientes = [criarAmbiente("Varanda", 10, "Cerâmica 45x45")];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(grandezas);
    expect(resultado.areaTotalM2).toBe(10);
    expect(resultado.itens.length).toBeGreaterThan(0);
  });
});
