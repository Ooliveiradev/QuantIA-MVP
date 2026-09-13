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

  it("calcula materiais de disciplinas complementares (estrutura, elétrica, hidrossanitário) e aplica resolução temporal", () => {
    const grandezas = quantificarGrandezas([criarAmbiente("Sala", 30)], {
      estrutural: {
        volumeConcretoTotalM3: 20,
        taxaAcoKgM3: 100,
        massaTotalAcoKg: 2000,
        areaFormasM2: 150,
        classeConcretoFck: "C30",
        elementos: [],
      },
      eletrico: {
        totalPontosTomadaIluminacao: 30,
        comprimentoEletrodutosM: 60,
        comprimentoCabosFiosM: 180,
        totalQuadrosDistribuicao: 1,
        pontosPorAmbiente: [],
      },
      hidrossanitario: {
        comprimentoTubulacaoAguaFriaM: 25,
        comprimentoTubulacaoEsgotoM: 20,
        totalPontosConsumo: 5,
        totalPecasConexoes: 15,
        tubulacoesPorAmbiente: [],
      },
    });

    const resultado = aplicarComposicoes(grandezas, {
      scopeItemIds: ["estrutura", "eletrica", "hidrossanitario"],
      filtroResolucao: {
        dataReferencia: "2026-09-01",
      },
    });

    // Estrutura
    const concreto = resultado.itens.find((i) => i.material.includes("Concreto Usinado"));
    expect(concreto).toBeDefined();
    expect(concreto?.quantidade).toBeCloseTo(20 * 1.03, 2); // 20.6 m³
    expect(concreto?.memoriaEstruturada?.composicao?.codigo).toBe("94970");

    const aco = resultado.itens.find((i) => i.material.includes("Aço CA-50"));
    expect(aco).toBeDefined();
    expect(aco?.quantidade).toBeCloseTo(2000 * 1.07, 2); // 2140 kg

    const formas = resultado.itens.find((i) => i.material.includes("Formas"));
    expect(formas).toBeDefined();
    expect(formas?.quantidade).toBeCloseTo(150 * 1.05, 2); // 157.5 m²

    // Elétrica
    const pontos = resultado.itens.find((i) => i.material.includes("Pontos de Tomada"));
    expect(pontos).toBeDefined();
    expect(pontos?.quantidade).toBe(30);

    const eletrodutos = resultado.itens.find((i) => i.material.includes("Eletroduto"));
    expect(eletrodutos).toBeDefined();
    expect(eletrodutos?.quantidade).toBeCloseTo(60 * 1.05, 2);

    // Hidrossanitário
    const esgoto = resultado.itens.find((i) => i.material.includes("Esgoto"));
    expect(esgoto).toBeDefined();
    expect(esgoto?.quantidade).toBeCloseTo(20 * 1.05, 2);

    const agua = resultado.itens.find((i) => i.material.includes("Água Fria"));
    expect(agua).toBeDefined();
    expect(agua?.quantidade).toBeCloseTo(25 * 1.05, 2);
  });
});
