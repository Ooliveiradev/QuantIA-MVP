import { describe, expect, it } from "vitest";
import type { Esquadria } from "@/types/extraction";
import {
  calcularAreaBrutaParedes,
  calcularAreaLiquidaParedes,
  calcularAreaVaosEsquadrias,
  calcularEmbocoReboco,
  calcularPinturaInterna,
  calcularRevestimentoCeramicoParede,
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
    expect(calcularAreaBrutaParedes([{ nome: "Sala", area_m2: 25 }], 0)).toBe(
      0,
    );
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
  it("subtrai a área de vãos da área bruta de paredes com critério integral ou normativo", () => {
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

    // Critério integral: desconta 100% dos vãos
    const resIntegral = calcularAreaLiquidaParedes(
      ambientes,
      2.7,
      esquadrias,
      "integral",
    );
    expect(resIntegral.areaBrutaM2).toBe(43.2);
    expect(resIntegral.areaVaosM2).toBe(3.12);
    expect(resIntegral.areaLiquidaM2).toBe(40.08); // 43.20 - 3.12 = 40.08

    // Critério normativo SINAPI / TCPO: vãos <= 2.00m² não geram desconto
    const resNormativo = calcularAreaLiquidaParedes(
      ambientes,
      2.7,
      esquadrias,
      "sinapi_normativo",
    );
    expect(resNormativo.areaBrutaM2).toBe(43.2);
    expect(resNormativo.areaDescontoNormativoM2).toBe(0);
    expect(resNormativo.areaLiquidaM2).toBe(43.2);
  });

  it("aplica desconto apenas da área excedente a 2,00m² por vão segundo SINAPI/TCPO", () => {
    const ambientes = [{ nome: "Sala", area_m2: 25 }]; // P = 20m * 3.0m = 60.00m²
    const esquadrias: Esquadria[] = [
      {
        codigo: "P_GRANDE",
        tipo: "porta",
        largura_m: 2.0,
        altura_m: 2.5,
        quantidade: 1,
      }, // 5.00m² -> excede 3.00m²
      {
        codigo: "J_PEQUENA",
        tipo: "janela",
        largura_m: 1.0,
        altura_m: 1.2,
        quantidade: 1,
      }, // 1.20m² <= 2.00m² -> 0 desconto
    ];

    const res = calcularAreaLiquidaParedes(
      ambientes,
      3.0,
      esquadrias,
      "sinapi_normativo",
    );
    expect(res.areaBrutaM2).toBe(60);
    expect(res.areaVaosBrutaM2).toBe(6.2); // 5.00 + 1.20 = 6.20m²
    expect(res.areaDescontoNormativoM2).toBe(3.0); // apenas excedente da porta
    expect(res.areaLiquidaM2).toBe(57); // 60.00 - 3.00 = 57.00m²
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

    // Com dedução integral
    const itemIntegral = calcularEmbocoReboco(
      ambientes,
      2.5,
      esquadrias,
      undefined,
      undefined,
      "compra_canteiro",
      "integral",
    );
    expect(itemIntegral.material).toBe("Emboço e Reboco Interno");
    expect(itemIntegral.unidade).toBe("m²");
    expect(itemIntegral.quantidade).toBe(41.04);
    expect(itemIntegral.confianca).toBe("media");
    expect(itemIntegral.memoriaEstruturada?.grandezaBase).toBe(38);

    // Com dedução normativa SINAPI (vão <= 2.00m² não gera dedução)
    const itemNormativo = calcularEmbocoReboco(ambientes, 2.5, esquadrias);
    expect(itemNormativo.quantidade).toBe(43.2); // 40.00 * 1.08 = 43.20m²
    expect(itemNormativo.quantidadeProjeto).toBe(40);
  });

  it("aplica margemPerdaGlobal customizada quando informada", () => {
    const ambientes = [{ nome: "Quarto", area_m2: 16 }];
    // Líquido com dedução paramétrica integral: 43.20 - 3.12 = 40.08m²
    // Com perda 10%: 40.08 * 1.10 = 44.09m²
    const item = calcularEmbocoReboco(
      ambientes,
      2.7,
      undefined,
      0.1,
      undefined,
      "compra_canteiro",
      "integral",
    );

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

    // Com dedução integral: Líquido: 54 - 4 = 50m² -> Perda 5%: 50 * 1.05 = 52.50m²
    const itemIntegral = calcularPinturaInterna(
      ambientes,
      2.7,
      esquadrias,
      undefined,
      undefined,
      "compra_canteiro",
      "integral",
    );
    expect(itemIntegral.material).toBe("Pintura Acrílica Interna (2 demãos)");
    expect(itemIntegral.unidade).toBe("m²");
    expect(itemIntegral.quantidade).toBe(52.5);
    expect(itemIntegral.confianca).toBe("media");
    expect(itemIntegral.memoria).toContain("50,00m²");

    // Com dedução SINAPI normativo: 2 portas de 2.00m² <= 2.00m² -> 54 * 1.05 = 56.70m²
    const itemNormativo = calcularPinturaInterna(ambientes, 2.7, esquadrias);
    expect(itemNormativo.quantidade).toBe(56.7);
    expect(itemNormativo.quantidadeProjeto).toBe(54);
  });

  it("retorna item zerado para lista vazia", () => {
    const item = calcularPinturaInterna([]);
    expect(item.quantidade).toBe(0);
    expect(item.memoria).toContain("Nenhum ambiente informado");
  });
});

describe("calcularRevestimentoCeramicoParede", () => {
  it("calcula revestimento cerâmico, argamassa AC-II e rejunte para área líquida especificada", () => {
    const ambientes = [
      { nome: "Banheiro Social", area_m2: 4, pagina_origem: 1 }, // P = 8m * 2.7 = 21.6m²
      { nome: "Cozinha Americana", area_m2: 9, pagina_origem: 2 }, // P = 12m * 2.7 = 32.4m²
    ]; // Perímetro total = 20m. Área bruta paredes = 54.00 m²

    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 0.8,
        altura_m: 2.1,
        quantidade: 1,
        ambiente: "Banheiro Social",
      }, // 1.68m² <= 2.00m²
      {
        codigo: "P2",
        tipo: "porta",
        largura_m: 0.9,
        altura_m: 2.1,
        quantidade: 1,
        ambiente: "Cozinha Americana",
      }, // 1.89m² <= 2.00m²
      {
        codigo: "J1",
        tipo: "janela",
        largura_m: 1.2,
        altura_m: 1.2,
        quantidade: 1,
        ambiente: "Cozinha Americana",
      }, // 1.44m² <= 2.00m²
    ];

    const itens = calcularRevestimentoCeramicoParede(
      ambientes,
      2.7,
      esquadrias,
      undefined,
      undefined,
      "compra_canteiro",
      "sinapi_normativo",
      54,
    );

    expect(itens).toHaveLength(3);

    // 1. Revestimento Cerâmico de Parede (54m² líquido, perda de 5% = 56.70m²)
    const revestimento = itens.find((i) =>
      i.material.includes("Revestimento Cerâmico de Parede"),
    );
    expect(revestimento).toBeDefined();
    expect(revestimento?.unidade).toBe("m²");
    expect(revestimento?.quantidadeProjeto).toBe(54);
    expect(revestimento?.quantidadeCompra).toBe(56.7);
    expect(revestimento?.quantidade).toBe(56.7);
    expect(revestimento?.memoria).toContain("54,00m²");
    expect(revestimento?.memoria).toContain("87265");
    expect(revestimento?.confianca).toBe("media");
    expect(revestimento?.memoriaEstruturada?.composicao?.fonte).toContain(
      "87265",
    );

    // 2. Argamassa Colante AC-II (6 kg/m² segundo SINAPI 87281)
    const argamassa = itens.find((i) =>
      i.material.includes("Argamassa Colante AC-II"),
    );
    expect(argamassa).toBeDefined();
    expect(argamassa?.unidade).toBe("kg");
    expect(argamassa?.quantidadeProjeto).toBe(324); // 54 * 6
    expect(argamassa?.quantidadeCompra).toBe(340.2); // 56.70 * 6
    expect(argamassa?.quantidade).toBe(340.2);
    expect(argamassa?.memoria).toContain("6,00kg/m²");
    expect(argamassa?.memoria).toContain("87281");
    expect(argamassa?.memoriaEstruturada?.grandezaBase).toBe(324);
    expect(argamassa?.memoriaEstruturada?.unidadeBase).toBe("kg");

    // 3. Rejunte Cimentício para Parede (0.4 kg/m²)
    const rejunte = itens.find((i) =>
      i.material.includes("Rejunte Cimentício para Parede"),
    );
    expect(rejunte).toBeDefined();
    expect(rejunte?.unidade).toBe("kg");
    expect(rejunte?.quantidadeProjeto).toBe(21.6); // 54 * 0.4
    expect(rejunte?.quantidadeCompra).toBe(22.68); // 56.70 * 0.4
    expect(rejunte?.quantidade).toBe(22.68);
    expect(rejunte?.memoria).toContain("0,40kg/m²");
    expect(rejunte?.memoriaEstruturada?.grandezaBase).toBe(21.6);
    expect(rejunte?.memoriaEstruturada?.unidadeBase).toBe("kg");
  });

  it("exige a medição explícita da área já líquida de vãos", () => {
    const ambientes = [{ nome: "Banheiro", area_m2: 4 }]; // P = 8m * 2.5m = 20m²
    const esquadrias: Esquadria[] = [
      {
        codigo: "P1",
        tipo: "porta",
        largura_m: 0.8,
        altura_m: 2.1,
        quantidade: 1,
      }, // 1.68m² <= 2.00m²
      {
        codigo: "J1",
        tipo: "janela",
        largura_m: 0.6,
        altura_m: 0.6,
        quantidade: 1,
      }, // 0.36m² <= 2.00m²
    ];

    const itens = calcularRevestimentoCeramicoParede(
      ambientes,
      2.5,
      esquadrias,
      undefined,
      undefined,
      "compra_canteiro",
      "sinapi_normativo",
      20,
    );

    const revestimento = itens[0];
    expect(revestimento.quantidadeProjeto).toBe(20);
    expect(revestimento.memoria).toContain("vãos já descontados");
  });

  it("preserva a área líquida informada sem deduzir novamente os vãos", () => {
    const ambientes = [{ nome: "Cozinha", area_m2: 16 }]; // P = 16m * 3.0m = 48.00m²
    const esquadrias: Esquadria[] = [
      {
        codigo: "P_BALCAO",
        tipo: "porta",
        largura_m: 2.0,
        altura_m: 2.5,
        quantidade: 1,
      }, // O vão já foi considerado na medição informada.
    ];

    const itens = calcularRevestimentoCeramicoParede(
      ambientes,
      3.0,
      esquadrias,
      undefined,
      undefined,
      "compra_canteiro",
      "sinapi_normativo",
      45,
    );

    const revestimento = itens[0];
    // Usa os 45m² informados, independentemente da geometria estimada.
    expect(revestimento.quantidadeProjeto).toBe(45);
    expect(revestimento.quantidadeCompra).toBe(47.25); // 45 * 1.05
    expect(revestimento.memoria).toContain("45,00m²");

    const argamassa = itens[1];
    expect(argamassa.quantidadeProjeto).toBe(270); // 45 * 6
    expect(argamassa.quantidadeCompra).toBe(283.5); // 47.25 * 6

    const rejunte = itens[2];
    expect(rejunte.quantidadeProjeto).toBe(18); // 45 * 0.4
    expect(rejunte.quantidadeCompra).toBe(18.9); // 47.25 * 0.4
  });

  it("retorna lista vazia para ambientes sem áreas molhadas internas", () => {
    const ambientesSecos = [
      { nome: "Sala de Estar", area_m2: 25 },
      { nome: "Quarto 1", area_m2: 12 },
      { nome: "Varanda Gourmet", area_m2: 10 }, // externa
    ];

    expect(calcularRevestimentoCeramicoParede(ambientesSecos)).toEqual([]);
    expect(calcularRevestimentoCeramicoParede([])).toEqual([]);
  });

  it("omite revestimento sem área de aplicação especificada", () => {
    const ambientesZero = [{ nome: "Banheiro", area_m2: 0 }];
    const itens = calcularRevestimentoCeramicoParede(ambientesZero);

    expect(itens).toEqual([]);
  });

  it("diferencia modo SINAPI Oficial (takeoff líquido sem perda) de Modo Compra Canteiro (com perdas TCPO)", () => {
    const ambientes = [{ nome: "Área de Serviço", area_m2: 4 }]; // P = 8m * 2.5m = 20m²

    // Modo SINAPI Oficial
    const itensOficial = calcularRevestimentoCeramicoParede(
      ambientes,
      2.5,
      [],
      undefined,
      undefined,
      "sinapi_oficial",
      "sinapi_normativo",
      20,
    );
    const revOficial = itensOficial[0];
    expect(revOficial.quantidade).toBe(20);
    expect(revOficial.quantidadeProjeto).toBe(20);
    expect(revOficial.quantidadeCompra).toBe(21);
    expect(revOficial.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(revOficial.memoria).toContain(
      "Takeoff Líquido Oficial SINAPI: 20,00m²",
    );

    const argOficial = itensOficial[1];
    expect(argOficial.quantidade).toBe(120); // 20 * 6
    expect(argOficial.quantidadeProjeto).toBe(120);
    expect(argOficial.quantidadeCompra).toBe(126);

    const rejOficial = itensOficial[2];
    expect(rejOficial.quantidade).toBe(8); // 20 * 0.4
    expect(rejOficial.quantidadeProjeto).toBe(8);
    expect(rejOficial.quantidadeCompra).toBe(8.4);

    // Modo Compra Canteiro
    const itensCanteiro = calcularRevestimentoCeramicoParede(
      ambientes,
      2.5,
      [],
      undefined,
      undefined,
      "compra_canteiro",
      "sinapi_normativo",
      20,
    );
    const revCanteiro = itensCanteiro[0];
    expect(revCanteiro.quantidade).toBe(21); // 20 * 1.05
    expect(revCanteiro.quantidadeProjeto).toBe(20);
    expect(revCanteiro.quantidadeCompra).toBe(21);
    expect(revCanteiro.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);

    const argCanteiro = itensCanteiro[1];
    expect(argCanteiro.quantidade).toBe(126); // 21 * 6
    expect(argCanteiro.quantidadeProjeto).toBe(120);
    expect(argCanteiro.quantidadeCompra).toBe(126);

    const rejCanteiro = itensCanteiro[2];
    expect(rejCanteiro.quantidade).toBe(8.4); // 21 * 0.4
    expect(rejCanteiro.quantidadeProjeto).toBe(8);
    expect(rejCanteiro.quantidadeCompra).toBe(8.4);
  });

  it("permite customização da perda com margemPerdaGlobal", () => {
    const ambientes = [{ nome: "Banheiro", area_m2: 4 }]; // 20m²
    const itens = calcularRevestimentoCeramicoParede(
      ambientes,
      2.5,
      [],
      0.1, // 10% de perda configurada
      undefined,
      "compra_canteiro",
      "sinapi_normativo",
      20,
    );

    const rev = itens[0];
    expect(rev.quantidade).toBe(22); // 20 * 1.10
    expect(rev.quantidadeCompra).toBe(22);
    expect(rev.memoria).toContain(
      "+ 10% de perda (premissa de obra configurada)",
    );

    const arg = itens[1];
    expect(arg.quantidade).toBe(132); // 22 * 6
  });
});
