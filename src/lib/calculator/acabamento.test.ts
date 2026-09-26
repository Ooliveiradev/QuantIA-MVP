import { describe, expect, it } from "vitest";
import {
  resolverMaterialDoAcabamento,
  isAreaMolhada,
  isAmbienteExterno,
  isAreaMolhadaInterna,
} from "@/lib/calculator/acabamento";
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

describe("isAreaMolhada", () => {
  it("classifica banheiros, cozinhas, lavabos e áreas de serviço como áreas molhadas/molháveis", () => {
    expect(isAreaMolhada("Banheiro Social")).toBe(true);
    expect(isAreaMolhada("BWC Suite")).toBe(true);
    expect(isAreaMolhada("Lavabo")).toBe(true);
    expect(isAreaMolhada("Cozinha Americana")).toBe(true);
    expect(isAreaMolhada("Área de Serviço")).toBe(true);
    expect(isAreaMolhada("Lavanderia")).toBe(true);
    expect(isAreaMolhada("Ducha")).toBe(true);
    expect(isAreaMolhada("Chuveiro")).toBe(true);
    expect(isAreaMolhada("Varanda Gourmet")).toBe(true);
    expect(isAreaMolhada("Sacada")).toBe(true);
  });

  it("classifica quartos, salas, closets e circulações como áreas secas", () => {
    expect(isAreaMolhada("Quarto 1")).toBe(false);
    expect(isAreaMolhada("Dormitório Casal")).toBe(false);
    expect(isAreaMolhada("Sala de Estar")).toBe(false);
    expect(isAreaMolhada("Circulação")).toBe(false);
    expect(isAreaMolhada("Corredor")).toBe(false);
    expect(isAreaMolhada("Closet")).toBe(false);
    expect(isAreaMolhada("Escritório")).toBe(false);
  });
});

describe("isAmbienteExterno", () => {
  it("identifica ambientes externos e sacadas", () => {
    expect(isAmbienteExterno("Varanda Gourmet")).toBe(true);
    expect(isAmbienteExterno("Sacada")).toBe(true);
    expect(isAmbienteExterno("Terraço")).toBe(true);
    expect(isAmbienteExterno("Garagem")).toBe(true);
    expect(isAmbienteExterno("Jardim")).toBe(true);
    expect(isAmbienteExterno("Quintal")).toBe(true);
    expect(isAmbienteExterno("Deck Piscina")).toBe(true);
  });

  it("não classifica ambientes internos como externos", () => {
    expect(isAmbienteExterno("Banheiro Social")).toBe(false);
    expect(isAmbienteExterno("Cozinha")).toBe(false);
    expect(isAmbienteExterno("Sala")).toBe(false);
    expect(isAmbienteExterno("Quarto")).toBe(false);
  });
});

describe("isAreaMolhadaInterna", () => {
  it("identifica banheiros, cozinhas, lavabos, copas e áreas de serviço como áreas molhadas internas", () => {
    expect(isAreaMolhadaInterna("Banheiro Social")).toBe(true);
    expect(isAreaMolhadaInterna("BWC Suíte")).toBe(true);
    expect(isAreaMolhadaInterna("Banho Master")).toBe(true);
    expect(isAreaMolhadaInterna("Lavabo")).toBe(true);
    expect(isAreaMolhadaInterna("Cozinha Americana")).toBe(true);
    expect(isAreaMolhadaInterna("Área de Serviço")).toBe(true);
    expect(isAreaMolhadaInterna("Lavanderia")).toBe(true);
    expect(isAreaMolhadaInterna("Copa")).toBe(true);
    expect(isAreaMolhadaInterna("Sanitário PCD")).toBe(true);
    expect(isAreaMolhadaInterna("Ducha")).toBe(true);
    expect(isAreaMolhadaInterna("Chuveiro")).toBe(true);
  });

  it("exclui varandas, sacadas e áreas externas de revestimento cerâmico até o teto por padrão", () => {
    expect(isAreaMolhadaInterna("Varanda Gourmet")).toBe(false);
    expect(isAreaMolhadaInterna("Sacada")).toBe(false);
    expect(isAreaMolhadaInterna("Terraço")).toBe(false);
  });

  it("exclui cômodos secos", () => {
    expect(isAreaMolhadaInterna("Quarto 1")).toBe(false);
    expect(isAreaMolhadaInterna("Sala de Estar")).toBe(false);
    expect(isAreaMolhadaInterna("Circulação")).toBe(false);
    expect(isAreaMolhadaInterna("Closet")).toBe(false);
  });
});
