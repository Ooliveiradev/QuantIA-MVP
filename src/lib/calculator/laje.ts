import type {
  ItemCalculo,
  ModoCalculo,
} from "@/types/calculo";
import type { NivelConfianca } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { FiltroResolucaoComposicao } from "@/types/composicao";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import { arredondar2Casas } from "@/lib/quantificador/geometria";
import { resolverComposicao } from "@/lib/composicoes/resolvedor";

export interface AmbienteLaje {
  nome: string;
  area_m2: number;
  pagina_origem?: number | null;
  confianca?: NivelConfianca;
}

export interface OpcoesLajeTrelicada {
  /** Espessura da capa de solidarização de concreto em metros (default: 0.05m = 5cm - NBR 14859-1 / SINAPI 92760). */
  espessuraCapaM?: number;
  /** Consumo de armadura de distribuição em malha soldada Q-61 em kg/m² (default: 0.97 kg/m² - SINAPI 92761 / TCPO). */
  consumoMalhaKgM2?: number;
  /** Margem de perda customizada para vigotas/EPS (ex: 0.05 para 5% TCPO). */
  margemPerdaLaje?: number;
  /** Margem de perda customizada para concreto usinado da capa (ex: 0.05 para 5% TCPO). */
  margemPerdaConcretoCapa?: number;
  /** Margem de perda customizada para malha de aço soldada (ex: 0.10 para 10% TCPO). */
  margemPerdaMalha?: number;
  /** Margem de perda global customizada (ex: 0.05 para 5%). */
  margemPerdaGlobal?: number;
  /** Total de ambientes informados no projeto. */
  totalDeAmbientes?: number;
  /** Modo de cálculo: "compra_canteiro" (com perdas TCPO) ou "sinapi_oficial" (perda 0%). */
  modoCalculo?: ModoCalculo;
  /** Força geração de itens zerados caso não haja ambientes informados. */
  exigirItensZeradosSeVazio?: boolean;
  /** Filtro de resolução temporal e parâmetros próprios (Issue #85). */
  filtroResolucao?: FiltroResolucaoComposicao;
}

/** Espessura normativa padrão da capa de concreto de solidarização: 5cm (0.05m) segundo NBR 14859-1 / SINAPI 92760. */
export const ESPESSURA_PADRAO_CAPA_LAJE_M = 0.05;

/** Consumo normativo padrão de malha soldada de distribuição Q-61 (CA-60 3,4mm 15x15cm): 0.97 kg/m² (SINAPI 92761 / TCPO PINI). */
export const CONSUMO_PADRAO_MALHA_Q61_KG_M2 = 0.97;

/**
 * Extrai as páginas de origem dos ambientes para rastreabilidade auditável.
 */
function extrairPaginasAmbientes(
  ambientes: readonly AmbienteLaje[],
): number[] {
  const paginas = Array.from(
    new Set(
      ambientes
        .map((a) => a.pagina_origem)
        .filter(
          (p): p is number => typeof p === "number" && Number.isFinite(p),
        ),
    ),
  ).sort((a, b) => a - b);
  return paginas.length > 0 ? paginas : [1];
}

/**
 * Determina o nível de confiança conjunto a partir dos ambientes participantes.
 */
function combinarConfiancasAmbientes(
  ambientes: readonly AmbienteLaje[],
): NivelConfianca {
  if (ambientes.some((a) => a.confianca === "baixa")) return "baixa";
  if (ambientes.some((a) => a.confianca === "media")) return "media";
  return "alta";
}

/**
 * Constrói item de cálculo vazio para casos sem ambientes informados.
 */
function criarItemVazioLaje(
  material: Material,
  codigoSinapi: string,
  modoCalculo: ModoCalculo,
  mensagem: string,
): ItemCalculo {
  return {
    material: material.material,
    unidade: material.unidade,
    quantidade: 0,
    quantidadeProjeto: 0,
    quantidadeCompra: 0,
    modoCalculo,
    memoria: mensagem,
    memoriaEstruturada: {
      origem: {
        ambientes: [],
        paginas: [],
        classeDado: "derivado",
      },
      grandezaBase: 0,
      unidadeBase: material.unidade,
      perdaAplicadaPercentual: 0,
      grandezaComPerda: 0,
      quantidadeProjeto: 0,
      quantidadeCompra: 0,
      modoCalculo,
      composicao: {
        fonte: material.fonte,
        codigo: codigoSinapi,
        descricao: material.material,
        consumoPorUnidade: material.consumoPorUnidade,
        unidadeConsumo: material.unidade,
        dataVigencia: material.dataAtualizacao,
      },
      textoFormatado: mensagem,
    },
    confianca: "alta",
  };
}

/**
 * Motor determinístico de Dimensionamento de Lajes Pré-Moldadas Treliçadas:
 * - Laje Pré-Moldada Unidirecional com Vigotas Treliçadas e Enchimento em EPS/Cerâmica H=12cm (m² - SINAPI 92760).
 * - Concreto Usinado Fck 25 MPa Bombeado para Capa de Solidarização esp. 5cm (m³ - SINAPI 92722 e 92760).
 * - Armadura de Distribuição em Malha de Aço Soldada Q-61 (kg - SINAPI 92761).
 *
 * Referências normativas:
 * - Caixa/SINAPI 92760: Laje pré-moldada unidirecional com vigotas treliçadas e lajotas/EPS H=12cm (m²).
 * - Caixa/SINAPI 92761: Armadura de distribuição em malha de aço soldada Q-61 para capa de laje treliçada (kg).
 * - NBR 14859-1: Lajes pré-fabricadas de concreto - Parte 1: Vigotas, lajotas e lajes.
 * - NBR 6118: Projeto de estruturas de concreto - Procedimento.
 * - TCPO PINI: Perdas recomendadas de 5% para sistema pré-moldado e concreto, e 10% para malha de aço soldada (cortes e emendas).
 */
export function calcularLajeTrelicada(
  ambientes: readonly AmbienteLaje[],
  opcoes?: OpcoesLajeTrelicada,
): ItemCalculo[] {
  const matLaje = MATERIAIS.LAJE_TRELICADA_EPS;
  const matConcretoCapa = MATERIAIS.CONCRETO_CAPA_LAJE_FCK25;
  const matMalha = MATERIAIS.MALHA_ACO_SOLDA_Q61;
  const modoCalculo = opcoes?.modoCalculo ?? "compra_canteiro";

  if (ambientes.length === 0) {
    if (opcoes?.exigirItensZeradosSeVazio) {
      const msg =
        (opcoes?.totalDeAmbientes ?? 0) === 0
          ? "Nenhum ambiente informado no projeto para dimensionamento paramétrico de laje."
          : "Nenhum ambiente com área informada para dimensionamento paramétrico de laje.";
      return [
        criarItemVazioLaje(matLaje, "92760", modoCalculo, msg),
        criarItemVazioLaje(matConcretoCapa, "92760", modoCalculo, msg),
        criarItemVazioLaje(matMalha, "92761", modoCalculo, msg),
      ];
    }
    return [];
  }

  const ambientesValidos = ambientes.filter(
    (a) => Number.isFinite(a.area_m2) && a.area_m2 > 0,
  );

  const nomesAmbientes = ambientes.map((a) => a.nome);
  const paginas = extrairPaginasAmbientes(ambientes);
  const confianca = combinarConfiancasAmbientes(ambientes);

  const espessuraCapa =
    typeof opcoes?.espessuraCapaM === "number" && opcoes.espessuraCapaM > 0
      ? opcoes.espessuraCapaM
      : ESPESSURA_PADRAO_CAPA_LAJE_M;

  const consumoMalha =
    typeof opcoes?.consumoMalhaKgM2 === "number" && opcoes.consumoMalhaKgM2 > 0
      ? opcoes.consumoMalhaKgM2
      : CONSUMO_PADRAO_MALHA_Q61_KG_M2;

  // 1. Área Total de Laje (m²)
  const areaLajeProjeto = arredondar2Casas(
    ambientesValidos.reduce((acc, a) => acc + a.area_m2, 0),
  );

  const perdaLajeEfetiva =
    opcoes?.margemPerdaLaje !== undefined
      ? opcoes.margemPerdaLaje
      : opcoes?.margemPerdaGlobal !== undefined
        ? opcoes.margemPerdaGlobal
        : matLaje.perdaPadrao; // 0.05 (5% TCPO)
  const percPerdaLaje = arredondar2Casas(perdaLajeEfetiva * 100);

  const areaLajeCompra = arredondar2Casas(
    areaLajeProjeto * (1 + perdaLajeEfetiva),
  );
  const qtdLaje =
    modoCalculo === "sinapi_oficial" ? areaLajeProjeto : areaLajeCompra;

  // 2. Concreto Usinado Fck 25 MPa para Capa de Solidarização (m³)
  const volConcretoProjeto = arredondar2Casas(areaLajeProjeto * espessuraCapa);

  const perdaConcretoEfetiva =
    opcoes?.margemPerdaConcretoCapa !== undefined
      ? opcoes.margemPerdaConcretoCapa
      : opcoes?.margemPerdaGlobal !== undefined
        ? opcoes.margemPerdaGlobal
        : matConcretoCapa.perdaPadrao; // 0.05 (5% TCPO)
  const percPerdaConcreto = arredondar2Casas(perdaConcretoEfetiva * 100);

  const volConcretoCompra = arredondar2Casas(
    volConcretoProjeto * (1 + perdaConcretoEfetiva),
  );
  const qtdConcreto =
    modoCalculo === "sinapi_oficial" ? volConcretoProjeto : volConcretoCompra;

  // 3. Malha de Aço Soldada Q-61 para Armadura de Distribuição (kg)
  const pesoMalhaProjeto = arredondar2Casas(areaLajeProjeto * consumoMalha);

  const perdaMalhaEfetiva =
    opcoes?.margemPerdaMalha !== undefined
      ? opcoes.margemPerdaMalha
      : opcoes?.margemPerdaGlobal !== undefined
        ? opcoes.margemPerdaGlobal
        : matMalha.perdaPadrao; // 0.10 (10% TCPO)
  const percPerdaMalha = arredondar2Casas(perdaMalhaEfetiva * 100);

  const pesoMalhaCompra = arredondar2Casas(
    pesoMalhaProjeto * (1 + perdaMalhaEfetiva),
  );
  const qtdMalha =
    modoCalculo === "sinapi_oficial" ? pesoMalhaProjeto : pesoMalhaCompra;

  // Resolução temporal das composições SINAPI (Issue #85)
  const compLajeResolvida = resolverComposicao(
    "92760",
    opcoes?.filtroResolucao,
  );
  const compConcretoResolvida = resolverComposicao(
    "92722",
    opcoes?.filtroResolucao,
  );
  const compMalhaResolvida = resolverComposicao(
    "92761",
    opcoes?.filtroResolucao,
  );

  // Textos de Memória de Cálculo Auditáveis
  const detalheModoLaje =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(areaLajeProjeto)}m². `
      : `+ ${formatarNumeroPtBr(percPerdaLaje, 0)}% de perda canteiro TCPO (ajustes e quebras) = ${formatarNumeroPtBr(areaLajeCompra)}m² de laje pré-moldada. `;

  const textoLaje =
    `Laje pré-moldada unidirecional com vigotas treliçadas e enchimento em EPS/cerâmica H=12cm para ${ambientesValidos.length} ambientes (área coberta = ${formatarNumeroPtBr(areaLajeProjeto)}m²). ` +
    detalheModoLaje +
    `NBR 14859-1 / TCPO PINI. Fonte do índice: ${matLaje.fonte} (atualizado em ${matLaje.dataAtualizacao}).`;

  const detalheModoConcreto =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(volConcretoProjeto)}m³. `
      : `+ ${formatarNumeroPtBr(percPerdaConcreto, 0)}% de perda TCPO canteiro = ${formatarNumeroPtBr(volConcretoCompra)}m³ de concreto usinado bombeável. `;

  const textoConcreto =
    `Concreto usinado Fck 25 MPa bombeado para capa de laje (${formatarNumeroPtBr(espessuraCapa * 100, 0)}cm de espessura sobre ${formatarNumeroPtBr(areaLajeProjeto)}m² de laje) = ${formatarNumeroPtBr(volConcretoProjeto)}m³. ` +
    detalheModoConcreto +
    `NBR 14859-1 / NBR 6118. Fonte do índice: ${matConcretoCapa.fonte} (atualizado em ${matConcretoCapa.dataAtualizacao}).`;

  const detalheModoMalha =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(pesoMalhaProjeto)}kg. `
      : `+ ${formatarNumeroPtBr(percPerdaMalha, 0)}% de perda canteiro TCPO (transpasse e recortes) = ${formatarNumeroPtBr(pesoMalhaCompra)}kg de malha de aço soldada. `;

  const textoMalha =
    `Armadura de distribuição em tela/malha de aço soldada Q-61 (${formatarNumeroPtBr(consumoMalha, 2)} kg/m² sobre ${formatarNumeroPtBr(areaLajeProjeto)}m² de laje) = ${formatarNumeroPtBr(pesoMalhaProjeto)}kg. ` +
    detalheModoMalha +
    `NBR 14859-1 / TCPO PINI. Fonte do índice: ${matMalha.fonte} (atualizado em ${matMalha.dataAtualizacao}).`;

  // Item 1: Laje Pré-Moldada Treliçada (m²)
  const itemLaje: ItemCalculo = {
    material: matLaje.material,
    unidade: matLaje.unidade,
    quantidade: qtdLaje,
    quantidadeProjeto: areaLajeProjeto,
    quantidadeCompra: areaLajeCompra,
    modoCalculo,
    memoria: textoLaje,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: areaLajeProjeto,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaLaje,
      grandezaComPerda: qtdLaje,
      quantidadeProjeto: areaLajeProjeto,
      quantidadeCompra: areaLajeCompra,
      modoCalculo,
      composicao: {
        fonte:
          compLajeResolvida?.procedenciaExplicativa ?? matLaje.fonte,
        codigo: "92760",
        descricao:
          compLajeResolvida?.composicao.descricao ?? matLaje.material,
        consumoPorUnidade: 1,
        unidadeConsumo: "m²",
        dataVigencia:
          compLajeResolvida?.dataVigenciaUtilizada ??
          matLaje.dataAtualizacao,
      },
      textoFormatado: textoLaje,
    },
    confianca,
  };

  // Item 2: Concreto Usinado para Capa de Laje (m³)
  const itemConcretoCapa: ItemCalculo = {
    material: matConcretoCapa.material,
    unidade: matConcretoCapa.unidade,
    quantidade: qtdConcreto,
    quantidadeProjeto: volConcretoProjeto,
    quantidadeCompra: volConcretoCompra,
    modoCalculo,
    memoria: textoConcreto,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: volConcretoProjeto,
      unidadeBase: "m³",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaConcreto,
      grandezaComPerda: qtdConcreto,
      quantidadeProjeto: volConcretoProjeto,
      quantidadeCompra: volConcretoCompra,
      modoCalculo,
      composicao: {
        fonte:
          compConcretoResolvida?.procedenciaExplicativa ?? matConcretoCapa.fonte,
        codigo: "92722",
        descricao:
          compConcretoResolvida?.composicao.descricao ?? matConcretoCapa.material,
        consumoPorUnidade: espessuraCapa,
        unidadeConsumo: "m³",
        dataVigencia:
          compConcretoResolvida?.dataVigenciaUtilizada ??
          matConcretoCapa.dataAtualizacao,
      },
      textoFormatado: textoConcreto,
    },
    confianca,
  };

  // Item 3: Malha de Aço Soldada Q-61 (kg)
  const itemMalha: ItemCalculo = {
    material: matMalha.material,
    unidade: matMalha.unidade,
    quantidade: qtdMalha,
    quantidadeProjeto: pesoMalhaProjeto,
    quantidadeCompra: pesoMalhaCompra,
    modoCalculo,
    memoria: textoMalha,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: pesoMalhaProjeto,
      unidadeBase: "kg",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaMalha,
      grandezaComPerda: qtdMalha,
      quantidadeProjeto: pesoMalhaProjeto,
      quantidadeCompra: pesoMalhaCompra,
      modoCalculo,
      composicao: {
        fonte:
          compMalhaResolvida?.procedenciaExplicativa ?? matMalha.fonte,
        codigo: "92761",
        descricao:
          compMalhaResolvida?.composicao.descricao ?? matMalha.material,
        consumoPorUnidade: 1,
        unidadeConsumo: "kg",
        dataVigencia:
          compMalhaResolvida?.dataVigenciaUtilizada ??
          matMalha.dataAtualizacao,
      },
      textoFormatado: textoMalha,
    },
    confianca,
  };

  return [itemLaje, itemConcretoCapa, itemMalha];
}
