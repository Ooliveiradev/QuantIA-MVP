import { describe, expect, it } from "vitest";
import type { Esquadria } from "@/types/extraction";
import {
  calcularAreaBrutaParedes,
  calcularAreaLiquidaParedes,
  calcularAreaVaosEsquadrias,
  calcularEmbocoReboco,
  calcularPinturaInterna,
} from "./paredes";

describe("calcularAreaBrutaParedes", () => {
  it("multiplica a soma dos perímetros pelo pé-direito", () => {
    const ambientes = [
      { nome: "Quarto", area_m2: 16 }, // P = 4 * 4 = 16m
      { nome: "Sala", area_m2: 25 }, // P = 4 * 5 = 20m
    ];
    // Perímetro total: 36m. Com h = 2.70m: 36 * 2.70 = 97.20m²
    expect(calcularAreaBrutaParedes(ambientes, 2.7)).toBe(97.2);
  });

  it("retorna 0 para lista vazia ou pé-direito nulo", () => {
    expect(calcularAreaBrutaParedes([], 2.7)).toBe(0);
    expect(calcularAreaBrutaParedes([{ nome: "Sala", area_m2: 25 }], 0)).toBe(0);
  });
});

describe("calcularAreaVaosEsquadrias", () => {
  it("calcula área exata quando fornecido o quadro de esquadrias", () => {
    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 0.8,
        altura_m: 2.1,
        quantidade: 2,
      }, // 2 * (0.8 * 2.1) = 3.36m²
      {
        codigo: "J1",
        tipo: "janela",
        largura_m: 1.5,
        altura_m: 1.2,
        quantidade: 1,
      }, // 1.80m²
    ];

    const { areaTotalVaosM2, origemVaos } =
      calcularAreaVaosEsquadrias(esquadrias);
    expect(areaTotalVaosM2).toBe(5.16); // 3.36 + 1.80 = 5.16
    expect(origemVaos).toBe("quadro_esquadrias");
  });

  it("aplica dedução paramétrica quando não há esquadrias fornecidas", () => {
    const ambientes = [{ nome: "Quarto 1", area_m2: 16 }];
    const { areaTotalVaosM2, origemVaos } = calcularAreaVaosEsquadrias(
      undefined,
      ambientes,
    );

    // Porta 0.8 * 2.1 = 1.68m² + Janela 1.2 * 1.2 = 1.44m² => 3.12m²
    expect(areaTotalVaosM2).toBe(3.12);
    expect(origemVaos).toBe("parametrico");
  });
});

describe("calcularAreaLiquidaParedes", () => {
  it("subtrai a área de vãos da área bruta de paredes", () => {
    const ambientes = [{ nome: "Quarto 1", area_m2: 16 }]; // P = 16m * 2.7 = 43.20m²
    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 0.8,
        altura_m: 2.1,
        quantidade: 1,
      }, // 1.68m²
      {
        codigo: "J1",
        tipo: "janela",
        largura_m: 1.2,
        altura_m: 1.2,
        quantidade: 1,
      }, // 1.44m²
    ]; // Vãos = 3.12m²

    const { areaBrutaM2, areaVaosM2, areaLiquidaM2 } =
      calcularAreaLiquidaParedes(ambientes, 2.7, esquadrias);

    expect(areaBrutaM2).toBe(43.2);
    expect(areaVaosM2).toBe(3.12);
    expect(areaLiquidaM2).toBe(40.08); // 43.20 - 3.12 = 40.08
  });
});

describe("calcularEmbocoReboco", () => {
  it("calcula emboço e reboco com 8% de perda padrão e memória detalhada", () => {
    const ambientes = [
      { nome: "Quarto", area_m2: 16, pagina_origem: 1 }, // P = 16m * 2.5 = 40m²
    ];
    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 1.0,
        altura_m: 2.0,
        quantidade: 1,
      }, // 2m² vãos
    ];

    // Líquido: 40 - 2 = 38m²
    // Perda 8%: 38 * 1.08 = 41.04m²
    const item = calcularEmbocoReboco(ambientes, 2.5, esquadrias);

    expect(item.material).toBe("Emboço e Reboco Interno");
    expect(item.unidade).toBe("m²");
    expect(item.quantidade).toBe(41.04);
    expect(item.confianca).toBe("media");
    expect(item.memoria).toContain("Quadro de Esquadrias");
    expect(item.memoria).toContain("+ 8% de perda");
    expect(item.memoriaEstruturada?.origem.classeDado).toBe("derivado");
    expect(item.memoriaEstruturada?.grandezaBase).toBe(38);
  });

  it("aplica margemPerdaGlobal customizada quando informada", () => {
    const ambientes = [{ nome: "Quarto", area_m2: 16 }];
    // Líquido com dedução paramétrica: 43.20 - 3.12 = 40.08m²
    // Com perda 10%: 40.08 * 1.10 = 44.09m²
    const item = calcularEmbocoReboco(ambientes, 2.7, undefined, 0.1);

    expect(item.quantidade).toBe(44.09);
    expect(item.memoria).toContain(
      "+ 10% de perda (premissa de obra configurada)",
    );
  });

  it("retorna item zerado para lista vazia", () => {
    const item = calcularEmbocoReboco([]);
    expect(item.quantidade).toBe(0);
    expect(item.memoria).toContain("Nenhum ambiente informado");
  });
});

describe("calcularPinturaInterna", () => {
  it("calcula pintura acrílica com 5% de perda padrão e memória estruturada", () => {
    const ambientes = [{ nome: "Sala", area_m2: 25, pagina_origem: 2 }]; // P = 20m * 2.7 = 54m²
    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 1.0,
        altura_m: 2.0,
        quantidade: 2,
      }, // 4m²
    ];

    // Líquido: 54 - 4 = 50m²
    // Perda 5%: 50 * 1.05 = 52.50m²
    const item = calcularPinturaInterna(ambientes, 2.7, esquadrias);

    expect(item.material).toBe("Pintura Acrílica Interna (2 demãos)");
    expect(item.unidade).toBe("m²");
    expect(item.quantidade).toBe(52.5);
    expect(item.confianca).toBe("media");
    expect(item.memoria).toContain("50,00m²");
    expect(item.memoria).toContain("+ 5% de perda");
    expect(item.memoriaEstruturada?.origem.classeDado).toBe("derivado");
  });

  it("retorna item zerado para lista vazia", () => {
    const item = calcularPinturaInterna([]);
    expect(item.quantidade).toBe(0);
    expect(item.memoria).toContain("Nenhum ambiente informado");
  });
});
