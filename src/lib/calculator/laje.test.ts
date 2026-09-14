import { describe, expect, it } from "vitest";
import {
  calcularLajeTrelicada,
  ESPESSURA_PADRAO_CAPA_LAJE_M,
  CONSUMO_PADRAO_MALHA_Q61_KG_M2,
  type AmbienteLaje,
} from "./laje";
import { MATERIAIS } from "./composicoes";

describe("calcularLajeTrelicada (SINAPI 92760, SINAPI 92761, NBR 14859-1, NBR 6118)", () => {
  it("expõe as constantes normativas padrão de capa (5cm) e malha Q-61 (0,97 kg/m²)", () => {
    expect(ESPESSURA_PADRAO_CAPA_LAJE_M).toBe(0.05);
    expect(CONSUMO_PADRAO_MALHA_Q61_KG_M2).toBe(0.97);
  });

  it("calcula laje pré-moldada treliçada H=12cm, concreto de capa e malha Q-61 para 1 quarto e 1 banheiro", () => {
    // Quarto: 16m²
    // Banheiro: 4m²
    // Área total de laje: 20m²
    const ambientes: AmbienteLaje[] = [
      { nome: "Quarto", area_m2: 16, pagina_origem: 1 },
      { nome: "Banheiro", area_m2: 4, pagina_origem: 1 },
    ];

    const itens = calcularLajeTrelicada(ambientes, {
      modoCalculo: "compra_canteiro",
    });

    expect(itens).toHaveLength(3);

    const [laje, concretoCapa, malha] = itens;

    // 1. Laje Pré-Moldada Treliçada H=12cm (m²)
    expect(laje.material).toBe(MATERIAIS.LAJE_TRELICADA_EPS.material);
    expect(laje.unidade).toBe("m²");
    expect(laje.quantidadeProjeto).toBe(20);
    // Compra canteiro (+5% perda TCPO): 20 * 1.05 = 21.00 m²
    expect(laje.quantidadeCompra).toBe(21);
    expect(laje.quantidade).toBe(21);
    expect(laje.memoriaEstruturada?.grandezaBase).toBe(20);
    expect(laje.memoriaEstruturada?.unidadeBase).toBe("m²");
    expect(laje.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(laje.memoriaEstruturada?.composicao?.codigo).toBe("92760");
    expect(laje.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("m²");
    expect(laje.memoria).toContain("área coberta = 20,00m²");
    expect(laje.memoria).toContain("+ 5% de perda canteiro TCPO");
    expect(laje.memoria).toContain("NBR 14859-1 / TCPO PINI");
    expect(laje.memoria).toContain("Fonte do índice:");
    expect(laje.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 2. Concreto Usinado Fck 25 MPa para Capa de Laje (m³)
    expect(concretoCapa.material).toBe(
      MATERIAIS.CONCRETO_CAPA_LAJE_FCK25.material,
    );
    expect(concretoCapa.unidade).toBe("m³");
    // 20 m² * 0.05m = 1.00 m³
    expect(concretoCapa.quantidadeProjeto).toBe(1);
    // Compra canteiro (+5% perda TCPO): 1.00 * 1.05 = 1.05 m³
    expect(concretoCapa.quantidadeCompra).toBe(1.05);
    expect(concretoCapa.quantidade).toBe(1.05);
    expect(concretoCapa.memoriaEstruturada?.grandezaBase).toBe(1);
    expect(concretoCapa.memoriaEstruturada?.unidadeBase).toBe("m³");
    expect(concretoCapa.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(concretoCapa.memoriaEstruturada?.composicao?.codigo).toBe("92722");
    expect(concretoCapa.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("m³");
    expect(concretoCapa.memoria).toContain("5cm de espessura sobre 20,00m² de laje");
    expect(concretoCapa.memoria).toContain("1,00m³");
    expect(concretoCapa.memoria).toContain("+ 5% de perda TCPO canteiro");
    expect(concretoCapa.memoria).toContain("NBR 14859-1 / NBR 6118");
    expect(concretoCapa.memoria).toContain("Fonte do índice:");
    expect(concretoCapa.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 3. Malha de Aço Soldada Q-61 (kg)
    expect(malha.material).toBe(MATERIAIS.MALHA_ACO_SOLDA_Q61.material);
    expect(malha.unidade).toBe("kg");
    // 20 m² * 0.97 kg/m² = 19.40 kg
    expect(malha.quantidadeProjeto).toBe(19.4);
    // Compra canteiro (+10% perda TCPO): 19.40 * 1.10 = 21.34 kg
    expect(malha.quantidadeCompra).toBe(21.34);
    expect(malha.quantidade).toBe(21.34);
    expect(malha.memoriaEstruturada?.grandezaBase).toBe(19.4);
    expect(malha.memoriaEstruturada?.unidadeBase).toBe("kg");
    expect(malha.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(malha.memoriaEstruturada?.composicao?.codigo).toBe("92761");
    expect(malha.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("kg");
    expect(malha.memoria).toContain("0,97 kg/m² sobre 20,00m² de laje");
    expect(malha.memoria).toContain("19,40kg");
    expect(malha.memoria).toContain("+ 10% de perda canteiro TCPO (transpasse e recortes)");
    expect(malha.memoria).toContain("NBR 14859-1 / TCPO PINI");
    expect(malha.memoria).toContain("Fonte do índice:");
    expect(malha.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);
  });

  it("calcula com parâmetros customizados de espessura de capa, malha e perdas", () => {
    const ambientes: AmbienteLaje[] = [
      { nome: "Sala Comercial", area_m2: 50 },
    ];

    const itens = calcularLajeTrelicada(ambientes, {
      espessuraCapaM: 0.06, // 6cm
      consumoMalhaKgM2: 1.2,
      margemPerdaLaje: 0.08, // 8%
      margemPerdaConcretoCapa: 0.07, // 7%
      margemPerdaMalha: 0.12, // 12%
      modoCalculo: "compra_canteiro",
    });

    const [laje, concretoCapa, malha] = itens;

    // Laje: 50 m²
    expect(laje.quantidadeProjeto).toBe(50);
    expect(laje.quantidadeCompra).toBe(54); // 50 * 1.08 = 54
    expect(laje.quantidade).toBe(54);

    // Concreto Capa: 50 * 0.06 = 3.00 m³
    expect(concretoCapa.quantidadeProjeto).toBe(3);
    expect(concretoCapa.quantidadeCompra).toBe(3.21); // 3 * 1.07 = 3.21
    expect(concretoCapa.quantidade).toBe(3.21);

    // Malha: 50 * 1.20 = 60.00 kg
    expect(malha.quantidadeProjeto).toBe(60);
    expect(malha.quantidadeCompra).toBe(67.2); // 60 * 1.12 = 67.20
    expect(malha.quantidade).toBe(67.2);
  });

  it("suporta modo SINAPI oficial (perda 0%) vs modo Compra Canteiro", () => {
    const ambientes: AmbienteLaje[] = [
      { nome: "Quarto", area_m2: 25 },
    ];

    const itensSinapi = calcularLajeTrelicada(ambientes, {
      modoCalculo: "sinapi_oficial",
    });

    const [lajeSinapi, concretoSinapi, malhaSinapi] = itensSinapi;

    expect(lajeSinapi.modoCalculo).toBe("sinapi_oficial");
    expect(lajeSinapi.quantidade).toBe(lajeSinapi.quantidadeProjeto);
    expect(lajeSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(lajeSinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");

    expect(concretoSinapi.modoCalculo).toBe("sinapi_oficial");
    expect(concretoSinapi.quantidade).toBe(concretoSinapi.quantidadeProjeto);
    expect(concretoSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(concretoSinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");

    expect(malhaSinapi.modoCalculo).toBe("sinapi_oficial");
    expect(malhaSinapi.quantidade).toBe(malhaSinapi.quantidadeProjeto);
    expect(malhaSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(malhaSinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");

    const itensCanteiro = calcularLajeTrelicada(ambientes, {
      modoCalculo: "compra_canteiro",
    });

    const [lajeCanteiro, concretoCanteiro, malhaCanteiro] = itensCanteiro;

    expect(lajeCanteiro.quantidade).toBe(lajeCanteiro.quantidadeCompra);
    expect(concretoCanteiro.quantidade).toBe(concretoCanteiro.quantidadeCompra);
    expect(malhaCanteiro.quantidade).toBe(malhaCanteiro.quantidadeCompra);
  });

  it("lida com lista vazia de ambientes sem erros", () => {
    // Retorno vazio por padrão
    expect(calcularLajeTrelicada([])).toEqual([]);

    // Retorno de 3 itens zerados quando exigirItensZeradosSeVazio
    const itensZerados = calcularLajeTrelicada([], {
      exigirItensZeradosSeVazio: true,
      totalDeAmbientes: 0,
    });
    expect(itensZerados).toHaveLength(3);
    itensZerados.forEach((item) => {
      expect(item.quantidade).toBe(0);
      expect(item.quantidadeProjeto).toBe(0);
      expect(item.quantidadeCompra).toBe(0);
    });

    // Área zero
    const itensZero = calcularLajeTrelicada([{ nome: "Vazio", area_m2: 0 }]);
    expect(itensZero).toHaveLength(3);
    itensZero.forEach((item) => {
      expect(item.quantidade).toBe(0);
      expect(item.quantidadeProjeto).toBe(0);
      expect(item.quantidadeCompra).toBe(0);
    });
  });

  it("aplica resolução temporal nas composições SINAPI 92760 e 92761", () => {
    const ambientes: AmbienteLaje[] = [
      { nome: "Quarto", area_m2: 20 },
    ];

    // Vigência 2026-08
    const itensAgo = calcularLajeTrelicada(ambientes, {
      filtroResolucao: { dataReferencia: "2026-08-15" },
    });
    const lajeAgo = itensAgo.find((i) => i.material.includes("Laje Pré-Moldada"));
    expect(lajeAgo?.memoriaEstruturada?.composicao?.codigo).toBe("92760");
    expect(lajeAgo?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-08-01");
    expect(lajeAgo?.memoriaEstruturada?.composicao?.descricao).toContain("Versão Anterior");

    const malhaAgo = itensAgo.find((i) => i.material.includes("Malha"));
    expect(malhaAgo?.memoriaEstruturada?.composicao?.codigo).toBe("92761");
    expect(malhaAgo?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-08-01");
    expect(malhaAgo?.memoriaEstruturada?.composicao?.descricao).toContain("Versão Anterior");

    // Vigência 2026-09
    const itensSet = calcularLajeTrelicada(ambientes, {
      filtroResolucao: { dataReferencia: "2026-09-05" },
    });
    const lajeSet = itensSet.find((i) => i.material.includes("Laje Pré-Moldada"));
    expect(lajeSet?.memoriaEstruturada?.composicao?.codigo).toBe("92760");
    expect(lajeSet?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-09-01");
    expect(lajeSet?.memoriaEstruturada?.composicao?.descricao).toBe(
      "Laje pré-moldada unidirecional com vigotas treliçadas e EPS/lajotas H=12cm, escoramento e capa de concreto Fck 25 MPa",
    );

    const malhaSet = itensSet.find((i) => i.material.includes("Malha"));
    expect(malhaSet?.memoriaEstruturada?.composicao?.codigo).toBe("92761");
    expect(malhaSet?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-09-01");
    expect(malhaSet?.memoriaEstruturada?.composicao?.descricao).toBe(
      "Armadura de distribuição em malha de aço soldada Q-61 (CA-60 3,4mm 15x15cm) para capa de laje",
    );
  });
});
