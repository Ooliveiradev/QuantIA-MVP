import { describe, expect, it } from "vitest";
import type { Material } from "@/types/material";
import {
  MATERIAIS,
  MATERIAIS_FASE_2,
  REVESTIMENTOS_CADASTRADOS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";

const TODOS: Material[] = [
  ...Object.values(MATERIAIS),
  ...Object.values(MATERIAIS_FASE_2),
  REVESTIMENTO_NAO_ESPECIFICADO,
];

describe("biblioteca de materiais (issue #73)", () => {
  it("declara os sete campos da estrutura alvo em todo material", () => {
    TODOS.forEach((material) => {
      expect(Object.keys(material).sort()).toEqual([
        "categoria",
        "consumoPorUnidade",
        "dataAtualizacao",
        "fonte",
        "material",
        "perdaPadrao",
        "unidade",
      ]);
    });
  });

  it("declara fonte e data de atualização em todo material", () => {
    TODOS.forEach((material) => {
      expect(material.fonte.length).toBeGreaterThan(0);
      expect(material.dataAtualizacao).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it("cadastra os materiais de piso, rodapés e paredes da Fase 1 e 2", () => {
    expect(Object.values(MATERIAIS).map((m) => m.material)).toEqual([
      "Porcelanato 90x90",
      "Porcelanato 60x60",
      "Cerâmica 45x45",
      "Laminado",
      "Argamassa Colante ACIII",
      "Rejunte",
      "Rodapé Linear",
      "Emboço e Reboco Interno",
      "Pintura Acrílica Interna (2 demãos)",
      "Vergas e Contravergas em Concreto / Canaleta",
      "Soleira em Granito Polido L=15cm",
      "Peitoril em Granito Polido com Pingadeira L=15cm",
      "Revestimento Cerâmico de Parede (Áreas Molhadas)",
      "Argamassa Colante AC-II para Parede",
      "Rejunte Cimentício para Parede",
      "Impermeabilização com Argamassa Polimérica (Piso, Rodapés e Box)",
      "Chapisco Convencional para Alvenaria de Fachada",
      "Emboço para Fachada Externa com Hidrófugo",
      "Pintura Acrílica Externa para Fachada (2 demãos)",
      "Alvenaria de Vedação Bloco Cerâmico 9x19x19cm",
      "Bloco Cerâmico Furado 9x19x19cm",
      "Argamassa de Assentamento Traço 1:2:8 (Junta 12mm)",
      "Cimento CP-II para Assentamento de Blocos",
      "Areia Média para Assentamento de Blocos",
      "Concreto Usinado Bombeável Fck 25 MPa",
      "Vigas de Respaldo e Cintamento em Concreto Armado",
      "Pilares de Amarração em Concreto Armado",
      "Armadura de Aço CA-50 para Estruturas",
      "Armadura de Aço CA-60 para Estribos",
      "Fôrmas de Madeira Compensada Resinada para Estruturas",
      "Laje Pré-Moldada Treliçada Unidirecional H=12cm (EPS/Vigotas)",
      "Concreto Usinado Fck 25 MPa para Capa de Laje (esp. 5cm)",
      "Malha de Aço Soldada Q-61 para Distribuição em Laje",
    ]);
  });

  it("modela os materiais da Fase 2 sem atribuir consumo sem fonte", () => {
    expect(Object.values(MATERIAIS_FASE_2).map((m) => m.material)).toEqual([
      "Bloco Cerâmico",
      "Cimento CP-II",
      "Areia Média",
    ]);

    Object.values(MATERIAIS_FASE_2).forEach((material) => {
      expect(material.consumoPorUnidade).toBe(0);
      expect(material.fonte).toContain("a definir");
    });
  });

  it("usa nomes únicos, já que o nome é a chave da tabela quantitativa", () => {
    const nomes = TODOS.map((material) => material.material);

    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it("aplica perda apenas a revestimentos, rodapés, emboço, pintura e novos materiais primários", () => {
    TODOS.forEach((material) => {
      if (
        material.categoria === "revestimento" ||
        material.categoria === "rodape" ||
        material.categoria === "parede" ||
        material.categoria === "tinta" ||
        material.categoria === "alvenaria" ||
        material.categoria === "estrutura" ||
        material.categoria === "aglomerante" ||
        material.categoria === "agregado" ||
        material === MATERIAIS.ARGAMASSA_ASSENTAMENTO_ALVENARIA
      )
        return;
      // Argamassa e rejunte de piso são calculados sobre a área que já saiu com perda;
      // reaplicá-la aqui contaria a mesma perda duas vezes.
      expect(material.perdaPadrao).toBe(0);
    });
  });

  it("preserva os índices do MVP — a recalibração é uma mudança separada", () => {
    expect(MATERIAIS.ARGAMASSA_COLANTE_ACIII.consumoPorUnidade).toBe(5);
    expect(MATERIAIS.REJUNTE.consumoPorUnidade).toBe(0.5);

    REVESTIMENTOS_CADASTRADOS.forEach((material) => {
      expect(material.perdaPadrao).toBe(0.08);
      expect(material.consumoPorUnidade).toBe(1);
    });
    expect(REVESTIMENTO_NAO_ESPECIFICADO.perdaPadrao).toBe(0.08);
  });

  it("expõe no lookup de acabamento somente os revestimentos", () => {
    REVESTIMENTOS_CADASTRADOS.forEach((material) => {
      expect(material.categoria).toBe("revestimento");
      expect(material.unidade).toBe("m²");
    });
  });

  it("distingue premissas preliminares de referências do catálogo", () => {
    const premissasEstruturais = new Set([
      "CONCRETO_USINADO_FCK25", "VIGAS_CINTAMENTO_CONCRETO",
      "PILARES_AMARRACAO_CONCRETO", "ACO_CA50", "ACO_CA60",
      "FORMAS_COMPENSADO_RESINADO", "LAJE_TRELICADA_EPS",
      "CONCRETO_CAPA_LAJE_FCK25", "MALHA_ACO_SOLDA_Q61",
    ]);
    Object.entries(MATERIAIS).forEach(([codigo, material]) => {
      expect(material.fonte).toContain(premissasEstruturais.has(codigo) ? "QuantIA" : "SINAPI");
      expect(material.fonte).not.toContain("sem referência bibliográfica");
    });
    expect(REVESTIMENTO_NAO_ESPECIFICADO.fonte).toContain("SINAPI");
  });
});
