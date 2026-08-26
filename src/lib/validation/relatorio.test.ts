import { describe, expect, it } from "vitest";
import type { Ambiente } from "@/types/extraction";
import type { Gabarito } from "@/types/gabarito";
import { compararProjeto } from "@/lib/validation/comparador";
import { formatarRelatorio } from "@/lib/validation/relatorio";

function ambiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado };
}

function gabarito(projeto: string, ambientes: Ambiente[]): Gabarito {
  return {
    projeto,
    ambientes,
    resultado: { areaTotalM2: 0, areaComPerdaM2: 0, itens: [] },
    indices_do_profissional: {
      percentual_perda: 0.1,
      consumo_argamassa_kg_m2: 4.5,
      consumo_rejunte_kg_m2: 0.5,
    },
  };
}

describe("formatarRelatorio", () => {
  it("explica o que fazer quando o dataset ainda está vazio", () => {
    const relatorio = formatarRelatorio([]);

    expect(relatorio).toContain("Nenhum projeto avaliado");
    expect(relatorio).toContain("dataset/README.md");
  });

  it("separa os dois eixos de erro em seções próprias", () => {
    const relatorio = formatarRelatorio([
      compararProjeto(gabarito("01-residencia", [ambiente("Sala", 20)]), [
        ambiente("Sala", 20),
      ]),
    ]);

    expect(relatorio).toContain("Erro de leitura (Agente Extrator)");
    expect(relatorio).toContain("Erro de composição (Biblioteca de materiais)");
    expect(relatorio).toContain("Linha de base");
  });

  it("reporta a divergência de índice mesmo quando a leitura está perfeita", () => {
    const relatorio = formatarRelatorio([
      compararProjeto(gabarito("01-residencia", [ambiente("Sala", 20)]), [
        ambiente("Sala", 20),
      ]),
    ]);

    // 8% do QuantIA contra 10% do profissional: erro de composição, não de leitura.
    expect(relatorio).toContain("Sem divergências de leitura.");
    expect(relatorio).toContain("Perda de revestimento");
    expect(relatorio).toContain("Argamassa Colante ACIII");
  });

  it("lista ambientes faltantes, inventados e prováveis valores derivados", () => {
    const relatorio = formatarRelatorio([
      compararProjeto(
        gabarito("02-sobrado", [
          ambiente("Sala", 20),
          ambiente("Lavabo", 3),
          ambiente("Varanda", 6),
        ]),
        [
          ambiente("Sala", 22),
          ambiente("Varanda", null),
          ambiente("Jardim de Inverno", 8),
        ],
      ),
    ]);

    expect(relatorio).toContain("Não encontrados pela IA: Lavabo");
    expect(relatorio).toContain(
      "Extraídos sem constar no gabarito: Jardim de Inverno",
    );
    expect(relatorio).toContain("provável valor derivado");
    expect(relatorio).toContain("Varanda");
  });

  it("publica a linha de base com recall e erro médio absoluto", () => {
    const relatorio = formatarRelatorio([
      compararProjeto(gabarito("01", [ambiente("Sala", 100, "Laminado")]), [
        ambiente("Sala", 110, "Laminado"),
      ]),
      compararProjeto(gabarito("02", [ambiente("Sala", 100, "Laminado")]), [
        ambiente("Sala", 90, "Laminado"),
      ]),
    ]);

    expect(relatorio).toContain("Projetos avaliados:               2");
    expect(relatorio).toContain("Recall de ambientes:              100,0%");
    expect(relatorio).toContain("Erro de área agregado:            0,0%");
    expect(relatorio).toContain("Erro de área médio (absoluto):    10,0%");
  });

  it("marca como não medido o projeto cuja extração não rodou", () => {
    const relatorio = formatarRelatorio([
      compararProjeto(gabarito("04-sem-planta", [ambiente("Sala", 20)]), null),
    ]);

    expect(relatorio).toContain("não medido");
    expect(relatorio).toContain("Extração não executada");
    expect(relatorio).toContain(
      "Sem extração executada, não há linha de base de leitura a publicar.",
    );
    // O eixo de composição continua medido e visível.
    expect(relatorio).toContain("Perda de revestimento");
    // Não pode publicar recall zero de algo que ninguém tentou ler.
    expect(relatorio).not.toContain("Recall de ambientes");
  });

  it("usa travessão em vez de NaN onde não há valor a exibir", () => {
    const relatorio = formatarRelatorio([
      compararProjeto(gabarito("03", [ambiente("Sala", null)]), [
        ambiente("Sala", null),
      ]),
    ]);

    expect(relatorio).not.toContain("NaN");
    expect(relatorio).toContain("—");
  });
});
