import type { ItemCalculo } from "@/types/calculo";
import type { Esquadria } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import {
  arredondar2Casas,
  estimarPerimetroBruto,
  estimarVaoPorta,
} from "@/lib/calculator/perimetro";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import { isAreaMolhadaInterna } from "@/lib/calculator/acabamento";
import { normalizarTexto } from "@/lib/texto";

/**
 * Calcula a área bruta vertical total das paredes internas dos ambientes (Perímetro × Pé-direito).
 */
export function calcularAreaBrutaParedes(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number,
): number {
  if (ambientes.length === 0 || peDireitoM <= 0) return 0;
  const somaPerimetros = ambientes.reduce(
    (acc, amb) => acc + estimarPerimetroBruto(amb.area_m2),
    0,
  );
  return arredondar2Casas(somaPerimetros * peDireitoM);
}

export interface EsquadriaVao {
  largura: number;
  altura: number;
  quantidade?: number;
  tipo?: "porta" | "janela";
}

/**
 * Calcula a área de dedução de vãos segundo o padrão SINAPI / TCPO (Regra dos 2,00 m²).
 * - Vãos ≤ 2,00 m²: NÃO se desconta nada (área de desconto = 0).
 * - Vãos > 2,00 m²: desconta-se apenas a parcela que EXCEDER 2,00 m² por vão:
 *   A_desconto = (A_vão - 2,00) × quantidade.
 *
 * Justificativa técnica: Vãos pequenos exigem requadração de cantos, cortes manuais
 * e consumo adicional de argamassa que compensam o volume de alvenaria não assentada.
 */
export function calcularAreaDescontoVaoNormativo(
  esquadrias: readonly EsquadriaVao[],
): number {
  const desconto = esquadrias.reduce((acc, eq) => {
    const qtd = eq.quantidade && eq.quantidade > 0 ? eq.quantidade : 1;
    const areaUnitaria = eq.largura * eq.altura;
    const excesso = Math.max(0, areaUnitaria - 2.0);
    return acc + excesso * qtd;
  }, 0);
  return arredondar2Casas(desconto);
}

export interface DetalheVergasContravergas {
  comprimentoVergasM: number;
  comprimentoContravergasM: number;
  comprimentoTotalM: number;
  totalVergas: number;
  totalContravergas: number;
}

/**
 * Calcula o comprimento linear total de vergas e contravergas (NBR 15961 / SINAPI):
 * - Vergas (sobre portas e janelas): L_verga = (L_vão + 0,40m) × quantidade (20cm de transpasse em cada apoio).
 * - Contravergas (sob janelas): L_contraverga = (L_vão + 0,40m) × quantidade.
 */
export function calcularVergasContravergas(
  esquadrias?: readonly Esquadria[],
  ambientes: readonly AmbienteParaRodape[] = [],
): DetalheVergasContravergas {
  if (esquadrias && esquadrias.length > 0) {
    let compVergas = 0;
    let compContravergas = 0;
    let totalVergas = 0;
    let totalContravergas = 0;

    for (const esq of esquadrias) {
      const qtd = esq.quantidade && esq.quantidade > 0 ? esq.quantidade : 1;
      const compUnitario = esq.largura_m + 0.4;

      // Vergas sobre portas e janelas
      compVergas += compUnitario * qtd;
      totalVergas += qtd;

      // Contravergas apenas sob janelas
      if (esq.tipo === "janela") {
        compContravergas += compUnitario * qtd;
        totalContravergas += qtd;
      }
    }

    return {
      comprimentoVergasM: arredondar2Casas(compVergas),
      comprimentoContravergasM: arredondar2Casas(compContravergas),
      comprimentoTotalM: arredondar2Casas(compVergas + compContravergas),
      totalVergas,
      totalContravergas,
    };
  }

  // Estimativa paramétrica quando a prancha não traz quadro de esquadrias
  let compVergas = 0;
  let compContravergas = 0;
  let totalVergas = 0;
  let totalContravergas = 0;

  for (const amb of ambientes) {
    const vaoPortaL = estimarVaoPorta(amb.nome);
    compVergas += (vaoPortaL + 0.4);
    totalVergas += 1;

    const largJanela = amb.area_m2 >= 5 ? 1.2 : 0.6;
    compVergas += (largJanela + 0.4);
    compContravergas += (largJanela + 0.4);
    totalVergas += 1;
    totalContravergas += 1;
  }

  return {
    comprimentoVergasM: arredondar2Casas(compVergas),
    comprimentoContravergasM: arredondar2Casas(compContravergas),
    comprimentoTotalM: arredondar2Casas(compVergas + compContravergas),
    totalVergas,
    totalContravergas,
  };
}

/**
 * Calcula a área total de vãos de esquadrias (portas e janelas) a deduzir das paredes.
 * - Se fornecido o quadro de esquadrias extraído da prancha, calcula a área exata: largura × altura × quantidade.
 * - Caso contrário, aplica dedução paramétrica normativa baseada na tipologia de cada cômodo.
 * - Calcula tanto a área bruta total dos vãos quanto a dedução efetiva segundo o critério normativo (SINAPI / TCPO).
 */
export function calcularAreaVaosEsquadrias(
  esquadrias?: readonly Esquadria[],
  ambientes: readonly AmbienteParaRodape[] = [],
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
): {
  areaTotalVaosM2: number;
  areaDescontoNormativoM2: number;
  areaEfetivaDescontoM2: number;
  origemVaos: "quadro_esquadrias" | "parametrico";
} {
  if (esquadrias && esquadrias.length > 0) {
    const areaTotal = esquadrias.reduce((acc, esq) => {
      const qtd = esq.quantidade && esq.quantidade > 0 ? esq.quantidade : 1;
      const areaIndividual = esq.largura_m * esq.altura_m;
      return acc + areaIndividual * qtd;
    }, 0);

    const areaDescontoNormativo = calcularAreaDescontoVaoNormativo(
      esquadrias.map((e) => ({
        largura: e.largura_m,
        altura: e.altura_m,
        quantidade: e.quantidade,
        tipo: e.tipo,
      })),
    );

    const areaEfetivaDesconto =
      criterioDesconto === "sinapi_normativo"
        ? areaDescontoNormativo
        : arredondar2Casas(areaTotal);

    return {
      areaTotalVaosM2: arredondar2Casas(areaTotal),
      areaDescontoNormativoM2: areaDescontoNormativo,
      areaEfetivaDescontoM2: areaEfetivaDesconto,
      origemVaos: "quadro_esquadrias",
    };
  }

  // Dedução paramétrica por ambiente quando a prancha não traz quadro de esquadrias
  let areaTotalParametrica = 0;
  let areaDescontoNormativaParametrica = 0;

  for (const amb of ambientes) {
    const vaoPortaL = estimarVaoPorta(amb.nome);
    const areaPorta = vaoPortaL * 2.1; // Altura padrão de portas: 2,10m
    const areaJanela = amb.area_m2 >= 5 ? 1.2 * 1.2 : 0.6 * 0.6; // 1,44m² ou 0,36m²
    areaTotalParametrica += areaPorta + areaJanela;

    const excessoPorta = Math.max(0, areaPorta - 2.0);
    const excessoJanela = Math.max(0, areaJanela - 2.0);
    areaDescontoNormativaParametrica += excessoPorta + excessoJanela;
  }

  const areaTotalVaos = arredondar2Casas(areaTotalParametrica);
  const areaDescontoNormativo = arredondar2Casas(areaDescontoNormativaParametrica);
  const areaEfetivaDesconto =
    criterioDesconto === "sinapi_normativo"
      ? areaDescontoNormativo
      : areaTotalVaos;

  return {
    areaTotalVaosM2: areaTotalVaos,
    areaDescontoNormativoM2: areaDescontoNormativo,
    areaEfetivaDescontoM2: areaEfetivaDesconto,
    origemVaos: "parametrico",
  };
}

/**
 * Calcula o resumo de áreas verticais de paredes: bruta, vãos e líquida.
 * Aplica por padrão a regra dos 2,00 m² do SINAPI/TCPO para determinação da área líquida.
 */
export function calcularAreaLiquidaParedes(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number,
  esquadrias?: readonly Esquadria[],
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
): {
  areaBrutaM2: number;
  areaVaosM2: number;
  areaVaosBrutaM2: number;
  areaDescontoNormativoM2: number;
  areaLiquidaM2: number;
  origemVaos: "quadro_esquadrias" | "parametrico";
  criterioDesconto: "sinapi_normativo" | "integral";
} {
  const areaBrutaM2 = calcularAreaBrutaParedes(ambientes, peDireitoM);
  const {
    areaTotalVaosM2,
    areaDescontoNormativoM2,
    areaEfetivaDescontoM2,
    origemVaos,
  } = calcularAreaVaosEsquadrias(esquadrias, ambientes, criterioDesconto);

  const areaLiquidaM2 = arredondar2Casas(
    Math.max(0, areaBrutaM2 - areaEfetivaDescontoM2),
  );

  return {
    areaBrutaM2,
    areaVaosM2: areaTotalVaosM2,
    areaVaosBrutaM2: areaTotalVaosM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
    criterioDesconto,
  };
}


function extrairPaginasAmbientes(
  ambientes: readonly AmbienteParaRodape[],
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

function criarItemVazioParede(
  material: Material,
  totalDeAmbientes: number | undefined,
  descricaoVazio: string,
): ItemCalculo {
  const total = totalDeAmbientes ?? 0;
  const causa =
    total === 0
      ? "Nenhum ambiente informado."
      : "Nenhum ambiente com área informada.";
  const textoVazio = `${causa} ${descricaoVazio}`;

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade: 0,
    memoria: textoVazio,
    memoriaEstruturada: {
      origem: {
        ambientes: [],
        paginas: [],
        classeDado: "derivado",
      },
      grandezaBase: 0,
      unidadeBase: "m²",
      perdaAplicadaPercentual: 0,
      grandezaComPerda: 0,
      textoFormatado: textoVazio,
    },
    confianca: "media",
  };
}

function montarItemParede(
  material: Material,
  ambientes: readonly AmbienteParaRodape[],
  areaLiquidaM2: number,
  quantidadeComPerda: number,
  percentualPerda: number,
  textoFormatado: string,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const quantidade =
    modoCalculo === "sinapi_oficial" ? areaLiquidaM2 : quantidadeComPerda;

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade,
    quantidadeProjeto: areaLiquidaM2,
    quantidadeCompra: quantidadeComPerda,
    modoCalculo,
    memoria: textoFormatado,
    memoriaEstruturada: {
      origem: {
        ambientes: ambientes.map((a) => a.nome),
        paginas: extrairPaginasAmbientes(ambientes),
        classeDado: "derivado",
      },
      grandezaBase: areaLiquidaM2,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
      grandezaComPerda: quantidade,
      quantidadeProjeto: areaLiquidaM2,
      quantidadeCompra: quantidadeComPerda,
      modoCalculo,
      composicao: {
        fonte: material.fonte,
        consumoPorUnidade: material.consumoPorUnidade,
        unidadeConsumo: "m²",
        dataVigencia: material.dataAtualizacao,
      },
      textoFormatado,
    },
    confianca: "media",
  };
}

/**
 * Motor de cálculo de Emboço e Reboco Interno (Massa Única):
 * Computa a área de reboco sobre a área líquida de paredes internas com perda SINAPI/TCPO.
 */
export function calcularEmbocoReboco(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
): ItemCalculo {
  const material = MATERIAIS.EMBOCO_REBOCO_INTERNO;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  if (ambientes.length === 0) {
    return criarItemVazioParede(
      material,
      totalDeAmbientes,
      "Área de emboço/reboco = 0m².",
    );
  }

  const {
    areaBrutaM2,
    areaVaosM2,
    areaVaosBrutaM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
  } = calcularAreaLiquidaParedes(ambientes, peDireitoM, esquadrias, criterioDesconto);

  const quantidadeComPerda = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaEfetiva),
  );
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const descontoEfetivoM2 =
    criterioDesconto === "integral" ? areaVaosM2 : areaDescontoNormativoM2;

  const descOrigemVaos =
    descontoEfetivoM2 === 0 && areaVaosBrutaM2 > 0
      ? `dedução de 0,00m² via regra normatizada SINAPI/TCPO (${formatarNumeroPtBr(areaVaosBrutaM2)}m² de vãos ≤ 2,00m² compensam requadração)`
      : `deduzindo ${formatarNumeroPtBr(descontoEfetivoM2)}m² de vãos (${origemVaos === "quadro_esquadrias" ? "quadro de esquadrias" : "estimativa paramétrica"})`;

  const avisoCustom =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(areaLiquidaM2)}m² (perdas já embutidas na composição oficial). `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ${formatarNumeroPtBr(quantidadeComPerda)}m² de ${material.material}. `;

  const textoFormatado =
    `Área bruta de paredes [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m² - ${descOrigemVaos} = ` +
    `${formatarNumeroPtBr(areaLiquidaM2)}m² de área líquida. ` +
    detalheModo +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;

  return montarItemParede(
    material,
    ambientes,
    areaLiquidaM2,
    quantidadeComPerda,
    percentualPerda,
    textoFormatado,
    modoCalculo,
  );
}

/**
 * Motor de cálculo de Pintura Acrílica Interna (2 demãos):
 * Computa a área de pintura sobre a área líquida de paredes internas com perda SINAPI.
 */
export function calcularPinturaInterna(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
): ItemCalculo {
  const material = MATERIAIS.PINTURA_ACRILICA;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  if (ambientes.length === 0) {
    return criarItemVazioParede(
      material,
      totalDeAmbientes,
      "Área de pintura = 0m².",
    );
  }

  const {
    areaBrutaM2,
    areaVaosM2,
    areaVaosBrutaM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
  } = calcularAreaLiquidaParedes(ambientes, peDireitoM, esquadrias, criterioDesconto);

  const quantidadeComPerda = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaEfetiva),
  );
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const descontoEfetivoM2 =
    criterioDesconto === "integral" ? areaVaosM2 : areaDescontoNormativoM2;

  const descOrigemVaos =
    descontoEfetivoM2 === 0 && areaVaosBrutaM2 > 0
      ? `dedução de 0,00m² via regra SINAPI/TCPO (${formatarNumeroPtBr(areaVaosBrutaM2)}m² de vãos ≤ 2,00m² compensam recortes)`
      : `deduzindo ${formatarNumeroPtBr(descontoEfetivoM2)}m² de vãos via ${origemVaos === "quadro_esquadrias" ? "quadro de esquadrias" : "estimativa paramétrica"}`;

  const avisoCustom =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(areaLiquidaM2)}m² (perdas já embutidas na composição oficial). `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ${formatarNumeroPtBr(quantidadeComPerda)}m² de ${material.material}. `;

  const textoFormatado =
    `Área bruta de paredes [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m² - ${descOrigemVaos} = ` +
    `${formatarNumeroPtBr(areaLiquidaM2)}m² de área líquida de pintura. ` +
    detalheModo +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;

  return montarItemParede(
    material,
    ambientes,
    areaLiquidaM2,
    quantidadeComPerda,
    percentualPerda,
    textoFormatado,
    modoCalculo,
  );
}

/**
 * Motor de cálculo de Alvenaria de Vedação em Bloco Cerâmico (SINAPI 89044):
 * Medição da área líquida vertical segundo os critérios do SINAPI/TCPO.
 */
export function calcularAlvenariaVedacao(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
): ItemCalculo {
  const material = MATERIAIS.ALVENARIA_VEDACAO;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  if (ambientes.length === 0) {
    return criarItemVazioParede(
      material,
      totalDeAmbientes,
      "Área de alvenaria = 0m².",
    );
  }

  const {
    areaBrutaM2,
    areaVaosM2,
    areaVaosBrutaM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
  } = calcularAreaLiquidaParedes(ambientes, peDireitoM, esquadrias, criterioDesconto);

  const quantidadeComPerda = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaEfetiva),
  );
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const descontoEfetivoM2 =
    criterioDesconto === "integral" ? areaVaosM2 : areaDescontoNormativoM2;

  const descOrigemVaos =
    descontoEfetivoM2 === 0 && areaVaosBrutaM2 > 0
      ? `dedução de 0,00m² segundo norma SINAPI/TCPO (${formatarNumeroPtBr(areaVaosBrutaM2)}m² de vãos ≤ 2,00m² compensam requadração)`
      : `deduzindo ${formatarNumeroPtBr(descontoEfetivoM2)}m² de vãos excedentes a 2,00m² (${origemVaos === "quadro_esquadrias" ? "quadro de esquadrias" : "estimativa paramétrica"})`;

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(areaLiquidaM2)}m². `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de quebra/transporte = ${formatarNumeroPtBr(quantidadeComPerda)}m² de ${material.material}. `;

  const textoFormatado =
    `Área bruta de alvenaria [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m² - ${descOrigemVaos} = ` +
    `${formatarNumeroPtBr(areaLiquidaM2)}m² de alvenaria líquida. ` +
    detalheModo +
    `Fonte do índice: ${material.fonte}.`;

  return montarItemParede(
    material,
    ambientes,
    areaLiquidaM2,
    quantidadeComPerda,
    percentualPerda,
    textoFormatado,
    modoCalculo,
  );
}

/**
 * Motor de cálculo de Vergas e Contravergas (SINAPI 93184 e NBR 15961).
 */
export function calcularItemVergasContravergas(
  esquadrias?: readonly Esquadria[],
  ambientes: readonly AmbienteParaRodape[] = [],
  margemPerdaGlobal?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const material = MATERIAIS.VERGA_CONTRAVERGA;
  const detalhe = calcularVergasContravergas(esquadrias, ambientes);
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  const compProjeto = detalhe.comprimentoTotalM;
  const compCompra = arredondar2Casas(compProjeto * (1 + perdaEfetiva));
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const quantidade =
    modoCalculo === "sinapi_oficial" ? compProjeto : compCompra;

  const textoFormatado =
    `Vergas em portas/janelas (${formatarNumeroPtBr(detalhe.comprimentoVergasM)}m em ${detalhe.totalVergas} vãos) + ` +
    `Contravergas sob janelas (${formatarNumeroPtBr(detalhe.comprimentoContravergasM)}m em ${detalhe.totalContravergas} janelas) = ` +
    `${formatarNumeroPtBr(compProjeto)}m linear (transpasse normativo de 20cm por apoio, NBR 15961). ` +
    (modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(quantidade)}m. `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda canteiro = ${formatarNumeroPtBr(compCompra)}m. `) +
    `Fonte: ${material.fonte}.`;

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade,
    quantidadeProjeto: compProjeto,
    quantidadeCompra: compCompra,
    modoCalculo,
    memoria: textoFormatado,
    memoriaEstruturada: {
      origem: {
        ambientes: ambientes.map((a) => a.nome),
        paginas: extrairPaginasAmbientes(ambientes),
        classeDado: "derivado",
      },
      grandezaBase: compProjeto,
      unidadeBase: "m",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
      grandezaComPerda: quantidade,
      quantidadeProjeto: compProjeto,
      quantidadeCompra: compCompra,
      modoCalculo,
      composicao: {
        fonte: material.fonte,
        consumoPorUnidade: material.consumoPorUnidade,
        unidadeConsumo: "m",
        dataVigencia: material.dataAtualizacao,
      },
      textoFormatado,
    },
    confianca: esquadrias && esquadrias.length > 0 ? "alta" : "media",
  };
}

/**
 * Motor de cálculo de Revestimento Cerâmico de Parede em Áreas Molhadas (Azulejos até o Teto - SINAPI 87265):
 * - Identifica áreas molhadas internas (banheiros, lavabos, cozinhas, áreas de serviço, copas).
 * - Calcula a área bruta das paredes (Perímetro × Pé-direito).
 * - Aplica a regra normativa de dedução de vãos SINAPI/TCPO (vãos ≤ 2,00m² não descontam; > 2,00m² desconta apenas o excesso).
 * - Gera três itens de cálculo com rastreabilidade estruturada e duas colunas:
 *   1. Revestimento Cerâmico de Parede (m²): Perda TCPO de 5% no modo canteiro (0% no SINAPI oficial).
 *   2. Argamassa Colante AC-II para Parede (kg): Consumo de 6,0 kg/m² (SINAPI 87281).
 *   3. Rejunte Cimentício para Parede (kg): Consumo de 0,4 kg/m² (SINAPI 87265).
 */
export function calcularRevestimentoCeramicoParede(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
): ItemCalculo[] {
  const areasMolhadas = ambientes.filter((a) => isAreaMolhadaInterna(a.nome));
  if (areasMolhadas.length === 0) {
    return [];
  }

  let esquadriasMolhadas: readonly Esquadria[] | undefined;
  if (esquadrias && esquadrias.length > 0) {
    const temEsquadriaComAmbiente = esquadrias.some((e) => Boolean(e.ambiente));
    if (temEsquadriaComAmbiente) {
      esquadriasMolhadas = esquadrias.filter(
        (e) =>
          e.ambiente &&
          (isAreaMolhadaInterna(e.ambiente) ||
            areasMolhadas.some(
              (a) => normalizarTexto(a.nome) === normalizarTexto(e.ambiente!),
            )),
      );
    } else if (ambientes.length === areasMolhadas.length) {
      esquadriasMolhadas = esquadrias;
    } else {
      esquadriasMolhadas = undefined;
    }
  }

  const {
    areaBrutaM2,
    areaVaosM2,
    areaVaosBrutaM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
  } = calcularAreaLiquidaParedes(
    areasMolhadas,
    peDireitoM,
    esquadriasMolhadas,
    criterioDesconto,
  );

  const matRevestimento = MATERIAIS.REVESTIMENTO_CERAMICO_PAREDE;
  const matArgamassa = MATERIAIS.ARGAMASSA_COLANTE_ACII_PAREDE;
  const matRejunte = MATERIAIS.REJUNTE_PAREDE;

  const perdaEfetiva =
    margemPerdaGlobal !== undefined
      ? margemPerdaGlobal
      : matRevestimento.perdaPadrao;
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);

  // 1. Revestimento Cerâmico
  const qtdProjetoRevestimento = areaLiquidaM2;
  const qtdCompraRevestimento = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaEfetiva),
  );
  const qtdRevestimento =
    modoCalculo === "sinapi_oficial"
      ? qtdProjetoRevestimento
      : qtdCompraRevestimento;

  // 2. Argamassa AC-II (6 kg/m²)
  const consumoArgamassa = matArgamassa.consumoPorUnidade;
  const qtdProjetoArgamassa = arredondar2Casas(
    areaLiquidaM2 * consumoArgamassa,
  );
  const qtdCompraArgamassa = arredondar2Casas(
    qtdCompraRevestimento * consumoArgamassa,
  );
  const qtdArgamassa =
    modoCalculo === "sinapi_oficial"
      ? qtdProjetoArgamassa
      : qtdCompraArgamassa;

  // 3. Rejunte de Parede (0.4 kg/m²)
  const consumoRejunte = matRejunte.consumoPorUnidade;
  const qtdProjetoRejunte = arredondar2Casas(
    areaLiquidaM2 * consumoRejunte,
  );
  const qtdCompraRejunte = arredondar2Casas(
    qtdCompraRevestimento * consumoRejunte,
  );
  const qtdRejunte =
    modoCalculo === "sinapi_oficial" ? qtdProjetoRejunte : qtdCompraRejunte;

  const descontoEfetivoM2 =
    criterioDesconto === "integral" ? areaVaosM2 : areaDescontoNormativoM2;

  const descOrigemVaos =
    descontoEfetivoM2 === 0 && areaVaosBrutaM2 > 0
      ? `dedução de 0,00m² via regra normatizada SINAPI/TCPO (${formatarNumeroPtBr(areaVaosBrutaM2)}m² de vãos ≤ 2,00m² compensam requadração)`
      : `deduzindo ${formatarNumeroPtBr(descontoEfetivoM2)}m² de vãos (${origemVaos === "quadro_esquadrias" ? "quadro de esquadrias" : "estimativa paramétrica"})`;

  const avisoCustom =
    perdaEfetiva !== matRevestimento.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModoRevestimento =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjetoRevestimento)}m² (perdas já embutidas na composição oficial). `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ${formatarNumeroPtBr(qtdCompraRevestimento)}m² de ${matRevestimento.material}. `;

  const textoRevestimento =
    `Área bruta de paredes de áreas molhadas (${areasMolhadas.map((a) => a.nome).join(", ")}) [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m² - ${descOrigemVaos} = ` +
    `${formatarNumeroPtBr(areaLiquidaM2)}m² de área líquida. ` +
    detalheModoRevestimento +
    `Fonte do índice: ${matRevestimento.fonte} (atualizado em ${matRevestimento.dataAtualizacao}).`;

  const detalheModoArgamassa =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjetoArgamassa)}kg. `
      : `Qtd. Compra Canteiro: ${formatarNumeroPtBr(qtdCompraArgamassa)}kg. `;

  const textoArgamassa =
    `Área de revestimento cerâmico (${formatarNumeroPtBr(modoCalculo === "sinapi_oficial" ? areaLiquidaM2 : qtdCompraRevestimento)}m²) × ` +
    `${formatarNumeroPtBr(consumoArgamassa)}kg/m² = ` +
    `${formatarNumeroPtBr(qtdArgamassa)}kg de ${matArgamassa.material}. ` +
    detalheModoArgamassa +
    `Fonte do índice: ${matArgamassa.fonte} (atualizado em ${matArgamassa.dataAtualizacao}).`;

  const detalheModoRejunte =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjetoRejunte)}kg. `
      : `Qtd. Compra Canteiro: ${formatarNumeroPtBr(qtdCompraRejunte)}kg. `;

  const textoRejunte =
    `Área de revestimento cerâmico (${formatarNumeroPtBr(modoCalculo === "sinapi_oficial" ? areaLiquidaM2 : qtdCompraRevestimento)}m²) × ` +
    `${formatarNumeroPtBr(consumoRejunte)}kg/m² = ` +
    `${formatarNumeroPtBr(qtdRejunte)}kg de ${matRejunte.material}. ` +
    detalheModoRejunte +
    `Fonte do índice: ${matRejunte.fonte} (atualizado em ${matRejunte.dataAtualizacao}).`;

  const nomesAmbientes = areasMolhadas.map((a) => a.nome);
  const paginas = extrairPaginasAmbientes(areasMolhadas);
  const confianca =
    esquadriasMolhadas && esquadriasMolhadas.length > 0 ? "alta" : "media";

  const itemRevestimento: ItemCalculo = {
    material: matRevestimento.material,
    unidade: matRevestimento.unidade,
    quantidade: qtdRevestimento,
    quantidadeProjeto: qtdProjetoRevestimento,
    quantidadeCompra: qtdCompraRevestimento,
    modoCalculo,
    memoria: textoRevestimento,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: areaLiquidaM2,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
      grandezaComPerda: qtdRevestimento,
      quantidadeProjeto: qtdProjetoRevestimento,
      quantidadeCompra: qtdCompraRevestimento,
      modoCalculo,
      composicao: {
        fonte: matRevestimento.fonte,
        consumoPorUnidade: matRevestimento.consumoPorUnidade,
        unidadeConsumo: "m²/m²",
        dataVigencia: matRevestimento.dataAtualizacao,
      },
      textoFormatado: textoRevestimento,
    },
    confianca,
  };

  const itemArgamassa: ItemCalculo = {
    material: matArgamassa.material,
    unidade: matArgamassa.unidade,
    quantidade: qtdArgamassa,
    quantidadeProjeto: qtdProjetoArgamassa,
    quantidadeCompra: qtdCompraArgamassa,
    modoCalculo,
    memoria: textoArgamassa,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: qtdProjetoArgamassa,
      unidadeBase: "kg",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
      grandezaComPerda: qtdArgamassa,
      quantidadeProjeto: qtdProjetoArgamassa,
      quantidadeCompra: qtdCompraArgamassa,
      modoCalculo,
      composicao: {
        fonte: matArgamassa.fonte,
        consumoPorUnidade: matArgamassa.consumoPorUnidade,
        unidadeConsumo: "kg/m²",
        dataVigencia: matArgamassa.dataAtualizacao,
      },
      textoFormatado: textoArgamassa,
    },
    confianca,
  };

  const itemRejunte: ItemCalculo = {
    material: matRejunte.material,
    unidade: matRejunte.unidade,
    quantidade: qtdRejunte,
    quantidadeProjeto: qtdProjetoRejunte,
    quantidadeCompra: qtdCompraRejunte,
    modoCalculo,
    memoria: textoRejunte,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: qtdProjetoRejunte,
      unidadeBase: "kg",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
      grandezaComPerda: qtdRejunte,
      quantidadeProjeto: qtdProjetoRejunte,
      quantidadeCompra: qtdCompraRejunte,
      modoCalculo,
      composicao: {
        fonte: matRejunte.fonte,
        consumoPorUnidade: matRejunte.consumoPorUnidade,
        unidadeConsumo: "kg/m²",
        dataVigencia: matRejunte.dataAtualizacao,
      },
      textoFormatado: textoRejunte,
    },
    confianca,
  };

  return [itemRevestimento, itemArgamassa, itemRejunte];
}

