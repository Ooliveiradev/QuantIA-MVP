import { describe, expect, it } from "vitest";
import { resolverMaterialDoAcabamento } from "@/lib/calculator/acabamento";
import {
  MATERIAIS,
  PERDA_PADRAO_REVESTIMENTO,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";

describe("resolverMaterialDoAcabamento", () => {
  it("resolve o acabamento cadastrado escrito exatamente como no catálogo", () => {
    expect(resolverMaterialDoAcabamento("Porcelanato 90x90")).toBe(
      MATERIAIS.PORCELANATO_90X90,
    );
    expect(resolverMaterialDoAcabamento("Laminado")).toBe(MATERIAIS.LAMINADO);
  });

  it("ignora caixa, acento e espaço em volta do x", () => {
    const variacoes = [
      "PORCELANATO 90X90",
      "porcelanato 90 x 90",
      "  Porcelanato   90x90  ",
    ];

    variacoes.forEach((texto) => {
      expect(resolverMaterialDoAcabamento(texto)).toBe(
        MATERIAIS.PORCELANATO_90X90,
      );
    });

    expect(resolverMaterialDoAcabamento("ceramica 45x45")).toBe(
      MATERIAIS.CERAMICA_45X45,
    );
  });

  it("reconhece o material dentro de uma descrição mais longa da planta", () => {
    expect(
      resolverMaterialDoAcabamento("Piso em porcelanato 60x60 acetinado"),
    ).toBe(MATERIAIS.PORCELANATO_60X60);
  });

  it("não adivinha o formato quando a planta cita só a família do material", () => {
    const material = resolverMaterialDoAcabamento("Porcelanato");

    // "Porcelanato" sozinho não diz se é 90x90 ou 60x60, que têm perdas de
    // recorte diferentes. Escolher um seria inventar o dado.
    expect(material).not.toBe(MATERIAIS.PORCELANATO_90X90);
    expect(material).not.toBe(MATERIAIS.PORCELANATO_60X60);
    expect(material.material).toBe("Porcelanato");
  });

  it("preserva o texto da planta quando o material não está na biblioteca", () => {
    const material = resolverMaterialDoAcabamento("Vinílico réguas");

    expect(material.material).toBe("Vinílico réguas");
    expect(material.categoria).toBe("revestimento");
    expect(material.unidade).toBe("m²");
    expect(material.perdaPadrao).toBe(PERDA_PADRAO_REVESTIMENTO);
    expect(material.fonte).toContain("Não cadastrado");
  });

  it("cai no genérico quando a planta não informa acabamento", () => {
    expect(resolverMaterialDoAcabamento(null)).toBe(
      REVESTIMENTO_NAO_ESPECIFICADO,
    );
    expect(resolverMaterialDoAcabamento("")).toBe(
      REVESTIMENTO_NAO_ESPECIFICADO,
    );
    expect(resolverMaterialDoAcabamento("   ")).toBe(
      REVESTIMENTO_NAO_ESPECIFICADO,
    );
  });
});
