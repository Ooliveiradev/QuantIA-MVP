import type { ItemCalculo, MemoriaCalculoEstruturada } from "@/types/calculo";
import type { Esquadria } from "@/types/extraction";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import {
  arredondar2Casas,
  estimarPerimetroBruto,
  estimarVaoPorta,
} from "@/lib/calculator/perimetro";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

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

/**
 * Calcula a área total de vãos de esquadrias (portas e janelas) a deduzir das paredes.
 * - Se fornecido o quadro de esquadrias extraído da prancha, calcula a área exata: largura × altura × quantidade.
 * - Caso contrário, aplica dedução paramétrica normativa baseada na tipologia de cada cômodo.
 */
export function calcularAreaVaosEsquadrias(
  esquadrias?: readonly Esquadria[],
  ambientes: readonly AmbienteParaRodape[] = [],
): { areaTotalVaosM2: number; origemVaos: "quadro_esquadrias" | "parametrico" } {
  if (esquadrias && esquadrias.length > 0) {
    const areaTotal = esquadrias.reduce((acc, esq) => {
      const qtd = esq.quantidade && esq.quantidade > 0 ? esq.quantidade : 1;
      const areaIndividual = esq.largura_m * esq.altura_m;
      return acc + areaIndividual * qtd;
    }, 0);
    return {
      areaTotalVaosM2: arredondar2Casas(areaTotal),
      origemVaos: "quadro_esquadrias",
    };
  }

  // Dedução paramétrica por ambiente quando a prancha não traz quadro de esquadrias
  let areaTotalParametrica = 0;
  for (const amb of ambientes) {
    const vaoPortaL = estimarVaoPorta(amb.nome);
    const areaPorta = vaoPortaL * 2.1; // Altura padrão de portas: 2,10m
    // Janela estimada para cômodos principais (área >= 5 m²)
    const areaJanela = amb.area_m2 >= 5 ? 1.2 * 1.2 : 0.6 * 0.6; // 1,44m² ou 0,36m²
    areaTotalParametrica += areaPorta + areaJanela;
  }

  return {
    areaTotalVaosM2: arredondar2Casas(areaTotalParametrica),
    origemVaos: "parametrico",
  };
}

/**
 * Calcula o resumo de áreas verticais de paredes: bruta, vãos e líquida.
 */
export function calcularAreaLiquidaParedes(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number,
  esquadrias?: readonly Esquadria[],
): {
  areaBrutaM2: number;
  areaVaosM2: number;
  areaLiquidaM2: number;
  origemVaos: "quadro_esquadrias" | "parametrico";
} {
  const areaBrutaM2 = calcularAreaBrutaParedes(ambientes, peDireitoM);
  const { areaTotalVaosM2, origemVaos } = calcularAreaVaosEsquadrias(
    esquadrias,
    ambientes,
  );
  const areaLiquidaM2 = arredondar2Casas(
    Math.max(0, areaBrutaM2 - areaTotalVaosM2),
  );

  return {
    areaBrutaM2,
    areaVaosM2: areaTotalVaosM2,
    areaLiquidaM2,
    origemVaos,
  };
}

/**
 * Motor de cálculo de Emboço e Reboco Interno (Massa Única):
 * Computa a área de reboco sobre a área líquida de paredes internas com perda SINAPI.
 */
export function calcularEmbocoReboco(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
): ItemCalculo {
  const material = MATERIAIS.EMBOCO_REBOCO_INTERNO;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  if (ambientes.length === 0) {
    const total = totalDeAmbientes ?? 0;
    const causa =
      total === 0
        ? "Nenhum ambiente informado."
        : "Nenhum ambiente com área informada.";
    const textoVazio = `${causa} Área de emboço/reboco = 0m².`;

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

  const { areaBrutaM2, areaVaosM2, areaLiquidaM2, origemVaos } =
    calcularAreaLiquidaParedes(ambientes, peDireitoM, esquadrias);

  const quantidadeComPerda = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaEfetiva),
  );
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);

  const descOrigemVaos =
    origemVaos === "quadro_esquadrias"
      ? "dedução de vãos pelo Quadro de Esquadrias da prancha"
      : "dedução paramétrica normativa de portas e janelas";

  const avisoCustom =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const textoFormatado =
    `Área bruta de paredes [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m² - ${formatarNumeroPtBr(areaVaosM2)}m² (${descOrigemVaos}) = ` +
    `${formatarNumeroPtBr(areaLiquidaM2)}m² de área líquida. ` +
    `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ` +
    `${formatarNumeroPtBr(quantidadeComPerda)}m² de ${material.material}. ` +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;

  const paginas = Array.from(
    new Set(
      ambientes
        .map((a) => a.pagina_origem)
        .filter(
          (p): p is number => typeof p === "number" && Number.isFinite(p),
        ),
    ),
  ).sort((a, b) => a - b);

  const memoriaEstruturada: MemoriaCalculoEstruturada = {
    origem: {
      ambientes: ambientes.map((a) => a.nome),
      paginas: paginas.length > 0 ? paginas : [1],
      classeDado: "derivado",
    },
    grandezaBase: areaLiquidaM2,
    unidadeBase: "m²",
    perdaAplicadaPercentual: percentualPerda,
    grandezaComPerda: quantidadeComPerda,
    composicao: {
      fonte: material.fonte,
      consumoPorUnidade: material.consumoPorUnidade,
      unidadeConsumo: "m²",
      dataVigencia: material.dataAtualizacao,
    },
    textoFormatado,
  };

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade: quantidadeComPerda,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: "media",
  };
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
): ItemCalculo {
  const material = MATERIAIS.PINTURA_ACRILICA;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  if (ambientes.length === 0) {
    const total = totalDeAmbientes ?? 0;
    const causa =
      total === 0
        ? "Nenhum ambiente informado."
        : "Nenhum ambiente com área informada.";
    const textoVazio = `${causa} Área de pintura = 0m².`;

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

  const { areaVaosM2, areaLiquidaM2, origemVaos } =
    calcularAreaLiquidaParedes(ambientes, peDireitoM, esquadrias);

  const quantidadeComPerda = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaEfetiva),
  );
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);

  const descOrigemVaos =
    origemVaos === "quadro_esquadrias"
      ? "dedução pelo Quadro de Esquadrias da prancha"
      : "dedução paramétrica normativa de vãos";

  const avisoCustom =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const textoFormatado =
    `Área líquida de paredes internas (${formatarNumeroPtBr(areaLiquidaM2)}m², deduzindo ${formatarNumeroPtBr(areaVaosM2)}m² de vãos via ${descOrigemVaos}, pé-direito ${formatarNumeroPtBr(peDireitoM)}m) ` +
    `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ` +
    `${formatarNumeroPtBr(quantidadeComPerda)}m² de ${material.material}. ` +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;

  const paginas = Array.from(
    new Set(
      ambientes
        .map((a) => a.pagina_origem)
        .filter(
          (p): p is number => typeof p === "number" && Number.isFinite(p),
        ),
    ),
  ).sort((a, b) => a - b);

  const memoriaEstruturada: MemoriaCalculoEstruturada = {
    origem: {
      ambientes: ambientes.map((a) => a.nome),
      paginas: paginas.length > 0 ? paginas : [1],
      classeDado: "derivado",
    },
    grandezaBase: areaLiquidaM2,
    unidadeBase: "m²",
    perdaAplicadaPercentual: percentualPerda,
    grandezaComPerda: quantidadeComPerda,
    composicao: {
      fonte: material.fonte,
      consumoPorUnidade: material.consumoPorUnidade,
      unidadeConsumo: "m²",
      dataVigencia: material.dataAtualizacao,
    },
    textoFormatado,
  };

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade: quantidadeComPerda,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: "media",
  };
}
