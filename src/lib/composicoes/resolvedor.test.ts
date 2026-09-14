import { describe, expect, it } from "vitest";
import {
  resolverComposicao,
} from "./resolvedor";
import {
  importarComposicoesSinapi,
  normalizarDataVigencia,
  type RegistroSinapiBruto,
} from "./importador/sinapi-importer";

describe("Resolvedor de Composições e Temporalidade (Issue #85)", () => {
  it("resolve composição SINAPI oficial por código", () => {
    const res = resolverComposicao("87251");
    expect(res).not.toBeNull();
    expect(res?.composicao.codigo).toBe("87251");
    expect(res?.composicao.fonte).toBe("sinapi");
    expect(res?.ehParametroProprio).toBe(false);
    expect(res?.procedenciaExplicativa).toContain("SINAPI / Caixa");
  });

  it("resolve composição por nome de serviço canônico", () => {
    const res = resolverComposicao("concreto");
    expect(res).not.toBeNull();
    expect(res?.composicao.codigo).toBe("94970");
    expect(res?.composicao.descricao).toContain("Concreto usinado");

    const resAco = resolverComposicao("aco");
    expect(resAco?.composicao.codigo).toBe("92762");

    const resEletro = resolverComposicao("eletroduto");
    expect(resEletro?.composicao.codigo).toBe("91834");

    const resEsgoto = resolverComposicao("tubo_esgoto");
    expect(resEsgoto?.composicao.codigo).toBe("89714");

    const resFormaViga = resolverComposicao("forma_viga");
    expect(resFormaViga?.composicao.codigo).toBe("92431");

    const resFormaPilar = resolverComposicao("forma_pilar");
    expect(resFormaPilar?.composicao.codigo).toBe("92433");
  });

  it("aplica resolução temporal devolvendo a versão vigente para a data do orçamento", () => {
    // 87251 tem versões 2026-08-01 e 2026-09-01 no catálogo
    const resAgosto = resolverComposicao("87251", {
      dataReferencia: "2026-08-15",
    });
    expect(resAgosto?.versaoUtilizada).toBe("2026-08");
    expect(resAgosto?.dataVigenciaUtilizada).toBe("2026-08-01");

    const resSetembro = resolverComposicao("87251", {
      dataReferencia: "2026-09-15",
    });
    expect(resSetembro?.versaoUtilizada).toBe("2026-09");
    expect(resSetembro?.dataVigenciaUtilizada).toBe("2026-09-01");

    // 92433 (Fôrmas de Pilares) tem versões 2026-08 e 2026-09
    const resPilarAgo = resolverComposicao("92433", {
      dataReferencia: "2026-08-15",
    });
    expect(resPilarAgo?.versaoUtilizada).toBe("2026-08");
    expect(resPilarAgo?.composicao.descricao).toContain("Versão Anterior");

    const resPilarSet = resolverComposicao("92433", {
      dataReferencia: "2026-09-15",
    });
    expect(resPilarSet?.versaoUtilizada).toBe("2026-09");
    expect(resPilarSet?.composicao.descricao).toContain("fôrma de pilares");
  });

  it("aplica precedência de parâmetros próprios do usuário sobrepondo a referência pública", () => {
    const res = resolverComposicao("87251", {
      parametrosProprios: [
        {
          codigoComposicao: "87251",
          coeficienteConsumo: 6.2,
          margemPerda: 0.12,
          descricaoCustomizada: "Porcelanato Próprio Escritório Alfa",
        },
      ],
    });

    expect(res).not.toBeNull();
    expect(res?.ehParametroProprio).toBe(true);
    expect(res?.procedenciaExplicativa).toContain("Composição Própria do Usuário");
    expect(res?.composicao.descricao).toBe("Porcelanato Próprio Escritório Alfa");
    expect(res?.composicao.insumos[0].perdaPadrao).toBe(0.12);
  });

  it("retorna null para código inexistente", () => {
    const res = resolverComposicao("CODIGO_INEXISTENTE_99999");
    expect(res).toBeNull();
  });
});

describe("Importador de Planilhas Oficiais SINAPI (Issue #85)", () => {
  it("normaliza formatos variados de data de vigência", () => {
    expect(normalizarDataVigencia("2026-09")).toBe("2026-09-01");
    expect(normalizarDataVigencia("2026-08-15")).toBe("2026-08-15");
    expect(normalizarDataVigencia("09/2026")).toBe("2026-09-01");
  });

  it("importa registros brutos e constrói composições analíticas estruturadas", () => {
    const registros: RegistroSinapiBruto[] = [
      {
        codigoComposicao: "99991",
        descricaoComposicao: "Serviço de Teste Analítico",
        unidadeComposicao: "m²",
        mesAnoVigencia: "2026-09",
        estadoUF: "SP",
        codigoInsumo: "INS-01",
        descricaoInsumo: "Insumo Primário",
        unidadeInsumo: "kg",
        coeficienteInsumo: 4.5,
        perdaPadraoInsumo: 0.05,
      },
      {
        codigoComposicao: "99991",
        descricaoComposicao: "Serviço de Teste Analítico",
        unidadeComposicao: "m²",
        mesAnoVigencia: "2026-09",
        estadoUF: "SP",
        codigoInsumo: "INS-02",
        descricaoInsumo: "Insumo Secundário",
        unidadeInsumo: "L",
        coeficienteInsumo: 1.2,
        perdaPadraoInsumo: 0.0,
      },
    ];

    const resultado = importarComposicoesSinapi(registros);
    expect(resultado.sucesso).toBe(true);
    expect(resultado.totalComposicoesProcessadas).toBe(1);
    expect(resultado.composicoes[0].codigo).toBe("99991");
    expect(resultado.composicoes[0].insumos.length).toBe(2);
    expect(resultado.composicoes[0].insumos[0].coeficiente).toBe(4.5);
  });
});
