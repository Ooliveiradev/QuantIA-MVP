import { describe, expect, it } from "vitest";
import { calcularAlvenariaBlocos } from "./alvenaria";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import type { Esquadria } from "@/types/extraction";

describe("calcularAlvenariaBlocos (SINAPI 89044 / TCPO)", () => {
  it("quantifica alvenaria (m²), blocos cerâmicos (un) e argamassa de assentamento (m³) em canteiro", () => {
    // Ambiente: Sala 25m² (perímetro bruto = 4 * sqrt(25) = 20m)
    // Pé-direito: 2.50m
    // Área bruta = 20 * 2.50 = 50.00 m²
    // Sem esquadrias -> Área líquida = 50.00 m²
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Sala de Estar", area_m2: 25, pagina_origem: 1 },
    ];

    const itens = calcularAlvenariaBlocos(
      ambientes,
      2.5,
      undefined,
      undefined,
      1,
      "compra_canteiro",
    );

    expect(itens).toHaveLength(3);

    const [alvenaria, blocos, argamassa] = itens;

    // 1. Alvenaria de Vedação (m²)
    expect(alvenaria.material).toBe(MATERIAIS.ALVENARIA_VEDACAO.material);
    expect(alvenaria.unidade).toBe("m²");
    expect(alvenaria.quantidadeProjeto).toBe(50);
    // 50 * 1.08 = 54.00 m²
    expect(alvenaria.quantidadeCompra).toBe(54);
    expect(alvenaria.quantidade).toBe(54);
    expect(alvenaria.memoriaEstruturada?.unidadeBase).toBe("m²");
    expect(alvenaria.memoriaEstruturada?.grandezaBase).toBe(50);
    expect(alvenaria.memoriaEstruturada?.perdaAplicadaPercentual).toBe(8);
    expect(alvenaria.memoriaEstruturada?.composicao?.codigo).toBe("89044");

    // 2. Blocos Cerâmicos (un) [25 un/m²]
    expect(blocos.material).toBe(MATERIAIS.BLOCO_CERAMICO_9X19X19.material);
    expect(blocos.unidade).toBe("un");
    // 50 m² * 25 un/m² = 1250 un
    expect(blocos.quantidadeProjeto).toBe(1250);
    // 1250 * 1.08 = 1350 un
    expect(blocos.quantidadeCompra).toBe(1350);
    expect(blocos.quantidade).toBe(1350);
    expect(blocos.memoriaEstruturada?.unidadeBase).toBe("un");
    expect(blocos.memoriaEstruturada?.grandezaBase).toBe(1250);
    expect(blocos.memoriaEstruturada?.perdaAplicadaPercentual).toBe(8);

    // 3. Argamassa de Assentamento (m³) [0.015 m³/m²]
    expect(argamassa.material).toBe(
      MATERIAIS.ARGAMASSA_ASSENTAMENTO_ALVENARIA.material,
    );
    expect(argamassa.unidade).toBe("m³");
    // 50 m² * 0.015 = 0.75 m³
    expect(argamassa.quantidadeProjeto).toBe(0.75);
    // 0.75 * 1.10 = 0.825 m³
    expect(argamassa.quantidadeCompra).toBe(0.825);
    expect(argamassa.quantidade).toBe(0.825);
    expect(argamassa.memoriaEstruturada?.unidadeBase).toBe("m³");
    expect(argamassa.memoriaEstruturada?.grandezaBase).toBe(0.75);
    expect(argamassa.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
    expect(argamassa.memoria).toContain("cimento CP-II");
    expect(argamassa.memoria).toContain("areia média");
  });

  it("aplica dedução normativa de vãos SINAPI/TCPO pela regra dos 2,00m²", () => {
    // Ambiente: Quarto 16m² (perímetro = 4 * sqrt(16) = 16m)
    // Pé-direito = 3.00m -> Área bruta = 16 * 3.00 = 48.00 m²
    // Esquadrias:
    // - Porta de 0.80 x 2.10 = 1.68 m² (<= 2.00m²: sem desconto)
    // - Janela de 2.00 x 1.50 = 3.00 m² (> 2.00m²: desconta 3.00 - 2.00 = 1.00 m²)
    // Desconto total = 1.00 m²
    // Área líquida = 48.00 - 1.00 = 47.00 m²
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Quarto Casal", area_m2: 16 },
    ];
    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 0.8,
        altura_m: 2.1,
        quantidade: 1,
        ambiente: "Quarto Casal",
      },
      {
        codigo: "J1",
        tipo: "janela",
        largura_m: 2.0,
        altura_m: 1.5,
        quantidade: 1,
        ambiente: "Quarto Casal",
      },
    ];

    const itens = calcularAlvenariaBlocos(
      ambientes,
      3.0,
      esquadrias,
      undefined,
      1,
      "compra_canteiro",
      "sinapi_normativo",
    );

    expect(itens).toHaveLength(3);
    const [alvenaria, blocos, argamassa] = itens;

    expect(alvenaria.quantidadeProjeto).toBe(47);
    expect(alvenaria.quantidadeCompra).toBe(50.76); // 47 * 1.08 = 50.76

    expect(blocos.quantidadeProjeto).toBe(1175); // 47 * 25 = 1175 un
    expect(blocos.quantidadeCompra).toBe(1269); // 1175 * 1.08 = 1269 un

    expect(argamassa.quantidadeProjeto).toBe(0.705); // 47 * 0.015 = 0.705 m³
    expect(argamassa.quantidadeCompra).toBe(0.7755); // 0.705 * 1.10 = 0.7755 m³
  });

  it("suporta o modo SINAPI oficial (perda zero no takeoff líquido)", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Sala", area_m2: 36 }, // perimetro = 24m, peDireito = 2.7 -> bruta = 64.80 m²
    ];

    const itens = calcularAlvenariaBlocos(
      ambientes,
      2.7,
      undefined,
      undefined,
      1,
      "sinapi_oficial",
    );

    expect(itens).toHaveLength(3);
    const [alvenaria, blocos, argamassa] = itens;

    expect(alvenaria.quantidade).toBe(64.8);
    expect(alvenaria.quantidadeProjeto).toBe(64.8);
    expect(alvenaria.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);

    expect(blocos.quantidade).toBe(1620); // 64.8 * 25 = 1620
    expect(blocos.quantidadeProjeto).toBe(1620);
    expect(blocos.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);

    expect(argamassa.quantidade).toBe(0.972); // 64.8 * 0.015 = 0.972
    expect(argamassa.quantidadeProjeto).toBe(0.972);
    expect(argamassa.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
  });

  it("garante consistência dimensional na memória de cálculo estruturada", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Cozinha", area_m2: 9, pagina_origem: 2 }, // perimetro = 12m, h = 2.7m -> 32.40 m²
    ];

    const itens = calcularAlvenariaBlocos(ambientes, 2.7);
    const [alvenaria, blocos, argamassa] = itens;

    // Alvenaria deve ter unidadeBase "m²"
    expect(alvenaria.memoriaEstruturada?.unidadeBase).toBe("m²");
    expect(alvenaria.memoriaEstruturada?.grandezaBase).toBe(32.4);

    // Blocos deve ter unidadeBase "un"
    expect(blocos.memoriaEstruturada?.unidadeBase).toBe("un");
    expect(blocos.memoriaEstruturada?.grandezaBase).toBe(810); // 32.4 * 25

    // Argamassa deve ter unidadeBase "m³"
    expect(argamassa.memoriaEstruturada?.unidadeBase).toBe("m³");
    expect(argamassa.memoriaEstruturada?.grandezaBase).toBe(0.486); // 32.4 * 0.015
  });

  it("trata projetos com lista vazia de ambientes", () => {
    // Retorno limpo por padrão
    expect(calcularAlvenariaBlocos([])).toEqual([]);

    // Retorno com 3 itens zerados quando exigirItensZeradosSeVazio for solicitado
    const itens = calcularAlvenariaBlocos(
      [],
      2.7,
      undefined,
      undefined,
      0,
      "compra_canteiro",
      "sinapi_normativo",
      { exigirItensZeradosSeVazio: true },
    );

    expect(itens).toHaveLength(3);
    expect(itens[0].quantidade).toBe(0);
    expect(itens[1].quantidade).toBe(0);
    expect(itens[2].quantidade).toBe(0);
  });

  it("permite customização da margem de perda global", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Depósito", area_m2: 16 }, // perimetro = 16m, h = 2.5m -> 40.00 m²
    ];

    const itens = calcularAlvenariaBlocos(
      ambientes,
      2.5,
      undefined,
      0.15, // 15% custom
      1,
      "compra_canteiro",
    );

    const [alvenaria, blocos, argamassa] = itens;
    expect(alvenaria.quantidadeCompra).toBe(46); // 40 * 1.15 = 46.00
    expect(blocos.quantidadeCompra).toBe(1150); // 1000 * 1.15 = 1150
    expect(argamassa.quantidadeCompra).toBe(0.69); // 0.60 * 1.15 = 0.69
  });
});
