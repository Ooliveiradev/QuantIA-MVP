import { describe, expect, it } from "vitest";
import type { Ambiente, Esquadria } from "@/types/extraction";
import { quantificarGrandezas } from "./quantificador";

function criarAmbiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
  pagina_origem: number = 1,
): Ambiente {
  return {
    nome,
    area_m2,
    tipo_acabamento_informado,
    pagina_origem,
    confianca: "alta",
  };
}

describe("Agente Quantificador (src/lib/quantificador)", () => {
  it("computa grandezas físicas puras (m², m, m³ e un) para ambientes residenciais", () => {
    const ambientes = [
      criarAmbiente("Sala de Estar", 25, "Porcelanato 90x90", 1),
      criarAmbiente("Quarto 1", 16, "Laminado", 1),
      criarAmbiente("Banheiro", 4, "Cerâmica 45x45", 2),
    ];

    const grandezas = quantificarGrandezas(ambientes);

    // 1. Áreas de piso (m²)
    expect(grandezas.areaTotalPisoM2.valor).toBe(45);
    expect(grandezas.areaTotalPisoM2.unidade).toBe("m²");
    expect(grandezas.areaTotalPisoM2.origem).toBe("lido");
    expect(grandezas.pisosPorAcabamento).toHaveLength(3);

    // 2. Perímetros (m)
    // Sala 25m² -> bruto 20m, vao 0.8m -> liq 19.2m
    // Quarto 16m² -> bruto 16m, vao 0.8m -> liq 15.2m
    // Banheiro 4m² -> bruto 8m, vao 0.7m -> liq 7.3m
    // Total bruto: 44.00m; Total líquido: 41.70m
    expect(grandezas.perimetroBrutoTotalM.valor).toBe(44);
    expect(grandezas.perimetroBrutoTotalM.unidade).toBe("m");
    expect(grandezas.perimetroBrutoTotalM.origem).toBe("derivado");
    expect(grandezas.perimetroLiquidoTotalM.valor).toBe(41.7);
    expect(grandezas.perimetroLiquidoTotalM.unidade).toBe("m");

    // 3. Pé-direito padrão e volume (m e m³)
    expect(grandezas.peDireitoM.valor).toBe(2.7);
    expect(grandezas.peDireitoM.origem).toBe("derivado");
    // Volume total: 45 * 2.7 = 121.50 m³
    expect(grandezas.volumeTotalM3.valor).toBe(121.5);
    expect(grandezas.volumeTotalM3.unidade).toBe("m³");

    // 4. Paredes verticais (m²)
    // Bruta: 44 * 2.7 = 118.80 m²
    expect(grandezas.areaParedesBrutaM2.valor).toBe(118.8);
    expect(grandezas.areaParedesLiquidaM2.valor).toBeGreaterThan(0);
    expect(grandezas.areaParedesLiquidaM2.valor).toBeLessThan(118.8);
    expect(grandezas.areaParedesLiquidaM2.detalhes).toContain(
      `− área total dos vãos (${grandezas.esquadrias.areaTotalVaosM2}m²)`,
    );
    expect(grandezas.areaParedesLiquidaM2.valor).toBeCloseTo(
      grandezas.areaParedesBrutaM2.valor - grandezas.esquadrias.areaTotalVaosM2,
      2,
    );
    expect(grandezas.areaParedesLiquidaM2.detalhes).not.toContain("2,00m²");

    // 5. Contagem de esquadrias (un) no modo paramétrico
    expect(grandezas.esquadrias.origemVaos).toBe("parametrico");
    expect(grandezas.esquadrias.totalPortas).toBe(3);
    expect(grandezas.esquadrias.totalJanelas).toBe(3);
    expect(grandezas.esquadrias.totalUnidades).toBe(6);
  });

  it("utiliza pé-direito informado pelo usuário e registra procedência 'informado_usuario'", () => {
    const ambientes = [criarAmbiente("Sala Comercial", 100, "Granilite")];

    const grandezas = quantificarGrandezas(ambientes, {
      peDireitoM: 3.5,
    });

    expect(grandezas.peDireitoM.valor).toBe(3.5);
    expect(grandezas.peDireitoM.origem).toBe("informado_usuario");
    expect(grandezas.volumeTotalM3.valor).toBe(350); // 100 * 3.5
  });

  it("quantifica e deduz esquadrias exatas a partir do quadro de esquadrias da prancha", () => {
    const ambientes = [criarAmbiente("Sala", 25, "Porcelanato")];
    const esquadrias: Esquadria[] = [
      {
        codigo: "P01",
        tipo: "porta",
        largura_m: 0.9,
        altura_m: 2.1,
        quantidade: 2,
      },
      {
        codigo: "J01",
        tipo: "janela",
        largura_m: 2.0,
        altura_m: 1.2,
        quantidade: 1,
      },
    ];

    const grandezas = quantificarGrandezas(ambientes, {
      esquadrias,
      peDireitoM: 3.0,
    });

    expect(grandezas.esquadrias.origemVaos).toBe("quadro_esquadrias");
    expect(grandezas.esquadrias.totalPortas).toBe(2);
    expect(grandezas.esquadrias.totalJanelas).toBe(1);
    expect(grandezas.esquadrias.totalUnidades).toBe(3);

    // Vão portas: 0.9 * 2.1 * 2 = 3.78 m²
    // Vão janelas: 2.0 * 1.2 * 1 = 2.40 m²
    // Total vãos: 6.18 m²
    expect(grandezas.esquadrias.vaoPortasM2).toBe(3.78);
    expect(grandezas.esquadrias.vaoJanelasM2).toBe(2.4);
    expect(grandezas.esquadrias.areaTotalVaosM2).toBe(6.18);

    // Parede bruta: Perímetro 20m * 3.0m = 60.00 m²
    // Parede líquida: 60.00 - 6.18 = 53.82 m²
    expect(grandezas.areaParedesBrutaM2.valor).toBe(60);
    expect(grandezas.areaParedesLiquidaM2.valor).toBe(53.82);
  });

  it("ignora ambientes com área nula e propaga páginas e ambientes detalhados", () => {
    const ambientes = [
      criarAmbiente("Sala", 20, "Piso 1", 1),
      criarAmbiente("Depósito Não Medido", null, null, 2),
    ];

    const grandezas = quantificarGrandezas(ambientes);
    expect(grandezas.areaTotalPisoM2.valor).toBe(20);
    expect(grandezas.ambientesDetalhados).toHaveLength(1);
    expect(grandezas.ambientesDetalhados[0].nome).toBe("Sala");
  });

  it("quantifica grandezas de disciplinas complementares (estrutural, elétrica, hidrossanitária)", () => {
    const ambientes = [criarAmbiente("Sala", 25, "Porcelanato")];
    const grandezas = quantificarGrandezas(ambientes, {
      estrutural: {
        volumeConcretoTotalM3: 30.0,
        taxaAcoKgM3: 90.0,
        massaTotalAcoKg: 2700.0,
        areaFormasM2: 210.0,
        classeConcretoFck: "C30",
        elementos: [],
      },
      eletrico: {
        totalPontosTomadaIluminacao: 36,
        comprimentoEletrodutosM: 85.0,
        comprimentoCabosFiosM: 250.0,
        totalQuadrosDistribuicao: 1,
        pontosPorAmbiente: [],
      },
      hidrossanitario: {
        comprimentoTubulacaoAguaFriaM: 35.0,
        comprimentoTubulacaoEsgotoM: 22.0,
        totalPontosConsumo: 6,
        totalPecasConexoes: 18,
        tubulacoesPorAmbiente: [],
      },
    });

    expect(grandezas.volumeConcretoEstruturalM3?.valor).toBe(30.0);
    expect(grandezas.massaAcoEstruturalKg?.valor).toBe(2700.0);
    expect(grandezas.areaFormasEstruturalM2?.valor).toBe(210.0);
    expect(grandezas.totalPontosEletricos?.valor).toBe(36);
    expect(grandezas.comprimentoEletrodutosM?.valor).toBe(85.0);
    expect(grandezas.comprimentoCabosEletricosM?.valor).toBe(250.0);
    expect(grandezas.tubulacaoAguaFriaM?.valor).toBe(35.0);
    expect(grandezas.tubulacaoEsgotoM?.valor).toBe(22.0);
  });
});
