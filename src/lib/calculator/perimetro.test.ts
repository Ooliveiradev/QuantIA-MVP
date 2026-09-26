import { describe, expect, it } from "vitest";
import {
  arredondar2Casas,
  calcularPerimetroLiquidoAmbiente,
  calcularRodapeLinear,
  calcularSoleirasPortas,
  calcularPeitorisJanelas,
  estimarPerimetroBruto,
  estimarVaoPorta,
} from "./perimetro";

describe("arredondar2Casas", () => {
  it("arredonda corretamente valores decimais", () => {
    expect(arredondar2Casas(10.555)).toBe(10.56);
    expect(arredondar2Casas(10.554)).toBe(10.55);
    expect(arredondar2Casas(0)).toBe(0);
  });
});

describe("estimarPerimetroBruto", () => {
  it("calcula 4 * sqrt(área) para ambientes ortogonais", () => {
    expect(estimarPerimetroBruto(16)).toBe(16); // 4 * 4 = 16
    expect(estimarPerimetroBruto(25)).toBe(20); // 4 * 5 = 20
    expect(estimarPerimetroBruto(9)).toBe(12); // 4 * 3 = 12
    expect(estimarPerimetroBruto(2.8)).toBe(6.69); // 4 * 1.67332 = 6.69
  });

  it("retorna 0 para áreas nulas, negativas ou inválidas", () => {
    expect(estimarPerimetroBruto(0)).toBe(0);
    expect(estimarPerimetroBruto(-10)).toBe(0);
    expect(estimarPerimetroBruto(Number.NaN)).toBe(0);
  });
});

describe("estimarVaoPorta", () => {
  it("retorna 0,70m para banheiros, lavabos, sanitários e despensas", () => {
    expect(estimarVaoPorta("Banheiro Social")).toBe(0.7);
    expect(estimarVaoPorta("Banheiro Suíte")).toBe(0.7);
    expect(estimarVaoPorta("Lavabo")).toBe(0.7);
    expect(estimarVaoPorta("W.C. Serviço")).toBe(0.7);
    expect(estimarVaoPorta("Sanitário PCD")).toBe(0.7);
    expect(estimarVaoPorta("Despensa")).toBe(0.7);
    expect(estimarVaoPorta("Depósito")).toBe(0.7);
  });

  it("retorna 1,60m (2 vãos) para circulações e corredores", () => {
    expect(estimarVaoPorta("Circulação")).toBe(1.6);
    expect(estimarVaoPorta("Corredor")).toBe(1.6);
    expect(estimarVaoPorta("Hall dos Quartos")).toBe(1.6);
  });

  it("retorna 0,80m padrão para quartos, salas, cozinhas e demais recintos", () => {
    expect(estimarVaoPorta("Dormitório 01")).toBe(0.8);
    expect(estimarVaoPorta("Suíte Master")).toBe(0.8);
    expect(estimarVaoPorta("Sala de Estar")).toBe(0.8);
    expect(estimarVaoPorta("Cozinha")).toBe(0.8);
    expect(estimarVaoPorta("Varanda Gourmet")).toBe(0.8);
    expect(estimarVaoPorta(null)).toBe(0.8);
    expect(estimarVaoPorta("")).toBe(0.8);
  });
});

describe("calcularPerimetroLiquidoAmbiente", () => {
  it("calcula perímetro bruto, vão de porta e perímetro líquido", () => {
    const quarto = calcularPerimetroLiquidoAmbiente("Quarto 1", 16, 1);
    expect(quarto.perimetroBrutoM).toBe(16);
    expect(quarto.vaoPortaM).toBe(0.8);
    expect(quarto.perimetroLiquidoM).toBe(15.2);
    expect(quarto.paginaOrigem).toBe(1);

    const bwc = calcularPerimetroLiquidoAmbiente("Banheiro", 4, 2);
    expect(bwc.perimetroBrutoM).toBe(8);
    expect(bwc.vaoPortaM).toBe(0.7);
    expect(bwc.perimetroLiquidoM).toBe(7.3);
  });

  it("protege contra perímetro líquido negativo", () => {
    const minicell = calcularPerimetroLiquidoAmbiente("Depósito", 0.01);
    expect(minicell.perimetroLiquidoM).toBe(0);
  });
});

describe("calcularRodapeLinear", () => {
  it("calcula rodapé com 5% de perda padrão e memória explicativa", () => {
    const ambientes = [
      { nome: "Quarto 1", area_m2: 16, pagina_origem: 1 }, // bruto 16 - 0.8 = 15.2
      { nome: "Banheiro", area_m2: 4, pagina_origem: 2 }, // bruto 8 - 0.7 = 7.3
    ];

    // Base líquida: 15.2 + 7.3 = 22.50m
    // Com 5% de perda: 22.50 * 1.05 = 23.63m (arredondado 2 casas)
    const item = calcularRodapeLinear(ambientes);

    expect(item.material).toBe("Rodapé Linear");
    expect(item.unidade).toBe("m");
    expect(item.quantidade).toBe(23.63);
    expect(item.confianca).toBe("media");

    expect(item.memoria).toContain("Quarto 1");
    expect(item.memoria).toContain("Banheiro");
    expect(item.memoria).toContain("22,50m linear");
    expect(item.memoria).toContain("+ 5% de perda");
    expect(item.memoria).toContain("Valor derivado geometricamente");

    expect(item.memoriaEstruturada?.origem.classeDado).toBe("derivado");
    expect(item.memoriaEstruturada?.origem.ambientes).toEqual([
      "Quarto 1",
      "Banheiro",
    ]);
    expect(item.memoriaEstruturada?.origem.paginas).toEqual([1, 2]);
    expect(item.memoriaEstruturada?.grandezaBase).toBe(22.5);
    expect(item.memoriaEstruturada?.unidadeBase).toBe("m");
    expect(item.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(item.memoriaEstruturada?.grandezaComPerda).toBe(23.63);
  });

  it("aplica margemPerdaGlobal customizada quando fornecida", () => {
    const ambientes = [{ nome: "Sala", area_m2: 25, pagina_origem: 1 }];
    // Bruto 20 - 0.8 = 19.2m
    // Perda 10% (0.10) => 19.2 * 1.10 = 21.12m
    const item = calcularRodapeLinear(ambientes, 0.1);

    expect(item.quantidade).toBe(21.12);
    expect(item.memoria).toContain("+ 10% de perda (premissa de obra configurada)");
    expect(item.memoriaEstruturada?.perdaAplicadaPercentual).toBe(10);
  });

  it("retorna item zerado quando a lista de ambientes é vazia", () => {
    const item = calcularRodapeLinear([]);
    expect(item.quantidade).toBe(0);
    expect(item.unidade).toBe("m");
    expect(item.confianca).toBe("media");
    expect(item.memoria).toContain("Nenhum ambiente informado");
    expect(item.memoriaEstruturada?.origem.classeDado).toBe("derivado");
  });
});

describe("calcularSoleirasPortas", () => {
  it("calcula soleiras de granito com base nas larguras das portas informadas", () => {
    const esquadrias = [
      { codigo: "P1", tipo: "porta" as const, largura_m: 0.8, altura_m: 2.1, quantidade: 2 },
      { codigo: "P2", tipo: "porta" as const, largura_m: 0.9, altura_m: 2.1, quantidade: 1 },
    ];
    // 2 * 0.8 + 1 * 0.9 = 2.50m
    // Perda 5%: 2.50 * 1.05 = 2.63m
    const item = calcularSoleirasPortas(esquadrias);
    expect(item.material).toBe("Soleira em Granito Polido L=15cm");
    expect(item.unidade).toBe("m");
    expect(item.quantidadeProjeto).toBe(2.5);
    expect(item.quantidade).toBe(2.63);
    expect(item.memoria).toContain("2,50m linear");
  });

  it("calcula soleiras em modo oficial SINAPI sem margem de perda no takeoff", () => {
    const esquadrias = [
      { codigo: "P1", tipo: "porta" as const, largura_m: 0.8, altura_m: 2.1, quantidade: 1 },
    ];
    const item = calcularSoleirasPortas(
      esquadrias,
      [],
      undefined,
      "sinapi_oficial",
    );
    expect(item.quantidade).toBe(0.8);
    expect(item.quantidadeProjeto).toBe(0.8);
  });
});

describe("calcularPeitorisJanelas", () => {
  it("calcula peitoris com pingadeira com transpasse lateral de 5cm por lado (10cm total)", () => {
    const esquadrias = [
      { codigo: "J1", tipo: "janela" as const, largura_m: 1.2, altura_m: 1.2, quantidade: 2 },
    ];
    // Cada peitoril: 1.20 + 0.10 = 1.30m. Total 2 janelas = 2.60m
    // Perda 5%: 2.60 * 1.05 = 2.73m
    const item = calcularPeitorisJanelas(esquadrias);
    expect(item.material).toBe("Peitoril em Granito Polido com Pingadeira L=15cm");
    expect(item.unidade).toBe("m");
    expect(item.quantidadeProjeto).toBe(2.6);
    expect(item.quantidade).toBe(2.73);
    expect(item.memoria).toContain("2,60m linear");
  });
});
