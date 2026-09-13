import { describe, expect, it } from "vitest";
import { calcularFachadaExterna } from "./fachada";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import type { Esquadria } from "@/types/extraction";

describe("calcularFachadaExterna (SINAPI 87878, 87530, 90107)", () => {
  it("quantifica os 3 itens de fachada para varanda externa no modo compra canteiro (10% de perda)", () => {
    // Varanda de 16m² (perímetro bruto estimado = 4 * sqrt(16) = 16m)
    // Pé-direito = 3.0m
    // Área bruta = 16m * 3.0m = 48.00 m²
    // Sem esquadrias: área líquida = 48.00 m²
    // Qtd. Projeto = 48.00 m²
    // Qtd. Compra = 48.00 * 1.10 = 52.80 m²
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Varanda Gourmet", area_m2: 16, pagina_origem: 1 },
      { nome: "Sala de Estar", area_m2: 30, pagina_origem: 1 },
    ];

    const itens = calcularFachadaExterna(
      ambientes,
      3.0,
      undefined,
      undefined,
      2,
      "compra_canteiro",
    );

    expect(itens).toHaveLength(3);

    const [chapisco, emboco, pintura] = itens;

    // 1. Chapisco
    expect(chapisco.material).toBe(MATERIAIS.CHAPISCO_FACHADA.material);
    expect(chapisco.unidade).toBe("m²");
    expect(chapisco.quantidadeProjeto).toBe(48);
    expect(chapisco.quantidadeCompra).toBe(52.8);
    expect(chapisco.quantidade).toBe(52.8);
    expect(chapisco.memoriaEstruturada?.composicao?.codigo).toBe("87878");
    expect(chapisco.memoriaEstruturada?.grandezaBase).toBe(48);
    expect(chapisco.memoriaEstruturada?.unidadeBase).toBe("m²");
    expect(chapisco.memoria).toContain("Varanda Gourmet");
    expect(chapisco.memoria).not.toContain("Sala de Estar");

    // 2. Emboço com Hidrófugo
    expect(emboco.material).toBe(MATERIAIS.EMBOCO_FACHADA_HIDROFUGO.material);
    expect(emboco.unidade).toBe("m²");
    expect(emboco.quantidadeProjeto).toBe(48);
    expect(emboco.quantidadeCompra).toBe(52.8);
    expect(emboco.quantidade).toBe(52.8);
    expect(emboco.memoriaEstruturada?.composicao?.codigo).toBe("87530");

    // 3. Pintura Externa
    expect(pintura.material).toBe(MATERIAIS.PINTURA_EXTERNA_FACHADA.material);
    expect(pintura.unidade).toBe("m²");
    expect(pintura.quantidadeProjeto).toBe(48);
    expect(pintura.quantidadeCompra).toBe(52.8);
    expect(pintura.quantidade).toBe(52.8);
    expect(pintura.memoriaEstruturada?.composicao?.codigo).toBe("90107");
  });

  it("aplica dedução normativa de vãos SINAPI/TCPO (regra dos 2,00m²)", () => {
    // Varanda de 25m² (perímetro bruto estimado = 4 * sqrt(25) = 20m)
    // Pé-direito = 2.70m
    // Área bruta = 20 * 2.70 = 54.00 m²
    // Esquadrias:
    // - Janela de 1.00 x 1.20 = 1.20 m² (<= 2.00m²: desconto 0)
    // - Porta de sacada de 2.20 x 2.10 = 4.62 m² (> 2.00m²: desconta 4.62 - 2.00 = 2.62 m²)
    // Desconto total = 2.62 m²
    // Área líquida = 54.00 - 2.62 = 51.38 m²
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Sacada", area_m2: 25, pagina_origem: 2 },
    ];

    const esquadrias: Esquadria[] = [
      {
        codigo: "J1",
        tipo: "janela",
        largura_m: 1.0,
        altura_m: 1.2,
        quantidade: 1,
        ambiente: "Sacada",
      },
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 2.2,
        altura_m: 2.1,
        quantidade: 1,
        ambiente: "Sacada",
      },
    ];

    const itens = calcularFachadaExterna(
      ambientes,
      2.7,
      esquadrias,
      undefined,
      1,
      "compra_canteiro",
      "sinapi_normativo",
    );

    expect(itens).toHaveLength(3);
    const chapisco = itens[0];

    expect(chapisco.quantidadeProjeto).toBe(51.38);
    // Compra canteiro: 51.38 * 1.10 = 56.518 -> 56.52
    expect(chapisco.quantidadeCompra).toBe(56.52);
    expect(chapisco.memoria).toContain("deduzindo 2,62m² de vãos excedentes a 2,00m²");
  });

  it("retorna lista vazia quando o projeto não possui ambientes externos", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Quarto 1", area_m2: 12 },
      { nome: "Sala", area_m2: 20 },
      { nome: "Cozinha", area_m2: 8 },
    ];

    const itens = calcularFachadaExterna(ambientes, 2.7);
    expect(itens).toEqual([]);
  });

  it("retorna itens zerados quando exigirItensZeradosSeVazio for solicitado (ex: escopo ativo)", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Quarto 1", area_m2: 12 },
      { nome: "Sala", area_m2: 20 },
    ];

    const itens = calcularFachadaExterna(
      ambientes,
      2.7,
      undefined,
      undefined,
      2,
      "compra_canteiro",
      "sinapi_normativo",
      { exigirItensZeradosSeVazio: true },
    );

    expect(itens).toHaveLength(3);
    expect(itens[0].quantidade).toBe(0);
    expect(itens[0].quantidadeProjeto).toBe(0);
    expect(itens[0].quantidadeCompra).toBe(0);
    expect(itens[0].memoria).toContain("Nenhum ambiente externo");
  });

  it("suporta o modo SINAPI oficial (perda 0% no takeoff líquido)", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Terraço", area_m2: 9 }, // perimetro = 12m, área bruta = 12 * 2.7 = 32.40 m²
    ];

    const itens = calcularFachadaExterna(
      ambientes,
      2.7,
      undefined,
      undefined,
      1,
      "sinapi_oficial",
    );

    expect(itens).toHaveLength(3);
    const chapisco = itens[0];

    expect(chapisco.quantidadeProjeto).toBe(32.4);
    expect(chapisco.quantidadeCompra).toBe(35.64);
    expect(chapisco.quantidade).toBe(32.4); // no modo sinapi_oficial, quantidade = quantidadeProjeto
    expect(chapisco.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(chapisco.memoria).toContain("Takeoff Líquido Oficial SINAPI: 32,40m²");
  });

  it("permite margem de perda customizada para canteiro", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Alpendre", area_m2: 16 }, // perimetro = 16m, bruta = 16 * 2.5 = 40.00 m²
    ];

    const itens = calcularFachadaExterna(
      ambientes,
      2.5,
      undefined,
      0.15, // 15% custom
      1,
      "compra_canteiro",
    );

    expect(itens).toHaveLength(3);
    const chapisco = itens[0];
    expect(chapisco.quantidadeProjeto).toBe(40);
    expect(chapisco.quantidadeCompra).toBe(46); // 40 * 1.15 = 46.00
    expect(chapisco.quantidade).toBe(46);
    expect(chapisco.memoria).toContain("+ 15% de perda canteiro (premissa de obra configurada)");
  });

  it("agrega múltiplos ambientes externos preservando rastreabilidade e páginas", () => {
    const ambientes: AmbienteParaRodape[] = [
      { nome: "Varanda", area_m2: 9, pagina_origem: 1 }, // perim = 12m * 2.7 = 32.40 m²
      { nome: "Terraço", area_m2: 16, pagina_origem: 3 }, // perim = 16m * 2.7 = 43.20 m²
    ];

    const itens = calcularFachadaExterna(ambientes, 2.7);
    expect(itens).toHaveLength(3);

    const chapisco = itens[0];
    // Área total líquida = 32.40 + 43.20 = 75.60 m²
    expect(chapisco.quantidadeProjeto).toBe(75.6);
    expect(chapisco.memoriaEstruturada?.origem.ambientes).toEqual([
      "Varanda",
      "Terraço",
    ]);
    expect(chapisco.memoriaEstruturada?.origem.paginas).toEqual([1, 3]);
  });
});
