import { describe, expect, it } from "vitest";
import {
  calcularEstruturaParametrica,
  SECAO_PADRAO_PILAR,
  SECAO_PADRAO_VIGA,
  TAXA_PADRAO_ACO_CA50_KG_M3,
  TAXA_PADRAO_ACO_CA60_KG_M3,
  TAXA_PADRAO_ACO_TOTAL_KG_M3,
} from "./estrutura";
import { MATERIAIS } from "./composicoes";
import type { AmbienteEstrutura } from "./estrutura";
import { quantificarGrandezas } from "@/lib/quantificador/quantificador";
import { aplicarComposicoes } from "@/lib/composicoes/compositor";
import type { Ambiente } from "@/types/extraction";

describe("calcularEstruturaParametrica (SINAPI 92722, SINAPI 92723, SINAPI 92762, SINAPI 92763, SINAPI 92431, SINAPI 92433, NBR 6118, NBR 14931, NBR 15696)", () => {
  it("expõe as seções padrão normativas 14x20cm e taxas de aço 70, 20 e 90 kg/m³", () => {
    expect(SECAO_PADRAO_VIGA).toEqual({ larguraM: 0.14, alturaM: 0.2 });
    expect(SECAO_PADRAO_PILAR).toEqual({ larguraM: 0.14, alturaM: 0.2 });
    expect(TAXA_PADRAO_ACO_CA50_KG_M3).toBe(70);
    expect(TAXA_PADRAO_ACO_CA60_KG_M3).toBe(20);
    expect(TAXA_PADRAO_ACO_TOTAL_KG_M3).toBe(90);
  });

  it("calcula vigas de respaldo, pilares de amarração, armaduras CA-50 e CA-60 e fôrmas em compensado parametricamente para 1 quarto e 1 banheiro", () => {
    // Quarto: 16m² -> Perímetro = 4 * sqrt(16) = 16.00m
    // Banheiro: 4m² -> Perímetro = 4 * sqrt(4) = 8.00m
    // Pé-direito: 2.70m
    const ambientes: AmbienteEstrutura[] = [
      { nome: "Quarto Casal", area_m2: 16, pagina_origem: 1 },
      { nome: "Banheiro Suíte", area_m2: 4, pagina_origem: 1 },
    ];

    const itens = calcularEstruturaParametrica(
      ambientes,
      2.7,
      undefined,
      { modoCalculo: "compra_canteiro" },
    );

    expect(itens).toHaveLength(6);

    const [concreto, vigas, pilares, acoCA50, acoCA60, formas] = itens;

    // 1. Vigas de Respaldo e Cintamento (m linear com ajuste topológico)
    expect(vigas.material).toBe(
      MATERIAIS.VIGAS_CINTAMENTO_CONCRETO.material,
    );
    expect(vigas.unidade).toBe("m");
    // Área total = 20m² -> P_externo = 4 * sqrt(20) = 17.89m
    // Soma perímetros = 16.00 + 8.00 = 24.00m
    // Paredes internas compartilhadas = (24.00 - 17.89) / 2 = 3.06m
    // L_vigas = 17.89 + 3.06 = 20.95m
    expect(vigas.quantidadeProjeto).toBe(20.95);
    // Compra canteiro (+5% perda): 20.95 * 1.05 = 21.9975 -> 22.00m
    expect(vigas.quantidadeCompra).toBe(22);
    expect(vigas.quantidade).toBe(22);
    expect(vigas.memoriaEstruturada?.grandezaBase).toBe(20.95);
    expect(vigas.memoriaEstruturada?.unidadeBase).toBe("m");
    expect(vigas.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(vigas.memoriaEstruturada?.composicao?.codigo).toBe("NBR-6118");
    expect(vigas.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("m");
    expect(vigas.memoria).toContain("envelope externo: 17,89m + paredes internas compartilhadas deduzidas: 3,06m");
    expect(vigas.memoria).toContain("NBR 6118 / NBR 14931");
    expect(vigas.memoria).toContain("Fonte do índice:");
    expect(vigas.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 2. Pilares de Amarração (m linear)
    expect(pilares.material).toBe(
      MATERIAIS.PILARES_AMARRACAO_CONCRETO.material,
    );
    expect(pilares.unidade).toBe("m");
    // 2 ambientes contíguos: 4 cantos + (2-1)*2 = 6 pilares
    // Comprimento linear: 6 * 2.70m = 16.20m
    expect(pilares.quantidadeProjeto).toBe(16.2);
    // Compra canteiro (+5% perda): 16.20 * 1.05 = 17.01m
    expect(pilares.quantidadeCompra).toBe(17.01);
    expect(pilares.quantidade).toBe(17.01);
    expect(pilares.memoriaEstruturada?.grandezaBase).toBe(16.2);
    expect(pilares.memoriaEstruturada?.unidadeBase).toBe("m");
    expect(pilares.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(pilares.memoriaEstruturada?.composicao?.codigo).toBe("NBR-6118");
    expect(pilares.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("m");
    expect(pilares.memoria).toContain("6 pilares");
    expect(pilares.memoria).toContain("pé-direito de 2,70m");
    expect(pilares.memoria).toContain("Fonte do índice:");
    expect(pilares.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 3. Concreto Usinado Fck 25 MPa (m³)
    expect(concreto.material).toBe(
      MATERIAIS.CONCRETO_USINADO_FCK25.material,
    );
    expect(concreto.unidade).toBe("m³");
    // Seções padrão 14x20cm: Área = 0.028 m²
    // Vigas: 20.95m * 0.028 = 0.5866 m³
    // Pilares: 16.20m * 0.028 = 0.4536 m³
    // Total projeto: 0.5866 + 0.4536 = 1.0402 m³ -> arredondado para 1.04 m³
    expect(concreto.quantidadeProjeto).toBe(1.04);
    // Compra (+5% perda): 1.04 * 1.05 = 1.092 -> 1.09 m³
    expect(concreto.quantidadeCompra).toBe(1.09);
    expect(concreto.quantidade).toBe(1.09);
    expect(concreto.memoriaEstruturada?.grandezaBase).toBe(1.04);
    expect(concreto.memoriaEstruturada?.unidadeBase).toBe("m³");
    expect(concreto.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(concreto.memoriaEstruturada?.composicao?.codigo).toBe("92722");
    expect(concreto.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("m³");
    expect(concreto.memoria).toContain("Fck 25 MPa");
    expect(concreto.memoria).toContain("Fonte do índice:");
    expect(concreto.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 4. Armadura de Aço CA-50 (kg) - NBR 6118 / TCPO: 70 kg/m³
    expect(acoCA50.material).toBe(
      MATERIAIS.ACO_CA50.material,
    );
    expect(acoCA50.unidade).toBe("kg");
    // Projeto: 1.04 m³ * 70 kg/m³ = 72.80 kg
    expect(acoCA50.quantidadeProjeto).toBe(72.8);
    // Compra canteiro (+10% perda TCPO): 72.80 * 1.10 = 80.08 kg
    expect(acoCA50.quantidadeCompra).toBe(80.08);
    expect(acoCA50.quantidade).toBe(80.08);
    expect(acoCA50.memoriaEstruturada?.grandezaBase).toBe(72.8);
    expect(acoCA50.memoriaEstruturada?.unidadeBase).toBe("kg");
    expect(acoCA50.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(acoCA50.memoriaEstruturada?.composicao?.codigo).toBe("92762");
    expect(acoCA50.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("kg");
    expect(acoCA50.memoria).toContain("70 kg/m³ sobre 1,04m³ de concreto estrutural");
    expect(acoCA50.memoria).toContain("+ 10% de perda canteiro TCPO (cortes e transpasse)");
    expect(acoCA50.memoria).toContain("NBR 6118 / TCPO PINI");
    expect(acoCA50.memoria).toContain("Fonte do índice:");
    expect(acoCA50.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 5. Armadura de Aço CA-60 para Estribos (kg) - NBR 6118 / TCPO: 20 kg/m³
    expect(acoCA60.material).toBe(
      MATERIAIS.ACO_CA60.material,
    );
    expect(acoCA60.unidade).toBe("kg");
    // Projeto: 1.04 m³ * 20 kg/m³ = 20.80 kg
    expect(acoCA60.quantidadeProjeto).toBe(20.8);
    // Compra canteiro (+10% perda TCPO): 20.80 * 1.10 = 22.88 kg
    expect(acoCA60.quantidadeCompra).toBe(22.88);
    expect(acoCA60.quantidade).toBe(22.88);
    expect(acoCA60.memoriaEstruturada?.grandezaBase).toBe(20.8);
    expect(acoCA60.memoriaEstruturada?.unidadeBase).toBe("kg");
    expect(acoCA60.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(acoCA60.memoriaEstruturada?.composicao?.codigo).toBe("92763");
    expect(acoCA60.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("kg");
    expect(acoCA60.memoria).toContain("20 kg/m³ sobre 1,04m³ de concreto estrutural");
    expect(acoCA60.memoria).toContain("+ 10% de perda canteiro TCPO (cortes e dobras)");
    expect(acoCA60.memoria).toContain("NBR 6118 / TCPO PINI");
    expect(acoCA60.memoria).toContain("Fonte do índice:");
    expect(acoCA60.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);

    // 6. Fôrmas de Madeira Compensada Resinada (m²) - Vigas e Pilares
    expect(formas.material).toBe(
      MATERIAIS.FORMAS_COMPENSADO_RESINADO.material,
    );
    expect(formas.unidade).toBe("m²");
    // Vigas: 2 * 0.20m * 20.95m = 8.38 m²
    // Pilares: 2 * 0.14m * 16.20m = 4.536 -> 4.54 m²
    // Total projeto: 8.38 + 4.54 = 12.92 m²
    expect(formas.quantidadeProjeto).toBe(12.92);
    // Compra canteiro (+10% perda TCPO): 12.92 * 1.10 = 14.212 -> 14.21 m²
    expect(formas.quantidadeCompra).toBe(14.21);
    expect(formas.quantidade).toBe(14.21);
    expect(formas.memoriaEstruturada?.grandezaBase).toBe(12.92);
    expect(formas.memoriaEstruturada?.unidadeBase).toBe("m²");
    expect(formas.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(formas.memoriaEstruturada?.composicao?.codigo).toBe("92431");
    expect(formas.memoriaEstruturada?.composicao?.unidadeConsumo).toBe("m²");
    expect(formas.memoria).toContain("12,92m² de fôrmas");
    expect(formas.memoria).toContain("12,42 m²/m³ de concreto");
    expect(formas.memoria).toContain("+ 10% de perda canteiro TCPO (cortes e ajustes)");
    expect(formas.memoria).toContain("NBR 15696 / TCPO PINI");
    expect(formas.memoria).toContain("Fonte do índice:");
    expect(formas.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);
  });

  it("calcula volume de concreto, taxas de aço e fôrmas com parâmetros customizados", () => {
    // Sala de 25m² -> Perímetro = 4 * sqrt(25) = 20.00m
    // Pé-direito = 3.00m
    // 1 ambiente -> 4 pilares
    // Seção Viga: 15x30cm (0.045 m², h=0.30m)
    // Seção Pilar: 15x25cm (0.0375 m², b=0.15m)
    const ambientes: AmbienteEstrutura[] = [
      { nome: "Sala Ampla", area_m2: 25 },
    ];

    const itens = calcularEstruturaParametrica(
      ambientes,
      3.0,
      undefined,
      {
        secaoViga: { larguraM: 0.15, alturaM: 0.3 },
        secaoPilar: { larguraM: 0.15, alturaM: 0.25 },
        taxaAcoCA50KgM3: 80,
        taxaAcoCA60KgM3: 25,
        margemPerdaAco: 0.12,
        margemPerdaFormas: 0.15,
        modoCalculo: "compra_canteiro",
      },
    );

    const [concreto, vigas, pilares, acoCA50, acoCA60, formas] = itens;

    // Vigas: 20.00m projeto
    expect(vigas.quantidadeProjeto).toBe(20);
    // Pilares: 4 pilares * 3.00m = 12.00m projeto
    expect(pilares.quantidadeProjeto).toBe(12);

    // Volume Vigas: 20.00 * 0.045 = 0.90 m³
    // Volume Pilares: 12.00 * 0.0375 = 0.45 m³
    // Volume total: 0.90 + 0.45 = 1.35 m³
    expect(concreto.quantidadeProjeto).toBe(1.35);
    // Compra (+5% perda): 1.35 * 1.05 = 1.4175 -> 1.42 m³
    expect(concreto.quantidadeCompra).toBe(1.42);
    expect(concreto.quantidade).toBe(1.42);

    // Aço CA-50 customizado: 1.35 m³ * 80 kg/m³ = 108.00 kg
    expect(acoCA50.quantidadeProjeto).toBe(108);
    // Compra com 12% de perda customizada: 108 * 1.12 = 120.96 kg
    expect(acoCA50.quantidadeCompra).toBe(120.96);
    expect(acoCA50.quantidade).toBe(120.96);
    expect(acoCA50.memoriaEstruturada?.perdaAplicadaPercentual).toBe(12);

    // Aço CA-60 customizado: 1.35 m³ * 25 kg/m³ = 33.75 kg
    expect(acoCA60.quantidadeProjeto).toBe(33.75);
    // Compra com 12% de perda customizada: 33.75 * 1.12 = 37.80 kg
    expect(acoCA60.quantidadeCompra).toBe(37.8);
    expect(acoCA60.quantidade).toBe(37.8);
    expect(acoCA60.memoriaEstruturada?.perdaAplicadaPercentual).toBe(12);

    // Fôrmas customizadas:
    // Vigas: 2 * 0.30m * 20.00m = 12.00 m²
    // Pilares: 2 * 0.15m * 12.00m = 3.60 m²
    // Total projeto: 12.00 + 3.60 = 15.60 m²
    expect(formas.quantidadeProjeto).toBe(15.6);
    // Compra com 15% de perda customizada: 15.60 * 1.15 = 17.94 m²
    expect(formas.quantidadeCompra).toBe(17.94);
    expect(formas.quantidade).toBe(17.94);
    expect(formas.memoriaEstruturada?.perdaAplicadaPercentual).toBe(15);
  });

  it("suporta modo SINAPI oficial (perda 0%) vs modo Compra Canteiro (perda 5% concreto / 10% aço e fôrmas)", () => {
    const ambientes: AmbienteEstrutura[] = [
      { nome: "Quarto 1", area_m2: 16 },
    ];

    // Modo SINAPI Oficial: perda aplicada é 0%, quantidade reflete o takeoff líquido puro
    const itensSinapi = calcularEstruturaParametrica(
      ambientes,
      2.7,
      undefined,
      { modoCalculo: "sinapi_oficial" },
    );

    const [concretoSinapi, vigasSinapi, pilaresSinapi, acoCA50Sinapi, acoCA60Sinapi, formasSinapi] = itensSinapi;

    expect(concretoSinapi.modoCalculo).toBe("sinapi_oficial");
    expect(concretoSinapi.quantidade).toBe(concretoSinapi.quantidadeProjeto);
    expect(concretoSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(concretoSinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");

    expect(vigasSinapi.quantidade).toBe(vigasSinapi.quantidadeProjeto);
    expect(vigasSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(vigasSinapi.quantidadeCompra).toBeGreaterThan(vigasSinapi.quantidadeProjeto!);

    expect(pilaresSinapi.quantidade).toBe(pilaresSinapi.quantidadeProjeto);
    expect(pilaresSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);

    expect(acoCA50Sinapi.modoCalculo).toBe("sinapi_oficial");
    expect(acoCA50Sinapi.quantidade).toBe(acoCA50Sinapi.quantidadeProjeto);
    expect(acoCA50Sinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(acoCA50Sinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");
    expect(acoCA50Sinapi.quantidadeCompra).toBeGreaterThan(acoCA50Sinapi.quantidadeProjeto!);

    expect(acoCA60Sinapi.modoCalculo).toBe("sinapi_oficial");
    expect(acoCA60Sinapi.quantidade).toBe(acoCA60Sinapi.quantidadeProjeto);
    expect(acoCA60Sinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(acoCA60Sinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");
    expect(acoCA60Sinapi.quantidadeCompra).toBeGreaterThan(acoCA60Sinapi.quantidadeProjeto!);

    expect(formasSinapi.modoCalculo).toBe("sinapi_oficial");
    expect(formasSinapi.quantidade).toBe(formasSinapi.quantidadeProjeto);
    expect(formasSinapi.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(formasSinapi.memoria).toContain("Takeoff Líquido Oficial SINAPI");
    expect(formasSinapi.quantidadeCompra).toBeGreaterThan(formasSinapi.quantidadeProjeto!);

    // Modo Compra Canteiro: quantidade reflete compras com perdas TCPO
    const itensCanteiro = calcularEstruturaParametrica(
      ambientes,
      2.7,
      undefined,
      { modoCalculo: "compra_canteiro" },
    );

    const [concretoCanteiro, vigasCanteiro, pilaresCanteiro, acoCA50Canteiro, acoCA60Canteiro, formasCanteiro] = itensCanteiro;

    expect(concretoCanteiro.modoCalculo).toBe("compra_canteiro");
    expect(concretoCanteiro.quantidade).toBe(concretoCanteiro.quantidadeCompra);
    expect(concretoCanteiro.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(concretoCanteiro.memoria).toContain("+ 5% de perda TCPO canteiro");

    expect(vigasCanteiro.quantidade).toBe(vigasCanteiro.quantidadeCompra);
    expect(pilaresCanteiro.quantidade).toBe(pilaresCanteiro.quantidadeCompra);

    expect(acoCA50Canteiro.modoCalculo).toBe("compra_canteiro");
    expect(acoCA50Canteiro.quantidade).toBe(acoCA50Canteiro.quantidadeCompra);
    expect(acoCA50Canteiro.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(acoCA50Canteiro.memoria).toContain("+ 10% de perda canteiro TCPO");

    expect(acoCA60Canteiro.modoCalculo).toBe("compra_canteiro");
    expect(acoCA60Canteiro.quantidade).toBe(acoCA60Canteiro.quantidadeCompra);
    expect(acoCA60Canteiro.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(acoCA60Canteiro.memoria).toContain("+ 10% de perda canteiro TCPO");

    expect(formasCanteiro.modoCalculo).toBe("compra_canteiro");
    expect(formasCanteiro.quantidade).toBe(formasCanteiro.quantidadeCompra);
    expect(formasCanteiro.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(formasCanteiro.memoria).toContain("+ 10% de perda canteiro TCPO");
  });

  it("lida com lista vazia de ambientes sem erros (retorno vazio ou itens zerados)", () => {
    // 1. Chamada padrão com lista vazia retorna array vazio sem erro
    const itensVazio = calcularEstruturaParametrica([]);
    expect(itensVazio).toEqual([]);

    // 2. Chamada com exigirItensZeradosSeVazio retorna 6 itens zerados auditáveis
    const itensZerados = calcularEstruturaParametrica([], 2.7, undefined, {
      exigirItensZeradosSeVazio: true,
      totalDeAmbientes: 0,
    });
    expect(itensZerados).toHaveLength(6);
    itensZerados.forEach((item) => {
      expect(item.quantidade).toBe(0);
      expect(item.quantidadeProjeto).toBe(0);
      expect(item.quantidadeCompra).toBe(0);
      expect(item.memoria).toContain("Nenhum ambiente informado no projeto");
    });

    // 3. Ambientes com área zero resultam em quantitativos zerados sem crash
    const itensAreaZero = calcularEstruturaParametrica([
      { nome: "Área Externa", area_m2: 0 },
    ]);
    expect(itensAreaZero).toHaveLength(6);
    itensAreaZero.forEach((item) => {
      expect(item.quantidade).toBe(0);
      expect(item.quantidadeProjeto).toBe(0);
      expect(item.quantidadeCompra).toBe(0);
    });
  });

  it("integra com o Agente de Composições quando grandezas.volumeConcretoEstruturalM3 for ausente", () => {
    const ambientes: Ambiente[] = [
      { nome: "Quarto", area_m2: 16, tipo_acabamento_informado: null, confianca: "alta" },
      { nome: "Banheiro", area_m2: 4, tipo_acabamento_informado: null, confianca: "alta" },
    ];
    const grandezas = quantificarGrandezas(ambientes, { peDireitoM: 2.7 });

    // Sem prancha de engenharia estrutural fornecida
    expect(grandezas.volumeConcretoEstruturalM3).toBeUndefined();

    const resultado = aplicarComposicoes(grandezas, {
      scopeItemIds: ["estrutura"],
      peDireitoM: 2.7,
    }, ambientes);

    expect(resultado.itens).toHaveLength(9);

    const concreto = resultado.itens.find((i) =>
      i.material.includes("Concreto Usinado Bombeável Fck 25 MPa"),
    );
    const vigas = resultado.itens.find((i) =>
      i.material.includes("Vigas de Respaldo e Cintamento"),
    );
    const pilares = resultado.itens.find((i) =>
      i.material.includes("Pilares de Amarração"),
    );
    const acoCA50 = resultado.itens.find((i) =>
      i.material.includes("Aço CA-50"),
    );
    const acoCA60 = resultado.itens.find((i) =>
      i.material.includes("Aço CA-60"),
    );
    const formas = resultado.itens.find((i) =>
      i.material.includes("Fôrmas de Madeira Compensada Resinada"),
    );
    const laje = resultado.itens.find((i) =>
      i.material.includes("Laje Pré-Moldada Treliçada"),
    );
    const concretoCapa = resultado.itens.find((i) =>
      i.material.includes("Capa de Laje"),
    );
    const malha = resultado.itens.find((i) =>
      i.material.includes("Malha de Aço Soldada"),
    );

    expect(concreto).toBeDefined();
    expect(concreto?.quantidadeProjeto).toBe(1.04);
    expect(concreto?.quantidadeCompra).toBe(1.09);

    expect(vigas).toBeDefined();
    expect(vigas?.quantidadeProjeto).toBe(20.95);
    expect(vigas?.quantidadeCompra).toBe(22);

    expect(pilares).toBeDefined();
    expect(pilares?.quantidadeProjeto).toBe(16.2);
    expect(pilares?.quantidadeCompra).toBe(17.01);

    expect(acoCA50).toBeDefined();
    expect(acoCA50?.quantidadeProjeto).toBe(72.8);
    expect(acoCA50?.quantidadeCompra).toBe(80.08);

    expect(acoCA60).toBeDefined();
    expect(acoCA60?.quantidadeProjeto).toBe(20.8);
    expect(acoCA60?.quantidadeCompra).toBe(22.88);

    expect(formas).toBeDefined();
    expect(formas?.quantidadeProjeto).toBe(12.92);
    expect(formas?.quantidadeCompra).toBe(14.21);

    expect(laje).toBeDefined();
    expect(laje?.quantidadeProjeto).toBe(20);
    expect(laje?.quantidadeCompra).toBe(21);

    expect(concretoCapa).toBeDefined();
    expect(concretoCapa?.quantidadeProjeto).toBe(1);
    expect(concretoCapa?.quantidadeCompra).toBe(1.05);

    expect(malha).toBeDefined();
    expect(malha?.quantidadeProjeto).toBe(19.4);
    expect(malha?.quantidadeCompra).toBe(21.34);
  });

  it("mantém cálculo multi-documento exato quando grandezas.volumeConcretoEstruturalM3 estiver presente", () => {
    const ambientes: Ambiente[] = [
      { nome: "Sala", area_m2: 30, tipo_acabamento_informado: null, confianca: "alta" },
    ];
    const grandezas = quantificarGrandezas(ambientes, {
      estrutural: {
        volumeConcretoTotalM3: 20,
        taxaAcoKgM3: 100,
        massaTotalAcoKg: 2000,
        areaFormasM2: 150,
        classeConcretoFck: "C30",
        elementos: [],
      },
    });

    expect(grandezas.volumeConcretoEstruturalM3).toBeDefined();

    const resultado = aplicarComposicoes(grandezas, {
      scopeItemIds: ["estrutura"],
    }, ambientes);

    // Deve conter os itens do projeto estrutural multi-documento (Fck 30 MPa SINAPI 94970, Aço CA-50, Formas)
    const concretoMultiDoc = resultado.itens.find((i) =>
      i.material === "Concreto Usinado Fck 30 MPa",
    );
    expect(concretoMultiDoc).toBeDefined();
    expect(concretoMultiDoc?.quantidade).toBeCloseTo(20 * 1.03, 2);
    expect(concretoMultiDoc?.memoriaEstruturada?.composicao?.codigo).toBe("94970");

    // Não deve conter os itens paramétricos Fck 25 MPa pois temos cálculo estrutural lido
    const concretoParametrico = resultado.itens.find((i) =>
      i.material.includes("Fck 25 MPa"),
    );
    expect(concretoParametrico).toBeUndefined();
  });

  it("aplica resolução temporal no Concreto Fck 25 MPa (92722), Aços CA-50/60 (92762/92763) e Fôrmas (92431)", () => {
    const ambientes: AmbienteEstrutura[] = [
      { nome: "Quarto", area_m2: 16 },
    ];

    // Vigência 2026-08
    const itensAgo = calcularEstruturaParametrica(ambientes, 2.7, undefined, {
      filtroResolucao: { dataReferencia: "2026-08-15" },
    });
    const concretoAgo = itensAgo.find((i) => i.material.includes("Concreto Usinado"));
    expect(concretoAgo?.memoriaEstruturada?.composicao?.codigo).toBe("92722");
    expect(concretoAgo?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-08-01");
    expect(concretoAgo?.memoriaEstruturada?.composicao?.descricao).toContain("Versão Anterior");

    const ca50Ago = itensAgo.find((i) => i.material.includes("CA-50"));
    expect(ca50Ago?.memoriaEstruturada?.composicao?.codigo).toBe("92762");
    expect(ca50Ago?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-08-01");
    expect(ca50Ago?.memoriaEstruturada?.composicao?.descricao).toContain("Versão Anterior");

    const ca60Ago = itensAgo.find((i) => i.material.includes("CA-60"));
    expect(ca60Ago?.memoriaEstruturada?.composicao?.codigo).toBe("92763");
    expect(ca60Ago?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-08-01");
    expect(ca60Ago?.memoriaEstruturada?.composicao?.descricao).toContain("Versão Anterior");

    const formasAgo = itensAgo.find((i) => i.material.includes("Fôrmas"));
    expect(formasAgo?.memoriaEstruturada?.composicao?.codigo).toBe("92431");
    expect(formasAgo?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-08-01");
    expect(formasAgo?.memoriaEstruturada?.composicao?.descricao).toContain("Versão Anterior");

    // Vigência 2026-09
    const itensSet = calcularEstruturaParametrica(ambientes, 2.7, undefined, {
      filtroResolucao: { dataReferencia: "2026-09-05" },
    });
    const concretoSet = itensSet.find((i) => i.material.includes("Concreto Usinado"));
    expect(concretoSet?.memoriaEstruturada?.composicao?.codigo).toBe("92722");
    expect(concretoSet?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-09-01");
    expect(concretoSet?.memoriaEstruturada?.composicao?.descricao).toBe(
      "Concreto usinado bombeável Fck 25 MPa para vigas e lajes, lançado e adensado",
    );

    const ca50Set = itensSet.find((i) => i.material.includes("CA-50"));
    expect(ca50Set?.memoriaEstruturada?.composicao?.codigo).toBe("92762");
    expect(ca50Set?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-09-01");
    expect(ca50Set?.memoriaEstruturada?.composicao?.descricao).toBe(
      "Armação de aço CA-50 em estrutura de concreto armado (corte e dobra)",
    );

    const ca60Set = itensSet.find((i) => i.material.includes("CA-60"));
    expect(ca60Set?.memoriaEstruturada?.composicao?.codigo).toBe("92763");
    expect(ca60Set?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-09-01");
    expect(ca60Set?.memoriaEstruturada?.composicao?.descricao).toBe(
      "Armação de estrutura convencional de concreto armado utilizando aço CA-60 de 5,0mm (corte e dobra para estribos)",
    );

    const formasSet = itensSet.find((i) => i.material.includes("Fôrmas"));
    expect(formasSet?.memoriaEstruturada?.composicao?.codigo).toBe("92431");
    expect(formasSet?.memoriaEstruturada?.composicao?.dataVigencia).toBe("2026-09-01");
    expect(formasSet?.memoriaEstruturada?.composicao?.descricao).toBe(
      "Montagem e desmontagem de fôrma de vigas, com compensado resinado de 17mm, 3 aproveitamentos",
    );
  });
});

