import { describe, expect, it } from "vitest";
import type { Ambiente } from "@/types/extraction";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import {
  MATERIAIS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";

function ambiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado };
}

/** Cenário do gabarito de exemplo (`dataset/projetos/_exemplo/gabarito.json`). */
const PROJETO_EXEMPLO: Ambiente[] = [
  ambiente("Sala de Estar", 24.5, "Porcelanato 90x90"),
  ambiente("Cozinha", 11.2, "Porcelanato 60x60"),
  ambiente("Quarto 1", 12.8, "Laminado"),
  ambiente("Quarto 2", 10.4, "Laminado"),
  ambiente("Banheiro Social", 4.3, "Cerâmica 45x45"),
  ambiente("Circulação", 5.1, "Porcelanato 60x60"),
];

const SALA_E_QUARTO: Ambiente[] = [
  ambiente("Sala", 24),
  ambiente("Quarto", 12),
];

function itemDe(
  resultado: ReturnType<typeof calcularQuantitativos>,
  material: string,
) {
  return resultado.itens.find((item) => item.material === material);
}

describe("calcularQuantitativos", () => {
  it("aplica 8% de perda sobre a soma das áreas", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO);

    expect(resultado.areaTotalM2).toBe(36);
    expect(resultado.areaComPerdaM2).toBeCloseTo(38.88, 6);
  });

  it("calcula o consumo de argamassa colante a 5 kg/m² sobre a área com perda", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO);
    const argamassa = itemDe(
      resultado,
      MATERIAIS.ARGAMASSA_COLANTE_ACIII.material,
    );

    expect(argamassa?.quantidade).toBeCloseTo(38.88 * 5, 6);
    expect(argamassa?.unidade).toBe("kg");
  });

  it("calcula o consumo de rejunte a 0,5 kg/m² sobre a área com perda", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO);
    const rejunte = itemDe(resultado, MATERIAIS.REJUNTE.material);

    expect(rejunte?.quantidade).toBeCloseTo(38.88 * 0.5, 6);
    expect(rejunte?.unidade).toBe("kg");
  });

  it("lida com múltiplos ambientes (mais de dois)", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Quarto 1", 12),
      ambiente("Quarto 2", 10),
      ambiente("Banheiro", 4),
    ]);

    expect(resultado.areaTotalM2).toBe(50);
    expect(resultado.areaComPerdaM2).toBeCloseTo(54, 6);
  });

  it("lida com valores decimais de área", () => {
    const resultado = calcularQuantitativos([ambiente("Varanda", 7.35)]);

    expect(resultado.areaComPerdaM2).toBeCloseTo(7.35 * 1.08, 6);
  });

  it("lida com ambiente sem área (área zero)", () => {
    const resultado = calcularQuantitativos([ambiente("Área externa", 0)]);

    expect(resultado.areaTotalM2).toBe(0);
    expect(resultado.areaComPerdaM2).toBe(0);
    resultado.itens.forEach((item) => expect(item.quantidade).toBe(0));
  });

  it("lida com lista vazia de ambientes", () => {
    const resultado = calcularQuantitativos([]);

    expect(resultado.areaTotalM2).toBe(0);
    expect(resultado.areaComPerdaM2).toBe(0);
    expect(
      itemDe(resultado, REVESTIMENTO_NAO_ESPECIFICADO.material)?.memoria,
    ).toBe("Nenhum ambiente informado. Área total = 0m² de Piso.");
  });

  it("ignora ambientes com área ausente (null) na soma e na memória do piso", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24),
      ambiente("Banheiro", null),
    ]);

    expect(resultado.areaTotalM2).toBe(24);
    expect(resultado.areaComPerdaM2).toBeCloseTo(24 * 1.08, 6);
    expect(
      itemDe(resultado, REVESTIMENTO_NAO_ESPECIFICADO.material)?.memoria,
    ).toContain("Soma das áreas de Piso (Sala 24,00m²) = 24,00m².");
  });

  it("zera o piso quando nenhum ambiente tem área informada", () => {
    const resultado = calcularQuantitativos([
      ambiente("Banheiro", null),
      ambiente("Varanda", null),
    ]);

    expect(resultado.areaTotalM2).toBe(0);
    const piso = itemDe(resultado, REVESTIMENTO_NAO_ESPECIFICADO.material);
    expect(piso?.quantidade).toBe(0);
    expect(piso?.memoria).toBe(
      "Nenhum ambiente com área informada. Área total = 0m² de Piso.",
    );
  });
});

describe("agrupamento por tipo de acabamento (issue #72)", () => {
  it("gera uma linha por acabamento em vez de um total único de Piso", () => {
    const resultado = calcularQuantitativos(PROJETO_EXEMPLO, {
      scopeItemIds: ["piso"],
    });
    const revestimentos = resultado.itens
      .filter((item) => item.unidade === "m²")
      .map((item) => item.material);

    expect(revestimentos).toEqual([
      "Porcelanato 90x90",
      "Porcelanato 60x60",
      "Laminado",
      "Cerâmica 45x45",
    ]);
    expect(revestimentos).not.toContain(REVESTIMENTO_NAO_ESPECIFICADO.material);
  });

  it("soma no mesmo grupo os ambientes que compartilham o acabamento", () => {
    const resultado = calcularQuantitativos(PROJETO_EXEMPLO, {
      scopeItemIds: ["piso"],
    });

    // Cozinha 11,2 + Circulação 5,1 = 16,3 m²; Quarto 1 12,8 + Quarto 2 10,4 = 23,2 m².
    expect(itemDe(resultado, "Porcelanato 60x60")?.quantidade).toBeCloseTo(
      16.3 * 1.08,
      6,
    );
    expect(itemDe(resultado, "Laminado")?.quantidade).toBeCloseTo(
      23.2 * 1.08,
      6,
    );
  });

  it("preserva a área total do projeto ao distribuí-la entre os grupos", () => {
    const resultado = calcularQuantitativos(PROJETO_EXEMPLO, {
      scopeItemIds: ["piso"],
    });
    const somaDosGrupos = resultado.itens
      .filter((item) => item.unidade === "m²")
      .reduce((total, item) => total + item.quantidade, 0);

    expect(resultado.areaTotalM2).toBeCloseTo(68.3, 6);
    expect(somaDosGrupos).toBeCloseTo(resultado.areaComPerdaM2, 6);
  });

  it("mantém o rótulo genérico quando a planta não informa acabamento", () => {
    const resultado = calcularQuantitativos([
      ambiente("Sala", 24, "Porcelanato 90x90"),
      ambiente("Depósito", 6, null),
    ]);

    expect(itemDe(resultado, "Porcelanato 90x90")?.quantidade).toBeCloseTo(
      24 * 1.08,
      6,
    );
    expect(
      itemDe(resultado, REVESTIMENTO_NAO_ESPECIFICADO.material)?.quantidade,
    ).toBeCloseTo(6 * 1.08, 6);
  });

  it("calcula argamassa e rejunte sobre a área com perda de todos os grupos", () => {
    const resultado = calcularQuantitativos(PROJETO_EXEMPLO);
    const argamassa = itemDe(
      resultado,
      MATERIAIS.ARGAMASSA_COLANTE_ACIII.material,
    );

    expect(argamassa?.quantidade).toBeCloseTo(resultado.areaComPerdaM2 * 5, 6);
  });

  it("não repete o nome de um material entre as linhas da tabela", () => {
    const materiais = calcularQuantitativos(PROJETO_EXEMPLO).itens.map(
      (item) => item.material,
    );

    expect(new Set(materiais).size).toBe(materiais.length);
  });
});

describe("memória de cálculo", () => {
  it("descreve a soma, a perda e o material do revestimento", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO);
    const piso = itemDe(resultado, REVESTIMENTO_NAO_ESPECIFICADO.material);

    expect(piso?.memoria).toContain(
      "Soma das áreas de Piso (Sala 24,00m² + Quarto 12,00m²) = 36,00m². " +
        "+ 8% de perda = 38,88m² de Piso.",
    );
  });

  it("descreve o consumo de argamassa e de rejunte", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO);

    expect(
      itemDe(resultado, MATERIAIS.ARGAMASSA_COLANTE_ACIII.material)?.memoria,
    ).toContain(
      "Área com perda (38,88m²) × 5,00kg/m² = 194,40kg de Argamassa Colante ACIII.",
    );
    expect(itemDe(resultado, MATERIAIS.REJUNTE.material)?.memoria).toContain(
      "Área com perda (38,88m²) × 0,50kg/m² = 19,44kg de Rejunte.",
    );
  });

  it("expõe fonte e data de cada índice usado (issue #73)", () => {
    const resultado = calcularQuantitativos(PROJETO_EXEMPLO);

    resultado.itens.forEach((item) => {
      expect(item.memoria).toContain("Fonte do índice:");
      expect(item.memoria).toMatch(/atualizado em \d{4}-\d{2}-\d{2}/);
    });
  });

  it("cita a fonte real do índice, não um texto fixo", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO);

    expect(itemDe(resultado, MATERIAIS.REJUNTE.material)?.memoria).toContain(
      MATERIAIS.REJUNTE.fonte,
    );
  });
});

describe("filtro de escopo (issue #131)", () => {
  it("calcula apenas piso quando selecionado exclusivamente", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO, {
      scopeItemIds: ["piso"],
    });

    expect(resultado.itens.length).toBe(1);
    expect(resultado.itens[0].material).toBe(REVESTIMENTO_NAO_ESPECIFICADO.material);
  });

  it("calcula apenas insumos (argamassa e rejunte) sem piso", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO, {
      scopeItemIds: ["argamassa", "rejunte"],
    });

    expect(resultado.itens.length).toBe(2);
    expect(resultado.itens.some((i) => i.material === MATERIAIS.ARGAMASSA_COLANTE_ACIII.material)).toBe(true);
    expect(resultado.itens.some((i) => i.material === MATERIAIS.REJUNTE.material)).toBe(true);
  });

  it("retorna lista vazia se nenhum item suportado estiver no escopo", () => {
    const resultado = calcularQuantitativos(SALA_E_QUARTO, {
      scopeItemIds: [],
    });

    expect(resultado.itens.length).toBe(0);
  });
});

describe("propagação de confiança ponta a ponta (issue #83)", () => {
  it("propaga confiança alta quando todos os ambientes têm confiança alta", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Sala",
        area_m2: 20,
        tipo_acabamento_informado: "Porcelanato",
        pagina_origem: 1,
        confianca: "alta",
      },
      {
        nome: "Quarto",
        area_m2: 15,
        tipo_acabamento_informado: "Porcelanato",
        pagina_origem: 1,
        confianca: "alta",
      },
    ];

    const resultado = calcularQuantitativos(ambientes);
    const itemPiso = resultado.itens.find((i) => i.material.includes("Porcelanato"));
    const itemArgamassa = resultado.itens.find((i) => i.material.includes("Argamassa"));

    expect(itemPiso?.confianca).toBe("alta");
    expect(itemArgamassa?.confianca).toBe("alta");
  });

  it("propaga confiança conservadora (baixa ou media) se algum ambiente tiver incerteza", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Sala",
        area_m2: 20,
        tipo_acabamento_informado: "Porcelanato",
        pagina_origem: 1,
        confianca: "alta",
      },
      {
        nome: "Quarto com dúvida",
        area_m2: 15,
        tipo_acabamento_informado: "Porcelanato",
        pagina_origem: 1,
        confianca: "media",
      },
    ];

    const resultado = calcularQuantitativos(ambientes);
    const itemPiso = resultado.itens.find((i) => i.material.includes("Porcelanato"));
    expect(itemPiso?.confianca).toBe("media");
  });
});

describe("premissas de obra configuráveis (issue #132)", () => {
  it("aplica margemPerdaGlobal customizada sobre o revestimento e reflete na memória", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Sala",
        area_m2: 100,
        tipo_acabamento_informado: "Porcelanato 90x90",
        pagina_origem: 1,
        confianca: "alta",
      },
    ];

    // Margem customizada de 15% (0.15) em vez da perda padrão do material (8%)
    const resultado = calcularQuantitativos(ambientes, {
      margemPerdaGlobal: 0.15,
    });

    const itemPiso = resultado.itens.find((i) => i.material.includes("Porcelanato"));
    expect(itemPiso?.quantidade).toBe(115); // 100 * 1.15
    expect(itemPiso?.memoria).toContain("+ 15% de perda (premissa de obra configurada)");
  });
});

describe("memória de cálculo estruturada e auditável (issue #84)", () => {
  it("gera estrutura tipada com ambientes de origem, páginas e composição SINAPI", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Sala de Estar",
        area_m2: 24,
        tipo_acabamento_informado: "Porcelanato 90x90",
        pagina_origem: 1,
        confianca: "alta",
      },
      {
        nome: "Suíte Master",
        area_m2: 16,
        tipo_acabamento_informado: "Porcelanato 90x90",
        pagina_origem: 2,
        confianca: "alta",
      },
    ];

    const resultado = calcularQuantitativos(ambientes);
    const itemPiso = resultado.itens.find((i) => i.material.includes("Porcelanato"));
    expect(itemPiso?.memoriaEstruturada).toBeDefined();

    const mem = itemPiso!.memoriaEstruturada!;
    expect(mem.origem.ambientes).toEqual(["Sala de Estar", "Suíte Master"]);
    expect(mem.origem.paginas).toEqual([1, 2]);
    expect(mem.origem.classeDado).toBe("lido");
    expect(mem.grandezaBase).toBe(40);
    expect(mem.unidadeBase).toBe("m²");
    expect(mem.perdaAplicadaPercentual).toBe(8);
    expect(mem.grandezaComPerda).toBe(43.2);
    expect(mem.composicao?.fonte).toContain("SINAPI");
    expect(mem.textoFormatado).toBe(itemPiso?.memoria);
  });

  it("registra estrutura correta para insumos proporcionais à área", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Cozinha",
        area_m2: 10,
        tipo_acabamento_informado: "Cerâmica 45x45",
        pagina_origem: 3,
        confianca: "alta",
      },
    ];

    const resultado = calcularQuantitativos(ambientes);
    const itemArgamassa = resultado.itens.find((i) => i.material.includes("Argamassa"));
    expect(itemArgamassa?.memoriaEstruturada).toBeDefined();

    const mem = itemArgamassa!.memoriaEstruturada!;
    expect(mem.origem.ambientes).toEqual(["Cozinha"]);
    expect(mem.origem.paginas).toEqual([3]);
    expect(mem.origem.classeDado).toBe("derivado");
    expect(mem.composicao?.consumoPorUnidade).toBe(5);
    expect(mem.composicao?.unidadeConsumo).toBe("kg/m²");
  });
});

describe("cálculo de rodapé linear e valores derivados (issue #94)", () => {
  it("calcula rodapé linear quando selecionado no escopo com 5% de perda padrão", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Quarto 1",
        area_m2: 16,
        tipo_acabamento_informado: "Laminado",
        pagina_origem: 1,
        confianca: "alta",
      },
      {
        nome: "Banheiro",
        area_m2: 4,
        tipo_acabamento_informado: "Cerâmica 45x45",
        pagina_origem: 1,
        confianca: "alta",
      },
    ];

    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["rodape"],
    });

    expect(resultado.itens.length).toBe(1);
    const itemRodape = resultado.itens[0];
    expect(itemRodape.material).toBe("Rodapé Linear");
    expect(itemRodape.unidade).toBe("m");
    // Quarto 1: 4 * 4 - 0.8 = 15.2
    // Banheiro: 4 * 2 - 0.7 = 7.3
    // Total base: 22.50m. Com 5% de perda: 22.50 * 1.05 = 23.63m
    expect(itemRodape.quantidade).toBe(23.63);
    expect(itemRodape.confianca).toBe("media");
    expect(itemRodape.memoriaEstruturada?.origem.classeDado).toBe("derivado");
    expect(itemRodape.memoriaEstruturada?.grandezaBase).toBe(22.5);
    expect(itemRodape.memoriaEstruturada?.unidadeBase).toBe("m");
  });

  it("aplica premissa de margemPerdaGlobal ao rodapé linear", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Sala",
        area_m2: 25,
        tipo_acabamento_informado: "Porcelanato 90x90",
        pagina_origem: 1,
        confianca: "alta",
      },
    ];

    // Sala: 4 * 5 - 0.8 = 19.2m.
    // Com 10% perda customizada: 19.2 * 1.10 = 21.12m
    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["rodape"],
      margemPerdaGlobal: 0.1,
    });

    const itemRodape = resultado.itens[0];
    expect(itemRodape.quantidade).toBe(21.12);
    expect(itemRodape.memoria).toContain(
      "+ 10% de perda (premissa de obra configurada)",
    );
  });

  it("não calcula rodapé quando o item 'rodape' não está no escopo", () => {
    const ambientes: Ambiente[] = [
      {
        nome: "Sala",
        area_m2: 25,
        tipo_acabamento_informado: "Porcelanato 90x90",
        pagina_origem: 1,
        confianca: "alta",
      },
    ];

    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["piso"],
    });

    expect(
      resultado.itens.some((i) => i.material === "Rodapé Linear"),
    ).toBe(false);
  });
});

describe("disciplinas verticais: emboço/reboco e pintura com esquadrias (Passos 2 e 3)", () => {
  const ambientes: Ambiente[] = [
    {
      nome: "Sala",
      area_m2: 25, // Perímetro bruto: 4 * 5 = 20m
      tipo_acabamento_informado: "Porcelanato",
      pagina_origem: 1,
      confianca: "alta",
    },
  ];

  it("calcula emboço e pintura com vãos reais deduzidos quando esquadrias são informadas", () => {
    // 1 porta 0.80x2.10 (1.68m²) + 1 janela 1.50x1.20 (1.80m²) = 3.48m² vãos
    const esquadrias = [
      { codigo: "P1", tipo: "porta" as const, largura_m: 0.8, altura_m: 2.1, quantidade: 1 },
      { codigo: "J1", tipo: "janela" as const, largura_m: 1.5, altura_m: 1.2, quantidade: 1 },
    ];

    // Pé-direito: 3.00m. Área bruta paredes: 20m * 3.00m = 60.00 m²
    // Área líquida: 60.00 - 3.48 = 56.52 m²
    // Emboço (8% perda): 56.52 * 1.08 = 61.04 m²
    // Pintura (5% perda): 56.52 * 1.05 = 59.35 m²
    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["emboco_reboco", "pintura"],
      peDireitoM: 3.0,
      esquadrias,
      criterioDescontoVaos: "integral",
    });

    expect(resultado.itens.length).toBe(2);

    const emboco = resultado.itens.find((i) => i.material === "Emboço e Reboco Interno");
    expect(emboco).toBeDefined();
    expect(emboco?.quantidade).toBe(61.04);
    expect(emboco?.unidade).toBe("m²");
    expect(emboco?.confianca).toBe("media");
    expect(emboco?.memoriaEstruturada?.origem.classeDado).toBe("derivado");
    expect(emboco?.memoriaEstruturada?.grandezaBase).toBe(56.52);

    const pintura = resultado.itens.find((i) => i.material === "Pintura Acrílica Interna (2 demãos)");
    expect(pintura).toBeDefined();
    expect(pintura?.quantidade).toBe(59.35);
    expect(pintura?.unidade).toBe("m²");
    expect(pintura?.confianca).toBe("media");
    expect(pintura?.memoriaEstruturada?.origem.classeDado).toBe("derivado");
  });

  it("calcula emboço com dedução paramétrica de vãos quando não há quadro de esquadrias", () => {
    // Sala 25m²: Perímetro bruto 20m. Pé-direito padrão 2.70m -> Área bruta = 54.00 m²
    // Fallback paramétrico com dedução integral: 1 porta (0.80x2.10 = 1.68m²) + 1 janela (1.44m²) = 3.12m²
    // Área líquida = 54.00 - 3.12 = 50.88 m²
    // Emboço (8% perda): 50.88 * 1.08 = 54.95 m²
    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["emboco_reboco"],
      criterioDescontoVaos: "integral",
    });

    const emboco = resultado.itens[0];
    expect(emboco.quantidade).toBe(54.95);
    expect(emboco.memoria).toContain("deduzindo 3,12m² de vãos");
  });

  it("aplica margemPerdaGlobal customizada para emboço e pintura", () => {
    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["emboco_reboco", "pintura"],
      margemPerdaGlobal: 0.12, // 12% perda
      criterioDescontoVaos: "integral",
    });

    const emboco = resultado.itens.find((i) => i.material === "Emboço e Reboco Interno");
    // Área líquida: 50.88 * 1.12 = 56.99 m²
    expect(emboco?.quantidade).toBe(56.99);
    expect(emboco?.memoria).toContain("12% de perda (premissa de obra configurada)");
  });

  it("aplica regra SINAPI/TCPO de dedução de vãos (apenas excedente a 2,00m²)", () => {
    // Porta 1.00x2.10 (2.10m² -> excede 0.10m²) + Janela 1.20x1.20 (1.44m² -> <= 2.00m², não desconta)
    const esquadrias = [
      { codigo: "P1", tipo: "porta" as const, largura_m: 1.0, altura_m: 2.1, quantidade: 1 },
      { codigo: "J1", tipo: "janela" as const, largura_m: 1.2, altura_m: 1.2, quantidade: 1 },
    ];
    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["emboco_reboco"],
      peDireitoM: 3.0,
      esquadrias,
      criterioDescontoVaos: "sinapi_normativo",
    });
    // Bruto: 60.00 m². Desconto SINAPI: 0.10 m². Líquido: 59.90 m².
    // Emboço (8% perda): 59.90 * 1.08 = 64.69 m²
    const emboco = resultado.itens[0];
    expect(emboco.quantidade).toBe(64.69);
    expect(emboco.quantidadeProjeto).toBe(59.9);
  });
});


