import { describe, expect, it } from "vitest";
import { parsearExtracaoEstrutural } from "./estrutural";
import { parsearExtracaoEletrico } from "./eletrico";
import { parsearExtracaoHidrossanitario } from "./hidrossanitario";

describe("Extratores Especializados por Disciplina (Issue #87)", () => {
  describe("Estrutural", () => {
    it("parseia dados estruturais válidos com volume, armadura e formas", () => {
      const raw = {
        projeto: "Edifício Horizonte",
        volumeConcretoTotalM3: 45.5,
        taxaAcoKgM3: 95.0,
        massaTotalAcoKg: 4322.5,
        areaFormasM2: 320.0,
        classeConcretoFck: "C30",
        elementos: [
          { elemento: "Vigas", volumeM3: 18.0, armaduraKg: 1800 },
          { elemento: "Pilares", volumeM3: 12.5, armaduraKg: 1300 },
        ],
      };

      const res = parsearExtracaoEstrutural(raw);
      expect(res.projeto).toBe("Edifício Horizonte");
      expect(res.volumeConcretoTotalM3).toBe(45.5);
      expect(res.massaTotalAcoKg).toBe(4322.5);
      expect(res.areaFormasM2).toBe(320.0);
      expect(res.elementos.length).toBe(2);
    });

    it("lida defensivamente com dados ausentes ou malformados", () => {
      const res = parsearExtracaoEstrutural(null);
      expect(res.volumeConcretoTotalM3).toBeNull();
      expect(res.elementos).toEqual([]);
    });
  });

  describe("Elétrico", () => {
    it("parseia dados elétricos válidos com pontos, eletrodutos e cabos", () => {
      const raw = {
        projeto: "Residencial Park",
        totalPontosTomadaIluminacao: 48,
        comprimentoEletrodutosM: 120.5,
        comprimentoCabosFiosM: 350.0,
        totalQuadrosDistribuicao: 1,
        pontosPorAmbiente: [
          { ambiente: "Sala", pontos: 12, areaDeclaradaM2: 22.0 },
          { ambiente: "Cozinha", pontos: 10, areaDeclaradaM2: 14.5 },
        ],
      };

      const res = parsearExtracaoEletrico(raw);
      expect(res.totalPontosTomadaIluminacao).toBe(48);
      expect(res.comprimentoEletrodutosM).toBe(120.5);
      expect(res.pontosPorAmbiente.length).toBe(2);
      expect(res.pontosPorAmbiente[0].pontos).toBe(12);
    });

    it("lida defensivamente com dados nulos", () => {
      const res = parsearExtracaoEletrico({});
      expect(res.totalPontosTomadaIluminacao).toBe(0);
      expect(res.comprimentoEletrodutosM).toBe(0);
    });
  });

  describe("Hidrossanitário", () => {
    it("parseia dados hidrossanitários válidos com esgoto e água fria", () => {
      const raw = {
        projeto: "Casa Lagoa",
        comprimentoTubulacaoAguaFriaM: 42.0,
        comprimentoTubulacaoEsgotoM: 28.5,
        totalPontosConsumo: 8,
        totalPecasConexoes: 24,
        tubulacoesPorAmbiente: [
          { ambiente: "Banheiro", tipo: "esgoto", comprimentoM: 14.0 },
          { ambiente: "Banheiro", tipo: "agua_fria", comprimentoM: 18.0 },
        ],
      };

      const res = parsearExtracaoHidrossanitario(raw);
      expect(res.comprimentoTubulacaoAguaFriaM).toBe(42.0);
      expect(res.comprimentoTubulacaoEsgotoM).toBe(28.5);
      expect(res.totalPontosConsumo).toBe(8);
      expect(res.tubulacoesPorAmbiente.length).toBe(2);
    });

    it("lida defensivamente com dados nulos", () => {
      const res = parsearExtracaoHidrossanitario(null);
      expect(res.comprimentoTubulacaoAguaFriaM).toBe(0);
      expect(res.comprimentoTubulacaoEsgotoM).toBe(0);
    });
  });
});
