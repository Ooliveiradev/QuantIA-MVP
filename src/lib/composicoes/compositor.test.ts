import { describe, expect, it } from "vitest";
import { quantificarGrandezas } from "@/lib/quantificador/quantificador";
import { aplicarComposicoes } from "./compositor";
import type { Ambiente } from "@/types/extraction";
import { MATERIAIS } from "@/lib/calculator/composicoes";

function criarAmbiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado, confianca: "alta" };
}

describe("Agente de Composições (src/lib/composicoes)", () => {
  it("converte grandezas físicas em quantitativos de materiais com perdas normativas", () => {
    const ambientes = [
      criarAmbiente("Sala", 24, "Porcelanato 90x90"),
      criarAmbiente("Quarto", 12, "Laminado"),
    ];

    const grandezas = quantificarGrandezas(ambientes);
    const resultado = aplicarComposicoes(grandezas, undefined, ambientes);

    expect(resultado.areaTotalM2).toBe(36);
    // Porcelanato: 24 * 1.08 = 25.92
    // Laminado: 12 * 1.08 = 12.96
    // Total com perda: 38.88 m²
    expect(resultado.areaComPerdaM2).toBeCloseTo(38.88, 4);

    const porcelanato = resultado.itens.find(
      (i) => i.material === "Porcelanato 90x90",
    );
    expect(porcelanato).toBeDefined();
    expect(porcelanato?.quantidade).toBeCloseTo(25.92, 4);
    expect(porcelanato?.memoriaEstruturada?.composicao?.fonte).toContain(
      "SINAPI",
    );

    const argamassa = resultado.itens.find((i) =>
      i.material.includes("Argamassa"),
    );
    expect(argamassa?.quantidade).toBeCloseTo(38.88 * 5, 4);
  });

  it("permite customização de margem de perda global sobre os materiais", () => {
    const ambientes = [criarAmbiente("Sala", 100, "Porcelanato 90x90")];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      { margemPerdaGlobal: 0.15 },
      ambientes,
    );

    const itemPiso = resultado.itens.find((i) =>
      i.material.includes("Porcelanato"),
    );
    expect(itemPiso?.quantidade).toBe(115);
    expect(itemPiso?.memoria).toContain(
      "+ 15% de perda (premissa de obra configurada)",
    );
  });

  it("filtra itens conforme os IDs de escopo especificados", () => {
    const ambientes = [criarAmbiente("Sala", 25, "Porcelanato")];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      { scopeItemIds: ["argamassa"] },
      ambientes,
    );

    expect(resultado.itens.length).toBe(1);
    expect(resultado.itens[0].material).toBe(
      MATERIAIS.ARGAMASSA_COLANTE_ACIII.material,
    );
  });

  it("produz resultado coerente a partir apenas de GrandezasFisicas sem lista original de ambientes", () => {
    const ambientes = [criarAmbiente("Varanda", 10, "Cerâmica 45x45")];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(grandezas);
    expect(resultado.areaTotalM2).toBe(10);
    expect(resultado.itens.length).toBeGreaterThan(0);
  });

  it("calcula materiais de disciplinas complementares (estrutura, elétrica, hidrossanitário) e aplica resolução temporal", () => {
    const grandezas = quantificarGrandezas([criarAmbiente("Sala", 30)], {
      estrutural: {
        volumeConcretoTotalM3: 20,
        taxaAcoKgM3: 100,
        massaTotalAcoKg: 2000,
        areaFormasM2: 150,
        classeConcretoFck: "C30",
        elementos: [],
      },
      eletrico: {
        totalPontosTomadaIluminacao: 30,
        comprimentoEletrodutosM: 60,
        comprimentoCabosFiosM: 180,
        totalQuadrosDistribuicao: 1,
        pontosPorAmbiente: [],
      },
      hidrossanitario: {
        comprimentoTubulacaoAguaFriaM: 25,
        comprimentoTubulacaoEsgotoM: 20,
        totalPontosConsumo: 5,
        totalPecasConexoes: 15,
        tubulacoesPorAmbiente: [],
      },
    });

    const resultado = aplicarComposicoes(grandezas, {
      scopeItemIds: ["estrutura", "eletrica", "hidrossanitario"],
      filtroResolucao: {
        dataReferencia: "2026-09-01",
      },
    });

    // Estrutura
    const concreto = resultado.itens.find((i) =>
      i.material.includes("Concreto Usinado"),
    );
    expect(concreto).toBeDefined();
    expect(concreto?.quantidade).toBeCloseTo(20 * 1.03, 2); // 20.6 m³
    expect(concreto?.memoriaEstruturada?.composicao?.codigo).toBe("94970");

    const aco = resultado.itens.find((i) => i.material.includes("Aço CA-50"));
    expect(aco).toBeDefined();
    expect(aco?.quantidade).toBeCloseTo(2000 * 1.07, 2); // 2140 kg

    const formas = resultado.itens.find((i) => i.material.includes("Formas"));
    expect(formas).toBeDefined();
    expect(formas?.quantidade).toBeCloseTo(150 * 1.05, 2); // 157.5 m²

    // Elétrica
    const pontos = resultado.itens.find((i) =>
      i.material.includes("Pontos de Tomada"),
    );
    expect(pontos).toBeDefined();
    expect(pontos?.quantidade).toBe(30);

    const eletrodutos = resultado.itens.find((i) =>
      i.material.includes("Eletroduto"),
    );
    expect(eletrodutos).toBeDefined();
    expect(eletrodutos?.quantidade).toBeCloseTo(60 * 1.05, 2);

    // Hidrossanitário
    const esgoto = resultado.itens.find((i) => i.material.includes("Esgoto"));
    expect(esgoto).toBeDefined();
    expect(esgoto?.quantidade).toBeCloseTo(20 * 1.05, 2);

    const agua = resultado.itens.find((i) => i.material.includes("Água Fria"));
    expect(agua).toBeDefined();
    expect(agua?.quantidade).toBeCloseTo(25 * 1.05, 2);

    const oficial = aplicarComposicoes(grandezas, {
      scopeItemIds: ["estrutura", "eletrica", "hidrossanitario"],
      modoCalculo: "sinapi_oficial",
    });
    for (const nome of ["Concreto Usinado", "Eletroduto", "Esgoto"]) {
      const item = oficial.itens.find((i) => i.material.includes(nome));
      expect(item?.quantidade).toBe(item?.quantidadeProjeto);
      expect(item?.quantidadeCompra).toBeGreaterThan(
        item?.quantidadeProjeto ?? 0,
      );
      expect(item?.memoriaEstruturada?.perdaAplicadaPercentual).toBe(0);
      expect(item?.memoria).toContain("Medição de projeto");
    }
  });

  it("calcula revestimento cerâmico de parede quando o escopo incluir revestimento_parede", () => {
    const ambientes = [criarAmbiente("Banheiro", 4), criarAmbiente("Sala", 20)];
    const grandezas = quantificarGrandezas(ambientes, { peDireitoM: 2.5 });

    const resultado = aplicarComposicoes(
      grandezas,
      {
        scopeItemIds: ["revestimento_parede"],
        peDireitoM: 2.5,
        areaRevestimentoParedeM2: 20,
      },
      ambientes,
    );

    expect(resultado.itens).toHaveLength(3);
    const azulejo = resultado.itens.find((i) =>
      i.material.includes("Revestimento Cerâmico de Parede"),
    );
    expect(azulejo).toBeDefined();
    expect(azulejo?.unidade).toBe("m²");
    // P = 8m * 2.5m = 20m² (líquido)
    expect(azulejo?.quantidadeProjeto).toBe(20);
    expect(azulejo?.quantidadeCompra).toBe(21);

    const argamassa = resultado.itens.find((i) =>
      i.material.includes("Argamassa Colante AC-II"),
    );
    expect(argamassa).toBeDefined();
    expect(argamassa?.quantidadeProjeto).toBe(120);

    const rejunte = resultado.itens.find((i) =>
      i.material.includes("Rejunte Cimentício para Parede"),
    );
    expect(rejunte).toBeDefined();
    expect(rejunte?.quantidadeProjeto).toBe(8);
  });

  it("evita dupla contagem e sobrepreço: pintura acrílica incide apenas no Quarto e azulejo no Banheiro", () => {
    const ambientes = [
      criarAmbiente("Quarto", 16), // P = 16m * 2.5m = 40.00m² paredes
      criarAmbiente("Banheiro", 4), // P = 8m * 2.5m = 20.00m² paredes
    ];
    const grandezas = quantificarGrandezas(ambientes, { peDireitoM: 2.5 });

    const resultado = aplicarComposicoes(
      grandezas,
      {
        scopeItemIds: ["revestimento_parede", "pintura"],
        peDireitoM: 2.5,
        areaRevestimentoParedeM2: 20,
      },
      ambientes,
    );

    // 1. Azulejo incide no Banheiro
    const azulejo = resultado.itens.find((i) =>
      i.material.includes("Revestimento Cerâmico de Parede"),
    );
    expect(azulejo).toBeDefined();
    expect(azulejo?.quantidadeProjeto).toBe(20);
    expect(azulejo?.quantidadeCompra).toBe(21);
    expect(azulejo?.memoria).toContain("informada pelo usuário");
    expect(azulejo?.memoria).not.toContain("Quarto");

    // 2. Pintura acrílica incide EXCLUSIVAMENTE no Quarto (evita sobrepreço de pintura sobre azulejo)
    const pintura = resultado.itens.find((i) =>
      i.material.includes("Pintura Acrílica Interna"),
    );
    expect(pintura).toBeDefined();
    // Paredes do Quarto: 40.00m² líquido, com 5% de perda = 42.00m²
    expect(pintura?.quantidadeProjeto).toBe(40);
    expect(pintura?.quantidadeCompra).toBe(42);
    expect(pintura?.memoria).toContain("40,00m² de área líquida de pintura");
    // Garante que o Banheiro não inflou a área líquida de pintura (que seria 60m² se houvesse dupla contagem)
    expect(pintura?.quantidadeProjeto).not.toBe(60);
  });

  it.each([undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "preserva pintura e seus vãos sem área válida de azulejo (%s)",
    (areaRevestimentoParedeM2) => {
      const ambientes = [criarAmbiente("Banheiro", 4)];
      const grandezas = quantificarGrandezas(ambientes);
      const resultado = aplicarComposicoes(
        grandezas,
        {
          scopeItemIds: ["pintura", "revestimento_parede"],
          areaRevestimentoParedeM2,
          peDireitoM: 2.5,
          criterioDescontoVaos: "integral",
          esquadrias: [
            {
              codigo: "P1",
              tipo: "porta",
              largura_m: 1,
              altura_m: 2,
              quantidade: 1,
              ambiente: "Banheiro",
            },
          ],
        },
        ambientes,
      );
      expect(resultado.itens).toHaveLength(1);
      expect(resultado.itens[0].quantidadeProjeto).toBe(18);
      expect(resultado.itens[0].quantidadeCompra).toBe(18.9);
    },
  );

  it("só inclui soleiras e peitoris de granito quando confirmados", () => {
    const ambientes = [criarAmbiente("Sala", 16)];
    const grandezas = quantificarGrandezas(ambientes);
    const opcoes = {
      scopeItemIds: ["rodape"] as const,
      esquadrias: [
        {
          codigo: "P1",
          tipo: "porta" as const,
          largura_m: 1,
          altura_m: 2,
          quantidade: 1,
        },
        {
          codigo: "J1",
          tipo: "janela" as const,
          largura_m: 1.2,
          altura_m: 1,
          quantidade: 1,
        },
      ],
    };
    expect(aplicarComposicoes(grandezas, opcoes, ambientes).itens).toHaveLength(
      1,
    );
    const confirmado = aplicarComposicoes(
      grandezas,
      {
        ...opcoes,
        incluirSoleirasGranito: true,
        incluirPeitorisGranito: true,
      },
      ambientes,
    );
    expect(confirmado.itens).toHaveLength(3);
    expect(
      confirmado.itens.some((item) => item.material.includes("Soleira")),
    ).toBe(true);
    expect(
      confirmado.itens.some((item) => item.material.includes("Peitoril")),
    ).toBe(true);
  });

  it.each([0, 0.08, 0.15])(
    "mantém medição e compra das disciplinas ao alternar o modo com margem %s",
    (margemPerdaGlobal) => {
      const grandezas = quantificarGrandezas([criarAmbiente("Sala", 16)], {
        eletrico: {
          totalPontosTomadaIluminacao: 8,
          comprimentoEletrodutosM: 20,
          comprimentoCabosFiosM: 60,
          totalQuadrosDistribuicao: 1,
          pontosPorAmbiente: [],
        },
      });
      const opcoes = { scopeItemIds: ["eletrica"] as const, margemPerdaGlobal };
      const compra = aplicarComposicoes(grandezas, {
        ...opcoes,
        modoCalculo: "compra_canteiro",
      });
      const oficial = aplicarComposicoes(grandezas, {
        ...opcoes,
        modoCalculo: "sinapi_oficial",
      });
      for (const item of oficial.itens) {
        const comercial = compra.itens.find(
          (candidato) => candidato.material === item.material,
        )!;
        expect(item.quantidade).toBe(item.quantidadeProjeto);
        expect(item.quantidadeCompra).toBe(comercial.quantidade);
        const fator = item.unidade === "un" ? 1 : 1 + margemPerdaGlobal;
        expect(item.quantidadeCompra).toBeCloseTo(
          item.quantidadeProjeto! * fator,
          2,
        );
      }
    },
  );

  it("quantifica impermeabilização polimérica quando o escopo incluir impermeabilizacao", () => {
    const ambientes = [
      criarAmbiente("Banheiro Social", 4),
      criarAmbiente("Sala", 20),
    ];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      {
        scopeItemIds: ["impermeabilizacao"],
      },
      ambientes,
    );

    expect(resultado.itens).toHaveLength(1);
    const imper = resultado.itens[0];
    expect(imper.material).toBe(
      "Impermeabilização com Argamassa Polimérica (Piso, Rodapés e Box)",
    );
    expect(imper.quantidadeProjeto).toBe(8.88);
    expect(imper.quantidadeCompra).toBe(9.32);
    expect(imper.memoria).toContain("Banheiro Social");
    expect(imper.memoria).not.toContain("Sala");
  });

  it("quantifica fachada (chapisco, emboço hidrófugo, pintura externa) e aplica anti-sobrepreço no emboço interno", () => {
    const ambientes = [
      criarAmbiente("Varanda Gourmet", 16),
      criarAmbiente("Sala de Estar", 25),
    ];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      {
        scopeItemIds: ["fachada", "emboco_reboco"],
        areaFachadaLiquidaM2: 48,
      },
      ambientes,
    );

    // 1. Deve gerar os 3 itens de fachada para a Varanda Gourmet
    const chapisco = resultado.itens.find((i) =>
      i.material.includes("Chapisco Convencional"),
    );
    const embocoHidrofugo = resultado.itens.find((i) =>
      i.material.includes("Emboço para Fachada Externa"),
    );
    const pinturaExt = resultado.itens.find((i) =>
      i.material.includes("Pintura Acrílica Externa"),
    );

    expect(chapisco).toBeDefined();
    expect(embocoHidrofugo).toBeDefined();
    expect(pinturaExt).toBeDefined();
    expect(chapisco?.memoria).toContain("fachada externa informada");
    expect(chapisco?.memoria).not.toContain("Sala de Estar");

    // 2. Emboço e Reboco Interno deve incidir EXCLUSIVAMENTE na Sala de Estar (evita sobrepreço de reboco duplo)
    const embocoInterno = resultado.itens.find(
      (i) => i.material === MATERIAIS.EMBOCO_REBOCO_INTERNO.material,
    );
    expect(embocoInterno).toBeDefined();
    expect(embocoInterno?.quantidadeProjeto).toBe(54); // Apenas Sala de Estar (54m² bruto), Varanda (48m²) não foi duplicada
    expect(embocoInterno?.memoriaEstruturada?.origem.ambientes).toEqual([
      "Sala de Estar",
    ]);
  });

  it("quantifica pacote completo de alvenaria (serviço, blocos e argamassa volumétrica) quando o escopo incluir alvenaria", () => {
    const ambientes = [criarAmbiente("Sala", 25)];
    const grandezas = quantificarGrandezas(ambientes);

    const resultado = aplicarComposicoes(
      grandezas,
      {
        scopeItemIds: ["alvenaria"],
        areaAlvenariaLiquidaM2: 50,
      },
      ambientes,
    );

    expect(resultado.itens).toHaveLength(3);

    const alvenaria = resultado.itens.find((i) =>
      i.material.includes("Alvenaria de Vedação"),
    );
    const blocos = resultado.itens.find((i) =>
      i.material.includes("Bloco Cerâmico Furado"),
    );
    const argamassa = resultado.itens.find((i) =>
      i.material.includes("Argamassa de Assentamento"),
    );

    expect(alvenaria).toBeDefined();
    expect(blocos).toBeDefined();
    expect(argamassa).toBeDefined();

    expect(alvenaria?.unidade).toBe("m²");
    expect(blocos?.unidade).toBe("un");
    expect(argamassa?.unidade).toBe("m³");
  });
});
