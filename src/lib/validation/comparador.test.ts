import { describe, expect, it } from "vitest";
import type { Ambiente } from "@/types/extraction";
import type { Gabarito } from "@/types/gabarito";
import {
  compararProjeto,
  medirErroDeComposicao,
  resumirLinhaDeBase,
  type ComparacaoDeProjeto,
  type ErroDeLeitura,
} from "@/lib/validation/comparador";

function ambiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado };
}

function gabarito(
  ambientes: Ambiente[],
  indices: Partial<Gabarito["indices_do_profissional"]> = {},
): Gabarito {
  return {
    projeto: "Projeto de teste",
    ambientes,
    resultado: { areaTotalM2: 0, areaComPerdaM2: 0, itens: [] },
    indices_do_profissional: {
      percentual_perda: 0.08,
      consumo_argamassa_kg_m2: 5,
      consumo_rejunte_kg_m2: 0.5,
      ...indices,
    },
  };
}

/** Compara e afirma que a leitura foi medida, para não checar `null` a cada uso. */
function leituraDe(comparacao: ComparacaoDeProjeto): ErroDeLeitura {
  if (comparacao.leitura === null) {
    throw new Error("esperava um projeto com extração medida");
  }
  return comparacao.leitura;
}

function compararLeitura(
  esperados: Ambiente[],
  extraidos: Ambiente[],
): ErroDeLeitura {
  return leituraDe(compararProjeto(gabarito(esperados), extraidos));
}

describe("erro de leitura (eixo da IA)", () => {
  it("não acusa divergência quando a extração reproduz o gabarito", () => {
    const ambientes = [
      ambiente("Sala", 24.5, "Porcelanato 90x90"),
      ambiente("Cozinha", 11.2, "Porcelanato 60x60"),
    ];
    const leitura = compararLeitura(ambientes, ambientes);

    expect(leitura.ambientesEncontrados).toBe(2);
    expect(leitura.ambientesFaltantes).toEqual([]);
    expect(leitura.ambientesInventados).toEqual([]);
    expect(leitura.erroAbsolutoAreaM2).toBeCloseTo(0, 6);
    expect(leitura.erroPercentualArea).toBeCloseTo(0, 6);
    expect(leitura.acabamentosCorretos).toBe(2);
  });

  it("acusa o ambiente que a IA não viu", () => {
    const leitura = compararLeitura(
      [ambiente("Sala", 24), ambiente("Lavabo", 3)],
      [ambiente("Sala", 24)],
    );

    expect(leitura.ambientesFaltantes).toEqual(["Lavabo"]);
    expect(leitura.ambientesEncontrados).toBe(1);
    expect(leitura.ambientesEsperados).toBe(2);
  });

  it("acusa o ambiente que a IA inventou", () => {
    const leitura = compararLeitura(
      [ambiente("Sala", 24)],
      [ambiente("Sala", 24), ambiente("Jardim de Inverno", 8)],
    );

    expect(leitura.ambientesInventados).toEqual(["Jardim de Inverno"]);
    expect(leitura.ambientesExtraidos).toBe(2);
  });

  it("casa os nomes ignorando caixa e acento", () => {
    const leitura = compararLeitura(
      [ambiente("Circulação", 5.1)],
      [ambiente("CIRCULACAO", 5.1)],
    );

    expect(leitura.ambientesEncontrados).toBe(1);
    expect(leitura.ambientesFaltantes).toEqual([]);
    expect(leitura.ambientesInventados).toEqual([]);
  });

  it("mede o erro de área por ambiente e no total", () => {
    const leitura = compararLeitura(
      [ambiente("Sala", 20), ambiente("Quarto", 10)],
      [ambiente("Sala", 22), ambiente("Quarto", 10)],
    );

    const sala = leitura.divergencias.find((d) => d.nome === "Sala");
    expect(sala?.erroAbsolutoM2).toBeCloseTo(2, 6);
    expect(sala?.erroPercentual).toBeCloseTo(10, 6);

    expect(leitura.areaTotalGabaritoM2).toBe(30);
    expect(leitura.areaTotalExtraidaM2).toBe(32);
    expect(leitura.erroAbsolutoAreaM2).toBeCloseTo(2, 6);
    expect(leitura.erroPercentualArea).toBeCloseTo(6.6667, 3);
  });

  it("conta o acerto do tipo de acabamento apenas onde o gabarito o informa", () => {
    const leitura = compararLeitura(
      [
        ambiente("Sala", 20, "Porcelanato 90x90"),
        ambiente("Quarto", 10, "Laminado"),
        ambiente("Área de Serviço", 5, null),
      ],
      [
        ambiente("Sala", 20, "porcelanato 90 x 90"),
        ambiente("Quarto", 10, "Cerâmica 45x45"),
        ambiente("Área de Serviço", 5, "Laminado"),
      ],
    );

    // A Área de Serviço não entra: sem acabamento no gabarito não há acerto a medir.
    expect(leitura.acabamentosComparaveis).toBe(2);
    expect(leitura.acabamentosCorretos).toBe(1);
  });

  it("sinaliza área que só o profissional tem como possível valor derivado", () => {
    const leitura = compararLeitura(
      [ambiente("Sala", 24), ambiente("Varanda", 6)],
      [ambiente("Sala", 24), ambiente("Varanda", null)],
    );

    // O prompt proíbe estimar pela escala; área ausente na planta e presente no
    // gabarito costuma ser cota medida pelo profissional, não falha da IA.
    expect(leitura.possiveisValoresDerivados).toEqual(["Varanda"]);
    const varanda = leitura.divergencias.find((d) => d.nome === "Varanda");
    expect(varanda?.erroAbsolutoM2).toBeNull();
    expect(varanda?.erroPercentual).toBeNull();
  });

  it("não divide por zero quando o gabarito não tem área", () => {
    const leitura = compararLeitura(
      [ambiente("Sala", null)],
      [ambiente("Sala", null)],
    );

    expect(leitura.erroPercentualArea).toBeNull();
    expect(leitura.erroAbsolutoAreaM2).toBe(0);
  });
});

describe("extração não executada", () => {
  it("distingue não medido de medido com resultado zero", () => {
    const naoMedido = compararProjeto(gabarito([ambiente("Sala", 24)]), null);
    const medidoVazio = compararProjeto(gabarito([ambiente("Sala", 24)]), []);

    // Sem essa distinção, um projeto sem planta produziria "-100% de área" e
    // seria publicado como se a IA tivesse falhado em lê-lo.
    expect(naoMedido.leitura).toBeNull();
    expect(medidoVazio.leitura?.erroPercentualArea).toBeCloseTo(-100, 6);
  });

  it("mede o eixo de composição mesmo sem extração", () => {
    const comparacao = compararProjeto(
      gabarito([ambiente("Sala", 24)], { percentual_perda: 0.12 }),
      null,
    );

    expect(comparacao.leitura).toBeNull();
    expect(
      comparacao.composicao.find((d) => d.indice === "Perda de revestimento")
        ?.erroAbsoluto,
    ).toBeCloseTo(4, 6);
  });

  it("não deixa projetos sem extração afundarem a linha de base", () => {
    const medido = compararProjeto(gabarito([ambiente("Sala", 20)]), [
      ambiente("Sala", 20),
    ]);
    const naoMedido = compararProjeto(gabarito([ambiente("Sala", 20)]), null);
    const base = resumirLinhaDeBase([medido, naoMedido]);

    expect(base.projetos).toBe(2);
    expect(base.projetosMedidos).toBe(1);
    expect(base.recallDeAmbientes).toBe(1);
    expect(base.erroPercentualAreaAgregado).toBeCloseTo(0, 6);
  });
});

describe("erro de composição (eixo das constantes)", () => {
  it("não acusa divergência quando os índices coincidem", () => {
    const composicao = medirErroDeComposicao(gabarito([ambiente("Sala", 24)]));

    composicao.forEach((divergencia) => {
      expect(divergencia.erroAbsoluto).toBeCloseTo(0, 6);
      expect(divergencia.erroPercentual).toBeCloseTo(0, 6);
    });
  });

  it("mede a diferença entre a perda do QuantIA e a adotada pelo profissional", () => {
    const composicao = medirErroDeComposicao(
      gabarito([ambiente("Sala", 24)], {
        percentual_perda: 0.1,
        consumo_argamassa_kg_m2: 4.5,
      }),
    );

    const perda = composicao.find((d) => d.indice === "Perda de revestimento");
    expect(perda?.valorQuantIA).toBeCloseTo(8, 6);
    expect(perda?.valorProfissional).toBeCloseTo(10, 6);
    expect(perda?.erroAbsoluto).toBeCloseTo(2, 6);
    expect(perda?.erroPercentual).toBeCloseTo(-20, 6);

    const argamassa = composicao.find((d) => d.indice.includes("Argamassa"));
    expect(argamassa?.erroAbsoluto).toBeCloseTo(0.5, 6);
  });
});

describe("linha de base agregada", () => {
  const perfeito = compararProjeto(
    gabarito([ambiente("Sala", 20, "Laminado")]),
    [ambiente("Sala", 20, "Laminado")],
  );
  const comFalhas = compararProjeto(
    gabarito([ambiente("Sala", 20, "Laminado"), ambiente("Lavabo", 4)]),
    [ambiente("Sala", 18, "Porcelanato 60x60")],
  );

  it("soma ambientes, faltantes e inventados dos projetos", () => {
    const base = resumirLinhaDeBase([perfeito, comFalhas]);

    expect(base.projetos).toBe(2);
    expect(base.projetosMedidos).toBe(2);
    expect(base.ambientesEsperados).toBe(3);
    expect(base.ambientesEncontrados).toBe(2);
    expect(base.ambientesFaltantes).toBe(1);
    expect(base.recallDeAmbientes).toBeCloseTo(2 / 3, 6);
  });

  it("calcula a taxa de acerto de acabamento sobre o que é comparável", () => {
    const base = resumirLinhaDeBase([perfeito, comFalhas]);

    expect(base.acabamentosComparaveis).toBe(2);
    expect(base.acabamentosCorretos).toBe(1);
    expect(base.taxaDeAcertoDeAcabamento).toBeCloseTo(0.5, 6);
  });

  it("publica o erro agregado e o médio absoluto, que não se cancelam entre si", () => {
    const paraMais = compararProjeto(gabarito([ambiente("Sala", 100)]), [
      ambiente("Sala", 110),
    ]);
    const paraMenos = compararProjeto(gabarito([ambiente("Sala", 100)]), [
      ambiente("Sala", 90),
    ]);
    const base = resumirLinhaDeBase([paraMais, paraMenos]);

    // No agregado os desvios se anulam e o conjunto parece perfeito;
    // a média dos absolutos mostra os 10% de erro que existem de verdade.
    expect(base.erroPercentualAreaAgregado).toBeCloseTo(0, 6);
    expect(base.erroPercentualAreaMedioAbsoluto).toBeCloseTo(10, 6);
  });

  it("devolve null em vez de NaN quando não há nada a agregar", () => {
    const base = resumirLinhaDeBase([]);

    expect(base.projetos).toBe(0);
    expect(base.projetosMedidos).toBe(0);
    expect(base.recallDeAmbientes).toBeNull();
    expect(base.taxaDeAcertoDeAcabamento).toBeNull();
    expect(base.erroPercentualAreaAgregado).toBeNull();
    expect(base.erroPercentualAreaMedioAbsoluto).toBeNull();
  });
});
