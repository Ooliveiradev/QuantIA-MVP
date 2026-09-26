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
import {
  CODIGOS_PREMISSA_ESTRUTURAL,
  obterParametroEstrutural,
} from "@/lib/calculator/premissas-estrutura";

export interface AmbienteLaje {
  nome: string;
  area_m2: number;
  pagina_origem?: number | null;
  confianca?: NivelConfianca;
}

export interface OpcoesLajeTrelicada {
  /** Área de laje informada e confirmada pelo usuário, em m². */
  areaLajeConfirmadaM2?: number;
  /** Hipótese inicial de espessura da capa em metros: 0,05 m. */
  espessuraCapaM?: number;
  /** Hipótese inicial de consumo de malha Q-61: 0,97 kg/m². */
  consumoMalhaKgM2?: number;
  /** Margem de perda configurável para vigotas/EPS. */
  margemPerdaLaje?: number;
  /** Margem de perda configurável para concreto da capa. */
  margemPerdaConcretoCapa?: number;
  /** Margem de perda configurável para malha de aço soldada. */
  margemPerdaMalha?: number;
  /** Margem de perda global customizada (ex: 0.05 para 5%). */
  margemPerdaGlobal?: number;
  /** Total de ambientes informados no projeto. */
  totalDeAmbientes?: number;
  /** Modo de cálculo: "compra_canteiro" inclui perdas; "sinapi_oficial" usa quantidade de projeto. */
  modoCalculo?: ModoCalculo;
  /** Força geração de itens zerados caso não haja ambientes informados. */
  exigirItensZeradosSeVazio?: boolean;
  /** Filtro de resolução temporal e parâmetros próprios (Issue #85). */
  filtroResolucao?: FiltroResolucaoComposicao;
}

/** Hipótese inicial da capa de concreto: 5 cm. */
export const ESPESSURA_PADRAO_CAPA_LAJE_M = 0.05;

/** Hipótese inicial de malha soldada Q-61: 0,97 kg/m². */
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
  return paginas;
}

/**
 * Determina o nível de confiança conjunto a partir dos ambientes participantes.
 */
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
    confianca: "baixa",
  };
}

/**
 * Motor determinístico de Dimensionamento de Lajes Pré-Moldadas Treliçadas:
 * - Vigotas treliçadas e enchimento em EPS/Cerâmica H=12cm (m²).
 * - Concreto para capa de solidarização (m³).
 * - Malha de aço soldada Q-61 (kg).
 *
 * Os três itens são componentes separados de uma premissa configurável;
 * nenhum recebe o código de um serviço SINAPI completo.
 * Espessura, consumo e perdas são hipóteses configuráveis.
 */
export function calcularLajeTrelicada(
  ambientes: readonly AmbienteLaje[],
  opcoes?: OpcoesLajeTrelicada,
): ItemCalculo[] {
  const matLaje = MATERIAIS.LAJE_TRELICADA_EPS;
  const matConcretoCapa = MATERIAIS.CONCRETO_CAPA_LAJE_FCK25;
  const matMalha = MATERIAIS.MALHA_ACO_SOLDA_Q61;
  const modoCalculo = opcoes?.modoCalculo ?? "compra_canteiro";
  if (opcoes?.areaLajeConfirmadaM2 !== undefined &&
      (!Number.isFinite(opcoes.areaLajeConfirmadaM2) || opcoes.areaLajeConfirmadaM2 <= 0)) {
    throw new RangeError("A área de laje confirmada deve ser positiva e finita.");
  }

  if (ambientes.length === 0 && opcoes?.areaLajeConfirmadaM2 === undefined) {
    if (opcoes?.exigirItensZeradosSeVazio) {
      const msg =
        (opcoes?.totalDeAmbientes ?? 0) === 0
          ? "Nenhum ambiente informado no projeto para dimensionamento paramétrico de laje."
          : "Nenhum ambiente com área informada para dimensionamento paramétrico de laje.";
      return [
        criarItemVazioLaje(matLaje, CODIGOS_PREMISSA_ESTRUTURAL.laje, modoCalculo, msg),
        criarItemVazioLaje(matConcretoCapa, CODIGOS_PREMISSA_ESTRUTURAL.concretoCapa, modoCalculo, msg),
        criarItemVazioLaje(matMalha, CODIGOS_PREMISSA_ESTRUTURAL.malhaQ61, modoCalculo, msg),
      ];
    }
    return [];
  }

  const ambientesValidos = ambientes.filter(
    (a) => Number.isFinite(a.area_m2) && a.area_m2 > 0,
  );

  const areaInformadaPeloUsuario = opcoes?.areaLajeConfirmadaM2 !== undefined;
  const nomesAmbientes = areaInformadaPeloUsuario ? [] : ambientes.map((a) => a.nome);
  const paginas = areaInformadaPeloUsuario ? [] : extrairPaginasAmbientes(ambientes);
  const confianca: NivelConfianca = "baixa";

  const premLaje = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.laje);
  const premConcreto = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.concretoCapa);
  const premMalha = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.malhaQ61);

  const espessuraCapa =
    typeof opcoes?.espessuraCapaM === "number" && Number.isFinite(opcoes.espessuraCapaM) && opcoes.espessuraCapaM > 0
      ? opcoes.espessuraCapaM
      : premConcreto.coeficienteConsumo ?? ESPESSURA_PADRAO_CAPA_LAJE_M;

  const consumoMalha =
    typeof opcoes?.consumoMalhaKgM2 === "number" && Number.isFinite(opcoes.consumoMalhaKgM2) && opcoes.consumoMalhaKgM2 > 0
      ? opcoes.consumoMalhaKgM2
      : premMalha.coeficienteConsumo ?? CONSUMO_PADRAO_MALHA_Q61_KG_M2;

  // 1. Área Total de Laje (m²)
  const areaLajeProjeto = arredondar2Casas(
    opcoes?.areaLajeConfirmadaM2 ??
      ambientesValidos.reduce((acc, a) => acc + a.area_m2, 0),
  );
  const areaKitProjeto = arredondar2Casas(areaLajeProjeto * (premLaje.coeficienteConsumo ?? 1));

  const perdaLajeEfetiva =
    opcoes?.margemPerdaLaje ?? premLaje.margemPerda ??
    opcoes?.margemPerdaGlobal ?? matLaje.perdaPadrao;
  const percPerdaLaje = arredondar2Casas(perdaLajeEfetiva * 100);

  const areaLajeCompra = arredondar2Casas(
    areaKitProjeto * (1 + perdaLajeEfetiva),
  );
  const qtdLaje =
    modoCalculo === "sinapi_oficial" ? areaKitProjeto : areaLajeCompra;

  // 2. Concreto Usinado Fck 25 MPa para Capa de Solidarização (m³)
  const volConcretoProjeto = arredondar2Casas(areaLajeProjeto * espessuraCapa);

  const perdaConcretoEfetiva =
    opcoes?.margemPerdaConcretoCapa ?? premConcreto.margemPerda ??
    opcoes?.margemPerdaGlobal ?? matConcretoCapa.perdaPadrao;
  const percPerdaConcreto = arredondar2Casas(perdaConcretoEfetiva * 100);

  const volConcretoCompra = arredondar2Casas(
    volConcretoProjeto * (1 + perdaConcretoEfetiva),
  );
  const qtdConcreto =
    modoCalculo === "sinapi_oficial" ? volConcretoProjeto : volConcretoCompra;

  // 3. Malha de Aço Soldada Q-61 para Armadura de Distribuição (kg)
  const pesoMalhaProjeto = arredondar2Casas(areaLajeProjeto * consumoMalha);

  const perdaMalhaEfetiva =
    opcoes?.margemPerdaMalha ?? premMalha.margemPerda ??
    opcoes?.margemPerdaGlobal ?? matMalha.perdaPadrao;
  const percPerdaMalha = arredondar2Casas(perdaMalhaEfetiva * 100);

  const pesoMalhaCompra = arredondar2Casas(
    pesoMalhaProjeto * (1 + perdaMalhaEfetiva),
  );
  const qtdMalha =
    modoCalculo === "sinapi_oficial" ? pesoMalhaProjeto : pesoMalhaCompra;

  // Textos de Memória de Cálculo Auditáveis
  const detalheModoLaje =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(areaLajeProjeto)}m². `
      : `+ ${formatarNumeroPtBr(percPerdaLaje, 0)}% de perda assumida (ajustes e quebras) = ${formatarNumeroPtBr(areaLajeCompra)}m² de laje pré-moldada. `;

  const textoLaje =
    `Laje pré-moldada unidirecional com vigotas treliçadas e enchimento em EPS/cerâmica H=12cm (${areaInformadaPeloUsuario ? "área confirmada pelo usuário" : `hipótese para ${ambientesValidos.length} ambientes`}; área coberta = ${formatarNumeroPtBr(areaLajeProjeto)}m²). ` +
    detalheModoLaje +
    `Estimativa preliminar. Fonte da hipótese: ${matLaje.fonte}.`;

  const detalheModoConcreto =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(volConcretoProjeto)}m³. `
      : `+ ${formatarNumeroPtBr(percPerdaConcreto, 0)}% de perda assumida = ${formatarNumeroPtBr(volConcretoCompra)}m³ de concreto usinado bombeável. `;

  const textoConcreto =
    `Concreto usinado Fck 25 MPa bombeado para capa de laje (${formatarNumeroPtBr(espessuraCapa * 100, 0)}cm de espessura sobre ${formatarNumeroPtBr(areaLajeProjeto)}m² de laje) = ${formatarNumeroPtBr(volConcretoProjeto)}m³. ` +
    detalheModoConcreto +
    `Estimativa preliminar. Fonte da hipótese: ${matConcretoCapa.fonte}.`;

  const detalheModoMalha =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(pesoMalhaProjeto)}kg. `
      : `+ ${formatarNumeroPtBr(percPerdaMalha, 0)}% de perda assumida (transpasse e recortes) = ${formatarNumeroPtBr(pesoMalhaCompra)}kg de malha de aço soldada. `;

  const textoMalha =
    `Armadura de distribuição em tela/malha de aço soldada Q-61 (${formatarNumeroPtBr(consumoMalha, 2)} kg/m² sobre ${formatarNumeroPtBr(areaLajeProjeto)}m² de laje) = ${formatarNumeroPtBr(pesoMalhaProjeto)}kg. ` +
    detalheModoMalha +
    `Estimativa preliminar. Fonte da hipótese: ${matMalha.fonte}.`;

  // Item 1: Laje Pré-Moldada Treliçada (m²)
  const itemLaje: ItemCalculo = {
    material: matLaje.material,
    unidade: matLaje.unidade,
    quantidade: qtdLaje,
    quantidadeProjeto: areaKitProjeto,
    quantidadeCompra: areaLajeCompra,
    modoCalculo,
    memoria: textoLaje,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: opcoes?.areaLajeConfirmadaM2 !== undefined ? "informado_usuario" : "derivado",
      },
      grandezaBase: areaKitProjeto,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaLaje,
      grandezaComPerda: qtdLaje,
      quantidadeProjeto: areaKitProjeto,
      quantidadeCompra: areaLajeCompra,
      modoCalculo,
      composicao: {
        fonte: premLaje.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.laje,
        descricao: premLaje.descricaoCustomizada ?? matLaje.material,
        consumoPorUnidade: premLaje.coeficienteConsumo ?? 1,
        unidadeConsumo: "m²",
        dataVigencia: matLaje.dataAtualizacao,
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
        classeDado: opcoes?.areaLajeConfirmadaM2 !== undefined ? "informado_usuario" : "derivado",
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
        fonte: premConcreto.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.concretoCapa,
        descricao: premConcreto.descricaoCustomizada ?? matConcretoCapa.material,
        consumoPorUnidade: espessuraCapa,
        unidadeConsumo: "m³",
        dataVigencia: matConcretoCapa.dataAtualizacao,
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
        classeDado: opcoes?.areaLajeConfirmadaM2 !== undefined ? "informado_usuario" : "derivado",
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
        fonte: premMalha.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.malhaQ61,
        descricao: premMalha.descricaoCustomizada ?? matMalha.material,
        consumoPorUnidade: consumoMalha,
        unidadeConsumo: "kg",
        dataVigencia: matMalha.dataAtualizacao,
      },
      textoFormatado: textoMalha,
    },
    confianca,
  };

  return [itemLaje, itemConcretoCapa, itemMalha];
}
