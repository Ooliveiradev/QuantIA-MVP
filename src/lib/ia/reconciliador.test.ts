import { describe, expect, it } from "vitest";
import { reconciliarDisciplinas } from "./reconciliador";
import type { ExtractionResult } from "@/types/extraction";
import type { ExtracaoEletrico, ExtracaoHidrossanitario } from "@/types/multidocumento";

describe("Reconciliador Inter-Disciplinar (Issue #87)", () => {
  it("detecta divergência de área entre Arquitetura e Elétrica", () => {
    const arq: ExtractionResult = {
      ambientes: [
        { nome: "Sala de Estar", area_m2: 20.0, tipo_acabamento_informado: "Porcelanato" },
        { nome: "Quarto 1", area_m2: 12.0, tipo_acabamento_informado: "Laminado" },
      ],
    };

    const eletrico: ExtracaoEletrico = {
      totalPontosTomadaIluminacao: 25,
      comprimentoEletrodutosM: 60,
      comprimentoCabosFiosM: 180,
      totalQuadrosDistribuicao: 1,
      pontosPorAmbiente: [
        // Sala de Estar informada com 25m² na elétrica vs 20m² na arquitetura (25% variação)
        { ambiente: "Sala", pontos: 10, areaDeclaradaM2: 25.0 },
        // Quarto 1 compatível (12m² vs 12m²)
        { ambiente: "Dormitório 1", pontos: 6, areaDeclaradaM2: 12.0 },
      ],
    };

    const divergencias = reconciliarDisciplinas({
      arquitetura: arq,
      eletrico,
    });

    expect(divergencias.length).toBe(1);
    expect(divergencias[0].ambiente).toBe("Sala de Estar");
    expect(divergencias[0].areaArquiteturaM2).toBe(20.0);
    expect(divergencias[0].areaDisciplinaM2).toBe(25.0);
    expect(divergencias[0].disciplina).toBe("eletrico");
    expect(divergencias[0].diferencaM2).toBe(5.0);
    expect(divergencias[0].percentualDivergencia).toBe(25.0);
  });

  it("não reporta divergência quando as medidas são compatíveis ou discrepâncias < 5%", () => {
    const arq: ExtractionResult = {
      ambientes: [
        { nome: "Cozinha", area_m2: 10.0, tipo_acabamento_informado: "Cerâmica" },
      ],
    };

    const hid: ExtracaoHidrossanitario = {
      comprimentoTubulacaoAguaFriaM: 15,
      comprimentoTubulacaoEsgotoM: 12,
      totalPontosConsumo: 4,
      totalPecasConexoes: 10,
      tubulacoesPorAmbiente: [
        // Diferença minúscula de 10.0 vs 10.2m² (2% variação)
        { ambiente: "Cozinha", tipo: "agua_fria", comprimentoM: 10, areaDeclaradaM2: 10.2 },
      ],
    };

    const divergencias = reconciliarDisciplinas({
      arquitetura: arq,
      hidrossanitario: hid,
    });

    expect(divergencias.length).toBe(0);
  });
});
