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
  type DetalhePerimetroAmbiente,
} from "@/lib/quantificador/geometria";
import {
  arredondar2Casas,
  calcularPerimetroLiquidoAmbiente,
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

  const textoFormatado =
    `Perímetro líquido derivado dos ambientes [${parcelas}] = ` +
    `${formatarNumeroPtBr(perimetroBaseM)}m linear. ` +
    `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ` +
    `${formatarNumeroPtBr(quantidadeComPerda)}m de ${material.material}. ` +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}). ` +
    `Nota: Valor derivado geometricamente da área com proporção ortogonal (4×√Área) e desconto normativo de portas.`;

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
    perdaAplicadaPercentual: percentualPerda,
    grandezaComPerda: quantidadeComPerda,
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
    quantidade: quantidadeComPerda,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: "media",
  };
}
