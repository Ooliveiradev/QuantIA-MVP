import { describe, expect, it } from "vitest";
import {
  calcularImpermeabilizacao,
  isBanheiroComBox,
} from "./impermeabilizacao";

describe("isBanheiroComBox", () => {
  it("identifica banheiros que possuem box de chuveiro", () => {
    expect(isBanheiroComBox("Banheiro Social")).toBe(true);
    expect(isBanheiroComBox("BWC Suíte")).toBe(true);
    expect(isBanheiroComBox("Banho Master")).toBe(true);
    expect(isBanheiroComBox("Sanitário PCD")).toBe(true);
    expect(isBanheiroComBox("WC")).toBe(true);
    expect(isBanheiroComBox("Suíte Casal")).toBe(true);
    expect(isBanheiroComBox("Lavabo com Ducha")).toBe(true);
    expect(isBanheiroComBox("Lavabo com Chuveiro")).toBe(true);
  });

  it("exclui lavabos convencionais e áreas sem chuveiro", () => {
    expect(isBanheiroComBox("Lavabo")).toBe(false);
    expect(isBanheiroComBox("Lavabo Social")).toBe(false);
    expect(isBanheiroComBox("Cozinha")).toBe(false);
    expect(isBanheiroComBox("Área de Serviço")).toBe(false);
    expect(isBanheiroComBox("Varanda")).toBe(false);
  });
});

describe("calcularImpermeabilizacao", () => {
  it("calcula impermeabilização completa para banheiro individual (piso + rodapé 20cm + box 2,10m)", () => {
    // Banheiro 4m²:
    // 1. Piso: 4,00 m²
    // 2. Perímetro bruto = 4 * sqrt(4) = 8,00m. Vão de porta = 0,70m.
    //    Perímetro líquido = 8,00 - 0,70 = 7,30m.
    //    Rodapé (h=0,20m): 7,30 * 0,20 = 1,46 m².
    // 3. Box de chuveiro: 2 paredes de canto * 0,90m * (2,10 - 0,20m) = 1,80 * 1,90 = 3,42 m².
    // Total projeto = 4,00 + 1,46 + 3,42 = 8,88 m².
    // Total compra (5% TCPO) = 8,88 * 1,05 = 9,32 m².
    const ambientes = [{ nome: "Banheiro Social", area_m2: 4, pagina_origem: 1 }];

    const item = calcularImpermeabilizacao(ambientes);

    expect(item.material).toBe(
      "Impermeabilização com Argamassa Polimérica (Piso, Rodapés e Box)",
    );
    expect(item.unidade).toBe("m²");
    expect(item.quantidadeProjeto).toBe(8.88);
    expect(item.quantidadeCompra).toBe(9.32);
    expect(item.quantidade).toBe(9.32);
    expect(item.memoria).toContain("4,00m² de piso");
    expect(item.memoria).toContain("1,46m² de rodapés");
    expect(item.memoria).toContain("3,42m² de paredes de box");
    expect(item.memoria).toContain("8,88m² de área total impermeabilizada");
    expect(item.memoria).toContain("98546 e 98547");
    expect(item.memoria).toContain("NBR 9575");
    expect(item.confianca).toBe("alta");
    expect(item.memoriaEstruturada?.grandezaBase).toBe(8.88);
    expect(item.memoriaEstruturada?.unidadeBase).toBe("m²");
  });

  it("calcula impermeabilização em cozinha e área de serviço (apenas piso e rodapé 20cm, sem box)", () => {
    // Cozinha 9m²: P = 12m - 0,80m = 11,20m. Rodapé: 11,20 * 0,20 = 2,24 m².
    // Área de Serviço 4m²: P = 8m - 0,80m = 7,20m. Rodapé: 7,20 * 0,20 = 1,44 m².
    // Total piso = 13,00 m².
    // Total rodapé = 2,24 + 1,44 = 3,68 m².
    // Total projeto = 13,00 + 3,68 = 16,68 m².
    // Total compra = 16,68 * 1,05 = 17,51 m².
    const ambientes = [
      { nome: "Cozinha", area_m2: 9 },
      { nome: "Área de Serviço", area_m2: 4 },
    ];

    const item = calcularImpermeabilizacao(ambientes);

    expect(item.quantidadeProjeto).toBe(16.68);
    expect(item.quantidadeCompra).toBe(17.51);
    expect(item.memoria).toContain("13,00m² de piso");
    expect(item.memoria).toContain("3,68m² de rodapés");
    expect(item.memoria).not.toContain("paredes de box");
  });

  it("filtra exclusivamente áreas molhadas em apartamento completo", () => {
    const ambientes = [
      { nome: "Sala de Estar", area_m2: 24 }, // seca -> ignora
      { nome: "Quarto Casal", area_m2: 16 }, // seca -> ignora
      { nome: "Banheiro Social", area_m2: 4 }, // molhada com box
      { nome: "Cozinha", area_m2: 9 }, // molhada sem box
    ];

    const item = calcularImpermeabilizacao(ambientes);

    // Banheiro (8.88m²) + Cozinha: piso 9m² + rodapé (11.20m * 0.20 = 2.24m²) = 11.24m²
    // Total projeto: 8.88 + 11.24 = 20.12 m²
    expect(item.quantidadeProjeto).toBe(20.12);
    expect(item.memoria).toContain("Banheiro Social");
    expect(item.memoria).toContain("Cozinha");
    expect(item.memoria).not.toContain("Sala de Estar");
    expect(item.memoria).not.toContain("Quarto Casal");
  });

  it("retorna item limpo com quantidade zero quando projeto não possui áreas molhadas", () => {
    const ambientesSecos = [
      { nome: "Sala de Estar", area_m2: 25 },
      { nome: "Dormitório 1", area_m2: 12 },
      { nome: "Dormitório 2", area_m2: 10 },
    ];

    const itemSeco = calcularImpermeabilizacao(ambientesSecos);
    expect(itemSeco.quantidade).toBe(0);
    expect(itemSeco.quantidadeProjeto).toBe(0);
    expect(itemSeco.quantidadeCompra).toBe(0);
    expect(itemSeco.memoria).toContain("0m²");

    const itemVazio = calcularImpermeabilizacao([]);
    expect(itemVazio.quantidade).toBe(0);
  });

  it("diferencia modo SINAPI oficial (perda zero) de modo Compra Canteiro (perda 5% TCPO)", () => {
    const ambientes = [{ nome: "Banheiro", area_m2: 4 }]; // 8.88 m²

    const itemOficial = calcularImpermeabilizacao(
      ambientes,
      undefined,
      undefined,
      "sinapi_oficial",
    );
    expect(itemOficial.quantidade).toBe(8.88);
    expect(itemOficial.quantidadeProjeto).toBe(8.88);
    expect(itemOficial.quantidadeCompra).toBe(9.32);
    expect(itemOficial.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
    expect(itemOficial.memoria).toContain("Takeoff Líquido Oficial SINAPI: 8,88m²");

    const itemCanteiro = calcularImpermeabilizacao(
      ambientes,
      undefined,
      undefined,
      "compra_canteiro",
    );
    expect(itemCanteiro.quantidade).toBe(9.32);
    expect(itemCanteiro.quantidadeProjeto).toBe(8.88);
    expect(itemCanteiro.quantidadeCompra).toBe(9.32);
    expect(itemCanteiro.memoriaEstruturada?.perdaAplicadaPercentual).toBe(5);
    expect(itemCanteiro.memoria).toContain("+ 5% de perda");
  });

  it("permite customização de margemPerdaGlobal", () => {
    const ambientes = [{ nome: "Banheiro", area_m2: 4 }]; // 8.88 m²
    // Com 10%: 8.88 * 1.10 = 9.77 m²
    const itemCustom = calcularImpermeabilizacao(
      ambientes,
      0.1,
      undefined,
      "compra_canteiro",
    );

    expect(itemCustom.quantidade).toBe(9.77);
    expect(itemCustom.quantidadeCompra).toBe(9.77);
    expect(itemCustom.memoria).toContain("+ 10% de perda (premissa de obra configurada)");
  });
});
