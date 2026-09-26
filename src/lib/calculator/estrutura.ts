import type {
  ItemCalculo,
  ModoCalculo,
} from "@/types/calculo";
import type { Esquadria, NivelConfianca } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { FiltroResolucaoComposicao } from "@/types/composicao";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import {
  arredondar2Casas,
  arredondar4Casas,
  estimarPerimetroBruto,
} from "@/lib/quantificador/geometria";
import {
  CODIGOS_PREMISSA_ESTRUTURAL,
  obterParametroEstrutural,
} from "@/lib/calculator/premissas-estrutura";

export interface SecaoElementoEstrutural {
  /** Largura da seção em metros (ex: 0.14m = 14cm). */
  larguraM: number;
  /** Altura da seção em metros (ex: 0.20m = 20cm). */
  alturaM: number;
}

export interface AmbienteEstrutura {
  nome: string;
  area_m2: number;
  pavimento?: string | null;
  pagina_origem?: number | null;
  confianca?: NivelConfianca;
}

export interface OpcoesEstruturaParametrica {
  /** Seção transversal das vigas de respaldo e cintamento (default: 14x20cm). */
  secaoViga?: SecaoElementoEstrutural;
  /** Seção transversal dos pilares de amarração (default: 14x20cm). */
  secaoPilar?: SecaoElementoEstrutural;
  /** Quantidade personalizada de pilares de amarração (sobrescreve estimativa paramétrica). */
  quantidadePilaresCustom?: number;
  /** Hipótese inicial de aço CA-50 em kg/m³ de concreto; deve ser validada pelo projeto. */
  taxaAcoCA50KgM3?: number;
  /** Hipótese inicial de aço CA-60 em kg/m³ de concreto; deve ser validada pelo projeto. */
  taxaAcoCA60KgM3?: number;
  /** Margem de perda de aço configurável (ex: 0,10 para 10%). */
  margemPerdaAco?: number;
  /** Margem de perda de fôrmas configurável (ex: 0,10 para 10%). */
  margemPerdaFormas?: number;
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
  /** Volume lido da prancha estrutural; prevalece sobre o volume geométrico na taxa de aço. */
  volumeConcretoReferenciaM3?: number;
}

/**
 * Seção hipotética inicial para vigas de respaldo/cintamento: 14x20cm.
 */
export const SECAO_PADRAO_VIGA: SecaoElementoEstrutural = {
  larguraM: 0.14,
  alturaM: 0.2,
};

/**
 * Seção hipotética inicial para pilares de amarração: 14x20cm.
 */
export const SECAO_PADRAO_PILAR: SecaoElementoEstrutural = {
  larguraM: 0.14,
  alturaM: 0.2,
};

/** Hipótese inicial de aço CA-50: 70 kg/m³ de concreto. */
export const TAXA_PADRAO_ACO_CA50_KG_M3 = 70;

/** Hipótese inicial de aço CA-60: 20 kg/m³ de concreto. */
export const TAXA_PADRAO_ACO_CA60_KG_M3 = 20;

/** Soma das duas hipóteses iniciais de aço: 90 kg/m³ de concreto. */
export const TAXA_PADRAO_ACO_TOTAL_KG_M3 = 90;

/**
 * Extrai as páginas de origem dos ambientes para rastreabilidade auditável.
 */
function extrairPaginasAmbientes(
  ambientes: readonly AmbienteEstrutura[],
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
export interface DetalheVigasCintamento {
  comprimentoTotalM: number;
  perimetroExternoM: number;
  paredesInternasM: number;
  somaPerimetrosAmbientesM: number;
}

function agruparPorPavimento(ambientes: readonly AmbienteEstrutura[]) {
  const grupos = new Map<string, AmbienteEstrutura[]>();
  for (const ambiente of ambientes) {
    const chave = ambiente.pavimento?.trim().toLocaleLowerCase("pt-BR") || "pavimento-unico";
    const grupo = grupos.get(chave) ?? [];
    grupo.push(ambiente);
    grupos.set(chave, grupo);
  }
  return [...grupos.values()];
}

/**
 * Estima o comprimento linear total de vigas de respaldo e cintamento (m linear):
 * Aplica dedução topológica de paredes internas compartilhadas:
 * - Em acabamentos (reboco/pintura), ambas as faces recebem acabamento (\sum P_i).
 * - Para vigas estruturais de concreto no respaldo, existe apenas UMA viga sobre a parede divisória.
 *
 * Fórmulas:
 * - P_externo = 4 * sqrt(\sum A_i) (perímetro do envelope externo da edificação)
 * - L_internas = max(0, (\sum P_i - P_externo) / 2) (paredes internas compartilhadas contadas 1 única vez)
 * - L_vigas = P_externo + L_internas
 */
export function estimarComprimentoVigasCintamento(
  ambientes: readonly AmbienteEstrutura[],
): DetalheVigasCintamento {
  const parcelas = agruparPorPavimento(ambientes).map(
    estimarComprimentoVigasPorPavimento,
  );
  return {
    comprimentoTotalM: arredondar2Casas(parcelas.reduce((s, p) => s + p.comprimentoTotalM, 0)),
    perimetroExternoM: arredondar2Casas(parcelas.reduce((s, p) => s + p.perimetroExternoM, 0)),
    paredesInternasM: arredondar2Casas(parcelas.reduce((s, p) => s + p.paredesInternasM, 0)),
    somaPerimetrosAmbientesM: arredondar2Casas(parcelas.reduce((s, p) => s + p.somaPerimetrosAmbientesM, 0)),
  };
}

function estimarComprimentoVigasPorPavimento(
  ambientes: readonly AmbienteEstrutura[],
): DetalheVigasCintamento {
  const ambientesValidos = ambientes.filter(
    (a) => Number.isFinite(a.area_m2) && a.area_m2 > 0,
  );
  if (ambientesValidos.length === 0) {
    return {
      comprimentoTotalM: 0,
      perimetroExternoM: 0,
      paredesInternasM: 0,
      somaPerimetrosAmbientesM: 0,
    };
  }

  const somaPerimetros = arredondar2Casas(
    ambientesValidos.reduce(
      (acc, amb) => acc + estimarPerimetroBruto(amb.area_m2),
      0,
    ),
  );

  if (ambientesValidos.length === 1) {
    return {
      comprimentoTotalM: somaPerimetros,
      perimetroExternoM: somaPerimetros,
      paredesInternasM: 0,
      somaPerimetrosAmbientesM: somaPerimetros,
    };
  }

  const areaTotal = ambientesValidos.reduce(
    (acc, amb) => acc + amb.area_m2,
    0,
  );
  const perimetroExterno = estimarPerimetroBruto(areaTotal);
  const paredesInternas = arredondar2Casas(
    Math.max(0, (somaPerimetros - perimetroExterno) / 2),
  );
  const comprimentoTotal = arredondar2Casas(perimetroExterno + paredesInternas);

  return {
    comprimentoTotalM: comprimentoTotal,
    perimetroExternoM: perimetroExterno,
    paredesInternasM: paredesInternas,
    somaPerimetrosAmbientesM: somaPerimetros,
  };
}

/**
 * Estima a quantidade de pilares de amarração (un):
 * Hipótese geométrica simplificada para cantos e encontros de paredes.
 * Para 1 cômodo: 4 cantos.
 * Para n cômodos contíguos: 4 cantos perimetrais + 2 cantos/encontros de parede por cômodo adicional.
 */
export function estimarQuantidadePilaresAmarracao(
  ambientes: readonly AmbienteEstrutura[],
  quantidadeCustom?: number,
): number {
  if (typeof quantidadeCustom === "number" && Number.isFinite(quantidadeCustom) && quantidadeCustom >= 0) {
    return Math.round(quantidadeCustom);
  }
  const ambientesComArea = ambientes.filter(
    (a) => Number.isFinite(a.area_m2) && a.area_m2 > 0,
  );
  return agruparPorPavimento(ambientesComArea).reduce(
    (total, grupo) => total + 4 + (grupo.length - 1) * 2,
    0,
  );
}

/**
 * Constrói item de cálculo vazio para casos sem ambientes informados.
 */
function criarItemVazioEstrutura(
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
 * Motor determinístico de Estrutura Paramétrica:
 * Vigas de Respaldo/Cintamento, Pilares de Amarração, Concreto Usinado Fck 25 MPa,
 * Taxas de Aço Estrutural CA-50 e CA-60 e Fôrmas de Madeira Compensada Resinada.
 *
 * Os índices abaixo são premissas configuráveis para estimativa preliminar.
 * Não são composições analíticas SINAPI nem dimensionamento estrutural executivo.
 * As taxas, seções e perdas são hipóteses configuráveis; não substituem o projeto estrutural.
 */
export function calcularEstruturaParametrica(
  ambientes: readonly AmbienteEstrutura[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  opcoes?: OpcoesEstruturaParametrica,
): ItemCalculo[] {
  const matConcreto = MATERIAIS.CONCRETO_USINADO_FCK25;
  const matVigas = MATERIAIS.VIGAS_CINTAMENTO_CONCRETO;
  const matPilares = MATERIAIS.PILARES_AMARRACAO_CONCRETO;
  const matCA50 = MATERIAIS.ACO_CA50;
  const matCA60 = MATERIAIS.ACO_CA60;
  const matFormas = MATERIAIS.FORMAS_COMPENSADO_RESINADO;
  const modoCalculo = opcoes?.modoCalculo ?? "compra_canteiro";

  if (ambientes.length === 0) {
    if (opcoes?.exigirItensZeradosSeVazio) {
      const msg =
        (opcoes?.totalDeAmbientes ?? 0) === 0
          ? "Nenhum ambiente informado no projeto para dimensionamento estrutural paramétrico."
          : "Nenhum ambiente com área informada para dimensionamento estrutural paramétrico.";
      return [
        criarItemVazioEstrutura(matConcreto, CODIGOS_PREMISSA_ESTRUTURAL.concreto, modoCalculo, msg),
        criarItemVazioEstrutura(matVigas, "", modoCalculo, msg),
        criarItemVazioEstrutura(matPilares, "", modoCalculo, msg),
        criarItemVazioEstrutura(matCA50, CODIGOS_PREMISSA_ESTRUTURAL.acoCA50, modoCalculo, msg),
        criarItemVazioEstrutura(matCA60, CODIGOS_PREMISSA_ESTRUTURAL.acoCA60, modoCalculo, msg),
        criarItemVazioEstrutura(matFormas, CODIGOS_PREMISSA_ESTRUTURAL.formas, modoCalculo, msg),
      ];
    }
    return [];
  }

  const secaoViga = opcoes?.secaoViga ?? SECAO_PADRAO_VIGA;
  const secaoPilar = opcoes?.secaoPilar ?? SECAO_PADRAO_PILAR;
  const peDireito =
    Number.isFinite(peDireitoM) && peDireitoM > 0 ? peDireitoM : 2.7;

  const premConcreto = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.concreto);
  const premCA50 = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.acoCA50);
  const premCA60 = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.acoCA60);
  const premFormas = obterParametroEstrutural(opcoes?.filtroResolucao, CODIGOS_PREMISSA_ESTRUTURAL.formas);

  const perdaEfetiva =
    premConcreto.margemPerda ?? opcoes?.margemPerdaGlobal ?? matConcreto.perdaPadrao;
  const percPerda = arredondar2Casas(perdaEfetiva * 100);

  const taxaCA50Custom = opcoes?.taxaAcoCA50KgM3;
  const taxaCA50 =
    typeof taxaCA50Custom === "number" && Number.isFinite(taxaCA50Custom) && taxaCA50Custom >= 0
      ? taxaCA50Custom
      : premCA50.coeficienteConsumo ?? TAXA_PADRAO_ACO_CA50_KG_M3;

  const taxaCA60Custom = opcoes?.taxaAcoCA60KgM3;
  const taxaCA60 =
    typeof taxaCA60Custom === "number" && Number.isFinite(taxaCA60Custom) && taxaCA60Custom >= 0
      ? taxaCA60Custom
      : premCA60.coeficienteConsumo ?? TAXA_PADRAO_ACO_CA60_KG_M3;

  const perdaAcoEfetiva =
    opcoes?.margemPerdaAco !== undefined
      ? opcoes.margemPerdaAco
      : opcoes?.margemPerdaGlobal ?? matCA50.perdaPadrao;
  const perdaCA50 = premCA50.margemPerda ?? perdaAcoEfetiva;
  const perdaCA60 = premCA60.margemPerda ?? perdaAcoEfetiva;
  const percPerdaCA50 = arredondar2Casas(perdaCA50 * 100);
  const percPerdaCA60 = arredondar2Casas(perdaCA60 * 100);

  const nomesAmbientes = ambientes.map((a) => a.nome);
  const paginas = extrairPaginasAmbientes(ambientes);
  // A confiança da leitura da área não valida o sistema ou o traçado estrutural.
  const confianca: NivelConfianca = "baixa";

  // 1. Vigas de Respaldo e Cintamento (m linear com ajuste topológico)
  const detalheVigas = estimarComprimentoVigasCintamento(ambientes);
  const compVigasProjeto = detalheVigas.comprimentoTotalM;
  const compVigasCompra = arredondar2Casas(
    compVigasProjeto * (1 + perdaEfetiva),
  );
  const qtdVigas =
    modoCalculo === "sinapi_oficial" ? compVigasProjeto : compVigasCompra;

  // 2. Pilares de Amarração (m linear)
  const qtdPilares = estimarQuantidadePilaresAmarracao(
    ambientes,
    opcoes?.quantidadePilaresCustom,
  );
  const compPilaresProjeto = arredondar2Casas(qtdPilares * peDireito);
  const compPilaresCompra = arredondar2Casas(
    compPilaresProjeto * (1 + perdaEfetiva),
  );
  const qtdPilaresEfetiva =
    modoCalculo === "sinapi_oficial" ? compPilaresProjeto : compPilaresCompra;

  // 3. Concreto Usinado Bombeável Fck 25 MPa (m³)
  const areaSecaoVigaM2 = arredondar4Casas(
    secaoViga.larguraM * secaoViga.alturaM,
  );
  const volVigasM3 = arredondar4Casas(compVigasProjeto * areaSecaoVigaM2);

  const areaSecaoPilarM2 = arredondar4Casas(
    secaoPilar.larguraM * secaoPilar.alturaM,
  );
  const volPilaresM3 = arredondar4Casas(compPilaresProjeto * areaSecaoPilarM2);

  const volConcretoProjeto = arredondar2Casas(
    (volVigasM3 + volPilaresM3) * (premConcreto.coeficienteConsumo ?? 1),
  );
  const volumeParaAco =
    opcoes?.volumeConcretoReferenciaM3 !== undefined &&
    Number.isFinite(opcoes.volumeConcretoReferenciaM3) &&
    opcoes.volumeConcretoReferenciaM3 > 0
      ? opcoes.volumeConcretoReferenciaM3
      : volConcretoProjeto;
  const volConcretoCompra = arredondar2Casas(
    volConcretoProjeto * (1 + perdaEfetiva),
  );
  const qtdConcreto =
    modoCalculo === "sinapi_oficial" ? volConcretoProjeto : volConcretoCompra;

  // 4. Armadura de Aço CA-50 (kg) - Barras longitudinais principais
  const pesoCA50Projeto = arredondar2Casas(volumeParaAco * taxaCA50);
  const pesoCA50Compra = arredondar2Casas(
    pesoCA50Projeto * (1 + perdaCA50),
  );
  const qtdCA50 =
    modoCalculo === "sinapi_oficial" ? pesoCA50Projeto : pesoCA50Compra;

  // 5. Armadura de Aço CA-60 (kg) - Estribos e amarração transversal
  const pesoCA60Projeto = arredondar2Casas(volumeParaAco * taxaCA60);
  const pesoCA60Compra = arredondar2Casas(
    pesoCA60Projeto * (1 + perdaCA60),
  );
  const qtdCA60 =
    modoCalculo === "sinapi_oficial" ? pesoCA60Projeto : pesoCA60Compra;

  // 6. Fôrmas de Madeira Compensada Resinada 17mm (m²) - Vigas e Pilares
  // Vigas: 2 faces laterais (2 * h_viga * L_vigas) - face inferior apoiada na alvenaria
  const areaFormasVigasM2 = arredondar2Casas(
    2 * secaoViga.alturaM * compVigasProjeto,
  );
  // Pilares: 2 faces expostas moldadas com fôrma (2 * b_pilar * L_pilares)
  const areaFormasPilaresM2 = arredondar2Casas(
    2 * secaoPilar.larguraM * compPilaresProjeto,
  );
  const areaFormasProjeto = arredondar2Casas(
    (areaFormasVigasM2 + areaFormasPilaresM2) * (premFormas.coeficienteConsumo ?? 1),
  );

  const perdaFormasEfetiva =
    opcoes?.margemPerdaFormas ?? premFormas.margemPerda ??
    opcoes?.margemPerdaGlobal ?? matFormas.perdaPadrao;
  const percPerdaFormas = arredondar2Casas(perdaFormasEfetiva * 100);

  const areaFormasCompra = arredondar2Casas(
    areaFormasProjeto * (1 + perdaFormasEfetiva),
  );
  const qtdFormas =
    modoCalculo === "sinapi_oficial" ? areaFormasProjeto : areaFormasCompra;

  const relacaoFormaConcreto =
    volConcretoProjeto > 0
      ? arredondar2Casas(areaFormasProjeto / volConcretoProjeto)
      : 0;

  // Textos de Memória de Cálculo Transparentes
  const detalheModoVigas =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(compVigasProjeto)}m. `
      : `+ ${formatarNumeroPtBr(percPerda, 0)}% de perda assumida = ${formatarNumeroPtBr(compVigasCompra)}m de vigas de respaldo. `;

  const detalheTopologiaVigas =
    detalheVigas.paredesInternasM > 0
      ? `envelope externo: ${formatarNumeroPtBr(detalheVigas.perimetroExternoM)}m + paredes internas compartilhadas deduzidas: ${formatarNumeroPtBr(detalheVigas.paredesInternasM)}m`
      : `perímetro do ambiente: ${formatarNumeroPtBr(detalheVigas.comprimentoTotalM)}m`;

  const textoVigas =
    `Comprimento linear de vigas de respaldo e cintamento com ajuste topológico de paredes compartilhadas ` +
    `(${detalheTopologiaVigas}) = ` +
    `${formatarNumeroPtBr(compVigasProjeto)}m lineares (seção ${formatarNumeroPtBr(secaoViga.larguraM * 100, 0)}x${formatarNumeroPtBr(secaoViga.alturaM * 100, 0)}cm). ` +
    detalheModoVigas +
    `Estimativa geométrica preliminar. Fonte da hipótese: ${matVigas.fonte}.`;

  const detalheModoPilares =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(compPilaresProjeto)}m. `
      : `+ ${formatarNumeroPtBr(percPerda, 0)}% de perda assumida = ${formatarNumeroPtBr(compPilaresCompra)}m de pilares de amarração. `;

  const textoPilares =
    `Comprimento linear de pilares de amarração (${qtdPilares} pilares estimados pelos cantos dos cômodos e encontros de paredes ` +
    `com altura = pé-direito de ${formatarNumeroPtBr(peDireito)}m) = ` +
    `${formatarNumeroPtBr(compPilaresProjeto)}m lineares (seção ${formatarNumeroPtBr(secaoPilar.larguraM * 100, 0)}x${formatarNumeroPtBr(secaoPilar.alturaM * 100, 0)}cm). ` +
    detalheModoPilares +
    `Estimativa geométrica preliminar. Fonte da hipótese: ${matPilares.fonte}.`;

  const detalheModoConcreto =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(volConcretoProjeto)}m³. `
      : `+ ${formatarNumeroPtBr(percPerda, 0)}% de perda assumida = ${formatarNumeroPtBr(volConcretoCompra)}m³ de concreto usinado bombeável. `;

  const textoConcreto =
    `Volume de concreto usinado Fck 25 MPa derivado parametricamente: vigas (${formatarNumeroPtBr(compVigasProjeto)}m × ${formatarNumeroPtBr(areaSecaoVigaM2, 4)}m² = ${formatarNumeroPtBr(volVigasM3, 3)}m³) + ` +
    `pilares (${formatarNumeroPtBr(compPilaresProjeto)}m × ${formatarNumeroPtBr(areaSecaoPilarM2, 4)}m² = ${formatarNumeroPtBr(volPilaresM3, 3)}m³) = ` +
    `${formatarNumeroPtBr(volConcretoProjeto)}m³ de concreto estrutural Fck 25 MPa. ` +
    detalheModoConcreto +
    `Estimativa preliminar. Fonte da hipótese: ${matConcreto.fonte}.`;

  const detalheModoCA50 =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(pesoCA50Projeto)}kg. `
      : `+ ${formatarNumeroPtBr(percPerdaCA50, 0)}% de perda de canteiro = ${formatarNumeroPtBr(pesoCA50Compra)}kg de armadura CA-50. `;

  const textoCA50 =
    `Armação de aço CA-50 para vigas e pilares (${formatarNumeroPtBr(taxaCA50, 0)} kg/m³ sobre ${formatarNumeroPtBr(volumeParaAco)}m³ de concreto estrutural) = ` +
    `${formatarNumeroPtBr(pesoCA50Projeto)}kg de aço CA-50. ` +
    detalheModoCA50 +
    `Estimativa preliminar. Fonte da hipótese: ${matCA50.fonte}.`;

  const detalheModoCA60 =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(pesoCA60Projeto)}kg. `
      : `+ ${formatarNumeroPtBr(percPerdaCA60, 0)}% de perda de canteiro = ${formatarNumeroPtBr(pesoCA60Compra)}kg de armadura CA-60. `;

  const textoCA60 =
    `Armação de aço CA-60 para estribos e amarração (${formatarNumeroPtBr(taxaCA60, 0)} kg/m³ sobre ${formatarNumeroPtBr(volumeParaAco)}m³ de concreto estrutural) = ` +
    `${formatarNumeroPtBr(pesoCA60Projeto)}kg de aço CA-60. ` +
    detalheModoCA60 +
    `Estimativa preliminar. Fonte da hipótese: ${matCA60.fonte}.`;

  const detalheModoFormas =
    modoCalculo === "sinapi_oficial"
      ? `Quantidade de projeto sem perdas: ${formatarNumeroPtBr(areaFormasProjeto)}m². `
      : `+ ${formatarNumeroPtBr(percPerdaFormas, 0)}% de perda assumida (cortes e ajustes) = ${formatarNumeroPtBr(areaFormasCompra)}m² de fôrmas compensadas. `;

  const textoFormas =
    `Montagem e desmontagem de fôrmas em compensado resinado de 17mm: vigas (2 faces laterais: 2 × ${formatarNumeroPtBr(secaoViga.alturaM * 100, 0)}cm × ${formatarNumeroPtBr(compVigasProjeto)}m = ${formatarNumeroPtBr(areaFormasVigasM2)}m²) + ` +
    `pilares (2 faces expostas: 2 × ${formatarNumeroPtBr(secaoPilar.larguraM * 100, 0)}cm × ${formatarNumeroPtBr(compPilaresProjeto)}m = ${formatarNumeroPtBr(areaFormasPilaresM2)}m²) = ` +
    `${formatarNumeroPtBr(areaFormasProjeto)}m² de fôrmas (${formatarNumeroPtBr(relacaoFormaConcreto)} m²/m³ de concreto). ` +
    detalheModoFormas +
    `Estimativa preliminar. Fonte da hipótese: ${matFormas.fonte}.`;

  // Item 1: Concreto Usinado Bombeável Fck 25 MPa (m³)
  const itemConcreto: ItemCalculo = {
    material: matConcreto.material,
    unidade: matConcreto.unidade,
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
        modoCalculo === "sinapi_oficial" ? 0 : percPerda,
      grandezaComPerda: qtdConcreto,
      quantidadeProjeto: volConcretoProjeto,
      quantidadeCompra: volConcretoCompra,
      modoCalculo,
      composicao: {
        fonte: premConcreto.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.concreto,
        descricao: premConcreto.descricaoCustomizada ?? matConcreto.material,
        consumoPorUnidade: premConcreto.coeficienteConsumo ?? 1,
        unidadeConsumo: "m³",
        dataVigencia: matConcreto.dataAtualizacao,
      },
      textoFormatado: textoConcreto,
    },
    confianca,
  };

  // Item 2: Vigas de Respaldo e Cintamento (m)
  const itemVigas: ItemCalculo = {
    material: matVigas.material,
    unidade: matVigas.unidade,
    quantidade: qtdVigas,
    quantidadeProjeto: compVigasProjeto,
    quantidadeCompra: compVigasCompra,
    modoCalculo,
    memoria: textoVigas,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: compVigasProjeto,
      unidadeBase: "m",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerda,
      grandezaComPerda: qtdVigas,
      quantidadeProjeto: compVigasProjeto,
      quantidadeCompra: compVigasCompra,
      modoCalculo,
      composicao: {
        fonte: matVigas.fonte,
        codigo: undefined,
        descricao: matVigas.material,
        consumoPorUnidade: 1,
        unidadeConsumo: "m",
        dataVigencia: matVigas.dataAtualizacao,
      },
      textoFormatado: textoVigas,
    },
    confianca,
  };

  // Item 3: Pilares de Amarração (m)
  const itemPilares: ItemCalculo = {
    material: matPilares.material,
    unidade: matPilares.unidade,
    quantidade: qtdPilaresEfetiva,
    quantidadeProjeto: compPilaresProjeto,
    quantidadeCompra: compPilaresCompra,
    modoCalculo,
    memoria: textoPilares,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: compPilaresProjeto,
      unidadeBase: "m",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerda,
      grandezaComPerda: qtdPilaresEfetiva,
      quantidadeProjeto: compPilaresProjeto,
      quantidadeCompra: compPilaresCompra,
      modoCalculo,
      composicao: {
        fonte: matPilares.fonte,
        codigo: undefined,
        descricao: matPilares.material,
        consumoPorUnidade: 1,
        unidadeConsumo: "m",
        dataVigencia: matPilares.dataAtualizacao,
      },
      textoFormatado: textoPilares,
    },
    confianca,
  };

  // Item 4: Aço CA-50 (kg)
  const itemCA50: ItemCalculo = {
    material: matCA50.material,
    unidade: matCA50.unidade,
    quantidade: qtdCA50,
    quantidadeProjeto: pesoCA50Projeto,
    quantidadeCompra: pesoCA50Compra,
    modoCalculo,
    memoria: textoCA50,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: pesoCA50Projeto,
      unidadeBase: "kg",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaCA50,
      grandezaComPerda: qtdCA50,
      quantidadeProjeto: pesoCA50Projeto,
      quantidadeCompra: pesoCA50Compra,
      modoCalculo,
      composicao: {
        fonte: premCA50.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.acoCA50,
        descricao: premCA50.descricaoCustomizada ?? matCA50.material,
        consumoPorUnidade: taxaCA50,
        unidadeConsumo: "kg",
        dataVigencia: matCA50.dataAtualizacao,
      },
      textoFormatado: textoCA50,
    },
    confianca,
  };

  // Item 5: Aço CA-60 (kg)
  const itemCA60: ItemCalculo = {
    material: matCA60.material,
    unidade: matCA60.unidade,
    quantidade: qtdCA60,
    quantidadeProjeto: pesoCA60Projeto,
    quantidadeCompra: pesoCA60Compra,
    modoCalculo,
    memoria: textoCA60,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: pesoCA60Projeto,
      unidadeBase: "kg",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaCA60,
      grandezaComPerda: qtdCA60,
      quantidadeProjeto: pesoCA60Projeto,
      quantidadeCompra: pesoCA60Compra,
      modoCalculo,
      composicao: {
        fonte: premCA60.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.acoCA60,
        descricao: premCA60.descricaoCustomizada ?? matCA60.material,
        consumoPorUnidade: taxaCA60,
        unidadeConsumo: "kg",
        dataVigencia: matCA60.dataAtualizacao,
      },
      textoFormatado: textoCA60,
    },
    confianca,
  };

  // Item 6: Fôrmas de Madeira Compensada Resinada (m²)
  const itemFormas: ItemCalculo = {
    material: matFormas.material,
    unidade: matFormas.unidade,
    quantidade: qtdFormas,
    quantidadeProjeto: areaFormasProjeto,
    quantidadeCompra: areaFormasCompra,
    modoCalculo,
    memoria: textoFormas,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: areaFormasProjeto,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaFormas,
      grandezaComPerda: qtdFormas,
      quantidadeProjeto: areaFormasProjeto,
      quantidadeCompra: areaFormasCompra,
      modoCalculo,
      composicao: {
        fonte: premFormas.fonte,
        codigo: CODIGOS_PREMISSA_ESTRUTURAL.formas,
        descricao: premFormas.descricaoCustomizada ?? matFormas.material,
        consumoPorUnidade: premFormas.coeficienteConsumo ?? 1,
        unidadeConsumo: "m²",
        dataVigencia: matFormas.dataAtualizacao,
      },
      textoFormatado: textoFormas,
    },
    confianca,
  };

  return [itemConcreto, itemVigas, itemPilares, itemCA50, itemCA60, itemFormas];
}
