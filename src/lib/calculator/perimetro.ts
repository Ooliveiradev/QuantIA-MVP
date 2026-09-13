import type { ItemCalculo, MemoriaCalculoEstruturada } from "@/types/calculo";
import type { Ambiente, NivelConfianca } from "@/types/extraction";
import type { Material } from "@/types/material";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

export type AmbienteParaRodape = Pick<Ambiente, "nome"> & {
  area_m2: number;
  pagina_origem?: number | null;
  tipo_acabamento_informado?: string | null;
  confianca?: NivelConfianca;
};

export {
  arredondar2Casas,
  arredondar4Casas,
  estimarPerimetroBruto,
  estimarVaoPorta,
  calcularPerimetroLiquidoAmbiente,
  calcularComprimentoSoleiras,
  calcularComprimentoPeitoris,
  type DetalhePerimetroAmbiente,
} from "@/lib/quantificador/geometria";
import {
  arredondar2Casas,
  calcularPerimetroLiquidoAmbiente,
  calcularComprimentoSoleiras,
  calcularComprimentoPeitoris,
  estimarVaoPorta,
} from "@/lib/quantificador/geometria";

/**
 * Motor de cálculo de Rodapé Linear (Issue #94):
 * Determina o total linear de rodapé derivado geometricamente da área dos ambientes,
 * deduzindo vãos de portas, aplicando perdas lineares e gerando memória auditável.
 */
export function calcularRodapeLinear(
  ambientes: AmbienteParaRodape[],
  margemPerdaGlobal?: number,
  materialCustom?: Material,
  totalDeAmbientes?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const material = materialCustom ?? MATERIAIS.RODAPE_CERAMICO;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  if (ambientes.length === 0) {
    const total = totalDeAmbientes ?? 0;
    const causa =
      total === 0
        ? "Nenhum ambiente informado."
        : "Nenhum ambiente com área informada.";
    const textoVazio = `${causa} Extensão total = 0m de ${material.material}.`;
    return {
      material: material.material,
      unidade: material.unidade,
      quantidade: 0,
      quantidadeProjeto: 0,
      quantidadeCompra: 0,
      modoCalculo,
      memoria: textoVazio,
      memoriaEstruturada: {
        origem: {
          ambientes: [],
          paginas: [],
          classeDado: "derivado",
        },
        grandezaBase: 0,
        unidadeBase: "m",
        perdaAplicadaPercentual: 0,
        grandezaComPerda: 0,
        quantidadeProjeto: 0,
        quantidadeCompra: 0,
        modoCalculo,
        textoFormatado: textoVazio,
      },
      confianca: "media",
    };
  }

  const detalhes = ambientes.map((amb) =>
    calcularPerimetroLiquidoAmbiente(amb.nome, amb.area_m2, amb.pagina_origem),
  );

  const perimetroBaseM = arredondar2Casas(
    detalhes.reduce((acc, d) => acc + d.perimetroLiquidoM, 0),
  );
  const quantidadeComPerda = arredondar2Casas(
    perimetroBaseM * (1 + perdaEfetiva),
  );
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const quantidade =
    modoCalculo === "sinapi_oficial" ? perimetroBaseM : quantidadeComPerda;

  const parcelas = detalhes
    .map(
      (d) =>
        `${d.nome} (${formatarNumeroPtBr(d.areaM2)}m² → bruto ${formatarNumeroPtBr(d.perimetroBrutoM)}m - vão ${formatarNumeroPtBr(d.vaoPortaM)}m = ${formatarNumeroPtBr(d.perimetroLiquidoM)}m)`,
    )
    .join("; ");

  const avisoCustom =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(perimetroBaseM)}m. `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ${formatarNumeroPtBr(quantidadeComPerda)}m de ${material.material}. `;

  const textoFormatado =
    `Perímetro líquido derivado dos ambientes [${parcelas}] = ` +
    `${formatarNumeroPtBr(perimetroBaseM)}m linear. ` +
    detalheModo +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}). ` +
    `Nota: Valor derivado geometricamente da área com dedução de portas (portas não levam rodapé no piso).`;

  const paginas = Array.from(
    new Set(
      detalhes
        .map((d) => d.paginaOrigem)
        .filter(
          (p): p is number => typeof p === "number" && Number.isFinite(p),
        ),
    ),
  ).sort((a, b) => a - b);

  const memoriaEstruturada: MemoriaCalculoEstruturada = {
    origem: {
      ambientes: detalhes.map((d) => d.nome),
      paginas: paginas.length > 0 ? paginas : [1],
      classeDado: "derivado",
    },
    grandezaBase: perimetroBaseM,
    unidadeBase: "m",
    perdaAplicadaPercentual:
      modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
    grandezaComPerda: quantidade,
    quantidadeProjeto: perimetroBaseM,
    quantidadeCompra: quantidadeComPerda,
    modoCalculo,
    composicao: {
      fonte: material.fonte,
      consumoPorUnidade: material.consumoPorUnidade,
      unidadeConsumo: "m",
      dataVigencia: material.dataAtualizacao,
    },
    textoFormatado,
  };

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade,
    quantidadeProjeto: perimetroBaseM,
    quantidadeCompra: quantidadeComPerda,
    modoCalculo,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: "media",
  };
}

/**
 * Motor de cálculo de Soleiras de Granito (SINAPI 88497):
 * Determina o comprimento total de soleiras na transição de pisos em portas.
 */
export function calcularSoleirasPortas(
  esquadrias?: readonly import("@/types/extraction").Esquadria[],
  ambientes: AmbienteParaRodape[] = [],
  margemPerdaGlobal?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const material = MATERIAIS.SOLEIRA_GRANITO;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  let compProjeto = 0;
  let totalPortas = 0;

  if (esquadrias && esquadrias.length > 0) {
    const portas = esquadrias.filter((e) => e.tipo === "porta");
    compProjeto = calcularComprimentoSoleiras(
      portas.flatMap((p) => Array(p.quantidade || 1).fill(p.largura_m)),
    );
    totalPortas = portas.reduce((acc, p) => acc + (p.quantidade || 1), 0);
  } else {
    // Estimativa paramétrica: 1 porta por ambiente
    const larguras = ambientes.map((a) => estimarVaoPorta(a.nome));
    compProjeto = calcularComprimentoSoleiras(larguras);
    totalPortas = ambientes.length;
  }

  const compCompra = arredondar2Casas(compProjeto * (1 + perdaEfetiva));
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const quantidade =
    modoCalculo === "sinapi_oficial" ? compProjeto : compCompra;

  const textoFormatado =
    `Soleiras em granito polido L=15cm para ${totalPortas} porta(s) = ` +
    `${formatarNumeroPtBr(compProjeto)}m linear. ` +
    (modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(compProjeto)}m. `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda = ${formatarNumeroPtBr(compCompra)}m. `) +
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
        paginas: [1],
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
 * Motor de cálculo de Peitoris de Granito com Pingadeira (SINAPI 88499):
 * Determina o comprimento total de peitoris sob janelas.
 */
export function calcularPeitorisJanelas(
  esquadrias?: readonly import("@/types/extraction").Esquadria[],
  ambientes: AmbienteParaRodape[] = [],
  margemPerdaGlobal?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const material = MATERIAIS.PEITORIL_GRANITO;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;

  let compProjeto = 0;
  let totalJanelas = 0;

  if (esquadrias && esquadrias.length > 0) {
    const janelas = esquadrias.filter((e) => e.tipo === "janela");
    compProjeto = calcularComprimentoPeitoris(
      janelas.flatMap((j) => Array(j.quantidade || 1).fill(j.largura_m)),
    );
    totalJanelas = janelas.reduce((acc, j) => acc + (j.quantidade || 1), 0);
  } else {
    // Estimativa paramétrica: janelas de 1,20m para cômodos >= 5m² e 0,60m para menores
    const larguras = ambientes.map((a) => (a.area_m2 >= 5 ? 1.2 : 0.6));
    compProjeto = calcularComprimentoPeitoris(larguras);
    totalJanelas = ambientes.length;
  }

  const compCompra = arredondar2Casas(compProjeto * (1 + perdaEfetiva));
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);
  const quantidade =
    modoCalculo === "sinapi_oficial" ? compProjeto : compCompra;

  const textoFormatado =
    `Peitoris em granito polido com pingadeira para ${totalJanelas} janela(s) = ` +
    `${formatarNumeroPtBr(compProjeto)}m linear (transpasse de 5cm cada extremidade). ` +
    (modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(compProjeto)}m. `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda = ${formatarNumeroPtBr(compCompra)}m. `) +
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
        paginas: [1],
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

