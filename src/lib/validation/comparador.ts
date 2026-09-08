import type { Ambiente } from "@/types/extraction";
import type { Gabarito } from "@/types/gabarito";
import {
  MATERIAIS,
  PERDA_PADRAO_REVESTIMENTO,
} from "@/lib/calculator/composicoes";
import { normalizarTexto } from "@/lib/texto";

/**
 * Comparador do dataset de validação (Etapa 1 do roadmap, issue #70).
 *
 * Confronta o que o pipeline extraiu de uma planta com o quantitativo que um
 * profissional levantou do mesmo projeto. Código puro: recebe gabarito e
 * ambientes já extraídos, não lê disco nem chama a IA.
 *
 * ## Por que dois eixos separados
 *
 * Uma divergência no total de argamassa pode vir de dois lugares completamente
 * diferentes: a IA leu a planta errado, ou a biblioteca de materiais usa um
 * índice diferente do que o orçamentista adotou. Sem separar, uma perda de 10%
 * contra os 8% do QuantIA apareceria como erro de leitura da IA — e a equipe
 * passaria a ajustar o prompt para consertar um número de tabela.
 *
 * - **Erro de leitura** — ambientes e áreas extraídos × gabarito. Mede o Agente
 *   Extrator.
 * - **Erro de composição** — índices do QuantIA × `indices_do_profissional`.
 *   Mede a biblioteca de materiais.
 */

export interface DivergenciaDeAmbiente {
  nome: string;
  areaGabaritoM2: number | null;
  areaExtraidaM2: number | null;
  /** `null` quando falta área em um dos lados — não há erro a medir. */
  erroAbsolutoM2: number | null;
  erroPercentual: number | null;
  acabamentoGabarito: string | null;
  acabamentoExtraido: string | null;
  /** `null` quando o gabarito não registra acabamento para o ambiente. */
  acabamentoConfere: boolean | null;
}

export interface ErroDeLeitura {
  ambientesEsperados: number;
  ambientesExtraidos: number;
  /** Presentes no gabarito e na extração, casados pelo nome normalizado. */
  ambientesEncontrados: number;
  /** No gabarito e ausentes da extração — a IA não viu o cômodo. */
  ambientesFaltantes: string[];
  /** Na extração e ausentes do gabarito — a IA inventou ou duplicou. */
  ambientesInventados: string[];
  areaTotalGabaritoM2: number;
  areaTotalExtraidaM2: number;
  erroAbsolutoAreaM2: number;
  /** `null` quando o gabarito não tem área total — sem base para o percentual. */
  erroPercentualArea: number | null;
  acabamentosCorretos: number;
  acabamentosComparaveis: number;
  /**
   * Ambientes que o profissional mediu e a IA não pôde ler.
   *
   * O prompt proíbe estimar a partir da escala do desenho, então área que só
   * existe no gabarito costuma ser valor derivado de cota ou medição — uma
   * divergência esperada, não uma falha de extração. Confirme em `origem.md`.
   */
  possiveisValoresDerivados: string[];
  divergencias: DivergenciaDeAmbiente[];
}

export interface DivergenciaDeIndice {
  indice: string;
  unidade: string;
  valorQuantIA: number;
  valorProfissional: number;
  erroAbsoluto: number;
  erroPercentual: number | null;
}

export interface ComparacaoDeProjeto {
  projeto: string;
  /**
   * `null` quando a extração não rodou (sem planta, sem chave de API ou em
   * `--sem-ia`).
   *
   * A distinção importa: um projeto sem extração produziria "0 de 6 ambientes
   * encontrados" e "-100% de área", números que parecem uma medida de acurácia
   * catastrófica quando na verdade nada foi medido. Publicar isso como linha de
   * base seria pior do que não ter linha de base.
   */
  leitura: ErroDeLeitura | null;
  composicao: DivergenciaDeIndice[];
}

function erroPercentual(referencia: number, obtido: number): number | null {
  if (referencia === 0) return null;
  return ((obtido - referencia) / referencia) * 100;
}

function somarAreas(ambientes: Ambiente[]): number {
  return ambientes.reduce((total, a) => total + (a.area_m2 ?? 0), 0);
}

/**
 * Indexa por nome normalizado. Nomes repetidos dentro do mesmo lado ficam com a
 * primeira ocorrência: duplicata é ela própria um defeito de extração, e
 * aparecerá como ambiente inventado.
 */
function indexarPorNome(ambientes: Ambiente[]): Map<string, Ambiente> {
  const indice = new Map<string, Ambiente>();
  for (const ambiente of ambientes) {
    const chave = normalizarTexto(ambiente.nome);
    if (!indice.has(chave)) indice.set(chave, ambiente);
  }
  return indice;
}

function compararAmbiente(
  esperado: Ambiente,
  extraido: Ambiente,
): DivergenciaDeAmbiente {
  const areaGabaritoM2 = esperado.area_m2;
  const areaExtraidaM2 = extraido.area_m2;
  const comparavel = areaGabaritoM2 !== null && areaExtraidaM2 !== null;

  const acabamentoGabarito = esperado.tipo_acabamento_informado;
  const acabamentoExtraido = extraido.tipo_acabamento_informado;

  return {
    nome: esperado.nome,
    areaGabaritoM2,
    areaExtraidaM2,
    erroAbsolutoM2: comparavel
      ? Math.abs(areaExtraidaM2 - areaGabaritoM2)
      : null,
    erroPercentual: comparavel
      ? erroPercentual(areaGabaritoM2, areaExtraidaM2)
      : null,
    acabamentoGabarito,
    acabamentoExtraido,
    acabamentoConfere: acabamentoGabarito
      ? normalizarTexto(acabamentoGabarito) ===
        normalizarTexto(acabamentoExtraido ?? "")
      : null,
  };
}

/** Eixo 1: o que a IA leu da planta contra o que o profissional levantou. */
function medirErroDeLeitura(
  esperados: Ambiente[],
  extraidos: Ambiente[],
): ErroDeLeitura {
  const porNomeExtraido = indexarPorNome(extraidos);
  const nomesEsperados = new Set(
    esperados.map((ambiente) => normalizarTexto(ambiente.nome)),
  );

  const divergencias: DivergenciaDeAmbiente[] = [];
  const ambientesFaltantes: string[] = [];
  const possiveisValoresDerivados: string[] = [];

  for (const esperado of esperados) {
    const extraido = porNomeExtraido.get(normalizarTexto(esperado.nome));
    if (!extraido) {
      ambientesFaltantes.push(esperado.nome);
      continue;
    }

    if (esperado.area_m2 !== null && extraido.area_m2 === null) {
      possiveisValoresDerivados.push(esperado.nome);
    }
    divergencias.push(compararAmbiente(esperado, extraido));
  }

  const ambientesInventados: string[] = [];
  for (const ambiente of extraidos) {
    if (!nomesEsperados.has(normalizarTexto(ambiente.nome))) {
      ambientesInventados.push(ambiente.nome);
    }
  }

  const areaTotalGabaritoM2 = somarAreas(esperados);
  const areaTotalExtraidaM2 = somarAreas(extraidos);
  const comparaveis = divergencias.filter(
    (divergencia) => divergencia.acabamentoConfere !== null,
  );

  return {
    ambientesEsperados: esperados.length,
    ambientesExtraidos: extraidos.length,
    ambientesEncontrados: divergencias.length,
    ambientesFaltantes,
    ambientesInventados,
    areaTotalGabaritoM2,
    areaTotalExtraidaM2,
    erroAbsolutoAreaM2: Math.abs(areaTotalExtraidaM2 - areaTotalGabaritoM2),
    erroPercentualArea: erroPercentual(
      areaTotalGabaritoM2,
      areaTotalExtraidaM2,
    ),
    acabamentosCorretos: comparaveis.filter(
      (divergencia) => divergencia.acabamentoConfere,
    ).length,
    acabamentosComparaveis: comparaveis.length,
    possiveisValoresDerivados,
    divergencias,
  };
}

/**
 * Eixo 2: os índices do QuantIA contra os que o profissional declarou ter usado.
 *
 * Não depende da extração: é a biblioteca de materiais sendo auditada contra a
 * prática de quem faz orçamento, e roda mesmo sem PDF disponível.
 */
export function medirErroDeComposicao(
  gabarito: Gabarito,
): DivergenciaDeIndice[] {
  const { indices_do_profissional: profissional } = gabarito;

  const confrontos = [
    {
      indice: "Perda de revestimento",
      unidade: "%",
      valorQuantIA: PERDA_PADRAO_REVESTIMENTO * 100,
      valorProfissional: profissional.percentual_perda * 100,
    },
    {
      indice: MATERIAIS.ARGAMASSA_COLANTE_ACIII.material,
      unidade: "kg/m²",
      valorQuantIA: MATERIAIS.ARGAMASSA_COLANTE_ACIII.consumoPorUnidade,
      valorProfissional: profissional.consumo_argamassa_kg_m2,
    },
    {
      indice: MATERIAIS.REJUNTE.material,
      unidade: "kg/m²",
      valorQuantIA: MATERIAIS.REJUNTE.consumoPorUnidade,
      valorProfissional: profissional.consumo_rejunte_kg_m2,
    },
  ];

  return confrontos.map((confronto) => ({
    ...confronto,
    erroAbsoluto: Math.abs(
      confronto.valorQuantIA - confronto.valorProfissional,
    ),
    erroPercentual: erroPercentual(
      confronto.valorProfissional,
      confronto.valorQuantIA,
    ),
  }));
}

/**
 * Compara um projeto do dataset. Passe `null` em `ambientesExtraidos` quando a
 * extração não rodou — o eixo de composição é medido de qualquer forma.
 */
export function compararProjeto(
  gabarito: Gabarito,
  ambientesExtraidos: Ambiente[] | null,
): ComparacaoDeProjeto {
  return {
    projeto: gabarito.projeto,
    leitura: ambientesExtraidos
      ? medirErroDeLeitura(gabarito.ambientes, ambientesExtraidos)
      : null,
    composicao: medirErroDeComposicao(gabarito),
  };
}

export interface LinhaDeBase {
  projetos: number;
  /** Projetos cuja extração de fato rodou — a base real da medida de acurácia. */
  projetosMedidos: number;
  ambientesEsperados: number;
  ambientesEncontrados: number;
  ambientesFaltantes: number;
  ambientesInventados: number;
  /** Fração de 0 a 1 dos ambientes do gabarito que a IA localizou. */
  recallDeAmbientes: number | null;
  acabamentosCorretos: number;
  acabamentosComparaveis: number;
  taxaDeAcertoDeAcabamento: number | null;
  areaTotalGabaritoM2: number;
  areaTotalExtraidaM2: number;
  erroPercentualAreaAgregado: number | null;
  /** Média dos erros percentuais absolutos por projeto — não se cancela entre projetos. */
  erroPercentualAreaMedioAbsoluto: number | null;
  possiveisValoresDerivados: number;
}

function razao(numerador: number, denominador: number): number | null {
  return denominador === 0 ? null : numerador / denominador;
}

function media(valores: number[]): number | null {
  if (valores.length === 0) return null;
  return valores.reduce((total, valor) => total + valor, 0) / valores.length;
}

/**
 * Agrega os projetos numa única linha de base — o número de acurácia de hoje,
 * a ser publicado na issue #70 antes de qualquer melhoria.
 *
 * O erro agregado e o erro médio absoluto aparecem lado a lado de propósito: no
 * agregado, um projeto lido a mais cancela outro lido a menos, e o conjunto
 * parece mais preciso do que é.
 */
export function resumirLinhaDeBase(
  comparacoes: ComparacaoDeProjeto[],
): LinhaDeBase {
  // Só projetos efetivamente extraídos entram na conta: incluir os não medidos
  // como zeros afundaria a acurácia com projetos que ninguém tentou ler.
  const leituras = comparacoes
    .map((comparacao) => comparacao.leitura)
    .filter((leitura): leitura is ErroDeLeitura => leitura !== null);
  const total = (valor: (leitura: ErroDeLeitura) => number) =>
    leituras.reduce((soma, leitura) => soma + valor(leitura), 0);

  const ambientesEsperados = total((l) => l.ambientesEsperados);
  const ambientesEncontrados = total((l) => l.ambientesEncontrados);
  const acabamentosCorretos = total((l) => l.acabamentosCorretos);
  const acabamentosComparaveis = total((l) => l.acabamentosComparaveis);
  const areaTotalGabaritoM2 = total((l) => l.areaTotalGabaritoM2);
  const areaTotalExtraidaM2 = total((l) => l.areaTotalExtraidaM2);

  return {
    projetos: comparacoes.length,
    projetosMedidos: leituras.length,
    ambientesEsperados,
    ambientesEncontrados,
    ambientesFaltantes: total((l) => l.ambientesFaltantes.length),
    ambientesInventados: total((l) => l.ambientesInventados.length),
    recallDeAmbientes: razao(ambientesEncontrados, ambientesEsperados),
    acabamentosCorretos,
    acabamentosComparaveis,
    taxaDeAcertoDeAcabamento: razao(
      acabamentosCorretos,
      acabamentosComparaveis,
    ),
    areaTotalGabaritoM2,
    areaTotalExtraidaM2,
    erroPercentualAreaAgregado: erroPercentual(
      areaTotalGabaritoM2,
      areaTotalExtraidaM2,
    ),
    erroPercentualAreaMedioAbsoluto: media(
      leituras
        .map((leitura) => leitura.erroPercentualArea)
        .filter((erro): erro is number => erro !== null)
        .map(Math.abs),
    ),
    possiveisValoresDerivados: total((l) => l.possiveisValoresDerivados.length),
  };
}
