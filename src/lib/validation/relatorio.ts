import type {
  ComparacaoDeProjeto,
  DivergenciaDeAmbiente,
  LinhaDeBase,
} from "@/lib/validation/comparador";
import { resumirLinhaDeBase } from "@/lib/validation/comparador";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

/**
 * Relatório em texto do comparador do dataset (issue #70).
 *
 * Saída para terminal e para colar direto na issue: os dois eixos de erro em
 * seções separadas, e a linha de base — o número de acurácia de hoje — no fim.
 *
 * Formatação isolada do cálculo (`comparador.ts`) de propósito: a medida de
 * acurácia precisa ser testável sem depender de como a tabela é desenhada.
 */

const SEM_VALOR = "—";

function numero(valor: number | null, casas = 2): string {
  return valor === null ? SEM_VALOR : formatarNumeroPtBr(valor, casas);
}

function percentual(valor: number | null, casas = 1): string {
  return valor === null ? SEM_VALOR : `${formatarNumeroPtBr(valor, casas)}%`;
}

function fracaoComoPercentual(valor: number | null): string {
  return valor === null ? SEM_VALOR : percentual(valor * 100);
}

/** Alinha as colunas pela largura do conteúdo, sem dependência externa. */
function tabela(cabecalhos: string[], linhas: string[][]): string {
  const larguras = cabecalhos.map((cabecalho, coluna) =>
    Math.max(
      cabecalho.length,
      ...linhas.map((linha) => (linha[coluna] ?? "").length),
    ),
  );

  const formatar = (celulas: string[]) =>
    celulas
      .map((celula, coluna) => (celula ?? "").padEnd(larguras[coluna]))
      .join("  ")
      .trimEnd();

  return [
    formatar(cabecalhos),
    larguras.map((largura) => "-".repeat(largura)).join("  "),
    ...linhas.map(formatar),
  ].join("\n");
}

function secao(titulo: string, corpo: string): string {
  return `\n${titulo}\n${"=".repeat(titulo.length)}\n\n${corpo}\n`;
}

const NAO_MEDIDO = "não medido";

function tabelaDeLeitura(comparacoes: ComparacaoDeProjeto[]): string {
  return tabela(
    [
      "Projeto",
      "Amb. gabarito",
      "Encontrados",
      "Faltantes",
      "Inventados",
      "Área gabarito",
      "Área extraída",
      "Erro área",
      "Acabamento",
    ],
    comparacoes.map(({ projeto, leitura }) =>
      leitura === null
        ? [
            projeto,
            NAO_MEDIDO,
            SEM_VALOR,
            SEM_VALOR,
            SEM_VALOR,
            SEM_VALOR,
            SEM_VALOR,
            SEM_VALOR,
            SEM_VALOR,
          ]
        : [
            projeto,
            String(leitura.ambientesEsperados),
            String(leitura.ambientesEncontrados),
            String(leitura.ambientesFaltantes.length),
            String(leitura.ambientesInventados.length),
            `${numero(leitura.areaTotalGabaritoM2)} m²`,
            `${numero(leitura.areaTotalExtraidaM2)} m²`,
            percentual(leitura.erroPercentualArea),
            `${leitura.acabamentosCorretos}/${leitura.acabamentosComparaveis}`,
          ],
    ),
  );
}

function tabelaDeComposicao(comparacoes: ComparacaoDeProjeto[]): string {
  return tabela(
    ["Projeto", "Índice", "QuantIA", "Profissional", "Erro", "Erro %"],
    comparacoes.flatMap(({ projeto, composicao }) =>
      composicao.map((divergencia) => [
        projeto,
        divergencia.indice,
        `${numero(divergencia.valorQuantIA)} ${divergencia.unidade}`,
        `${numero(divergencia.valorProfissional)} ${divergencia.unidade}`,
        numero(divergencia.erroAbsoluto),
        percentual(divergencia.erroPercentual),
      ]),
    ),
  );
}

/** Só o que divergiu: uma lista de ambientes idênticos não informa nada. */
function ambientesDivergentes(
  divergencias: DivergenciaDeAmbiente[],
): DivergenciaDeAmbiente[] {
  return divergencias.filter(
    (divergencia) =>
      divergencia.erroAbsolutoM2 === null ||
      divergencia.erroAbsolutoM2 > 0 ||
      divergencia.acabamentoConfere === false,
  );
}

function detalhePorProjeto(comparacao: ComparacaoDeProjeto): string {
  const { projeto, leitura } = comparacao;
  const titulo = `${projeto}\n${"-".repeat(projeto.length)}`;

  if (leitura === null) {
    return `${titulo}\nExtração não executada — apenas o eixo de composição foi medido.`;
  }

  const divergentes = ambientesDivergentes(leitura.divergencias);
  const blocos: string[] = [];

  if (divergentes.length > 0) {
    blocos.push(
      tabela(
        [
          "Ambiente",
          "Área gabarito",
          "Área extraída",
          "Erro",
          "Erro %",
          "Acab. gabarito",
          "Acab. extraído",
        ],
        divergentes.map((divergencia) => [
          divergencia.nome,
          divergencia.areaGabaritoM2 === null
            ? SEM_VALOR
            : `${numero(divergencia.areaGabaritoM2)} m²`,
          divergencia.areaExtraidaM2 === null
            ? SEM_VALOR
            : `${numero(divergencia.areaExtraidaM2)} m²`,
          numero(divergencia.erroAbsolutoM2),
          percentual(divergencia.erroPercentual),
          divergencia.acabamentoGabarito ?? SEM_VALOR,
          divergencia.acabamentoExtraido ?? SEM_VALOR,
        ]),
      ),
    );
  }

  if (leitura.ambientesFaltantes.length > 0) {
    blocos.push(
      `Não encontrados pela IA: ${leitura.ambientesFaltantes.join(", ")}`,
    );
  }
  if (leitura.ambientesInventados.length > 0) {
    blocos.push(
      `Extraídos sem constar no gabarito: ${leitura.ambientesInventados.join(", ")}`,
    );
  }
  if (leitura.possiveisValoresDerivados.length > 0) {
    blocos.push(
      "Área presente só no gabarito (provável valor derivado de cota ou " +
        `medição, não falha de extração): ${leitura.possiveisValoresDerivados.join(", ")}`,
    );
  }

  if (blocos.length === 0) {
    blocos.push("Sem divergências de leitura.");
  }

  return `${titulo}\n${blocos.join("\n\n")}`;
}

function textoDaLinhaDeBase(base: LinhaDeBase): string {
  if (base.projetosMedidos === 0) {
    return [
      `Projetos avaliados:               ${base.projetos}`,
      "Projetos com extração medida:     0",
      "",
      "Sem extração executada, não há linha de base de leitura a publicar.",
      "Rode com GEMINI_API_KEY definida e com planta.pdf em cada projeto.",
    ].join("\n");
  }

  return [
    `Projetos avaliados:               ${base.projetos}`,
    `Projetos com extração medida:     ${base.projetosMedidos}`,
    `Ambientes esperados:              ${base.ambientesEsperados}`,
    `Ambientes encontrados:            ${base.ambientesEncontrados}`,
    `Ambientes não encontrados:        ${base.ambientesFaltantes}`,
    `Ambientes inventados:             ${base.ambientesInventados}`,
    `Recall de ambientes:              ${fracaoComoPercentual(base.recallDeAmbientes)}`,
    `Acerto de acabamento:             ${fracaoComoPercentual(base.taxaDeAcertoDeAcabamento)} ` +
      `(${base.acabamentosCorretos}/${base.acabamentosComparaveis})`,
    `Área total do gabarito:           ${numero(base.areaTotalGabaritoM2)} m²`,
    `Área total extraída:              ${numero(base.areaTotalExtraidaM2)} m²`,
    `Erro de área agregado:            ${percentual(base.erroPercentualAreaAgregado)}`,
    `Erro de área médio (absoluto):    ${percentual(base.erroPercentualAreaMedioAbsoluto)}`,
    `Prováveis valores derivados:      ${base.possiveisValoresDerivados}`,
  ].join("\n");
}

export function formatarRelatorio(comparacoes: ComparacaoDeProjeto[]): string {
  const titulo = "QuantIA — Validação contra o dataset (Etapa 1, issue #70)";
  const cabecalho = `${titulo}\n${"=".repeat(titulo.length)}`;

  if (comparacoes.length === 0) {
    return (
      `${cabecalho}\n\n` +
      "Nenhum projeto avaliado. Adicione projetos em dataset/projetos/ " +
      "conforme dataset/README.md.\n"
    );
  }

  return [
    cabecalho,
    secao("Erro de leitura (Agente Extrator)", tabelaDeLeitura(comparacoes)),
    secao(
      "Erro de composição (Biblioteca de materiais)",
      tabelaDeComposicao(comparacoes),
    ),
    secao(
      "Divergências por projeto",
      comparacoes.map(detalhePorProjeto).join("\n\n"),
    ),
    secao("Linha de base", textoDaLinhaDeBase(resumirLinhaDeBase(comparacoes))),
  ].join("\n");
}
