import type { ItemCalculo, MemoriaCalculoEstruturada, ModoCalculo } from "@/types/calculo";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import { isAreaMolhada } from "@/lib/calculator/acabamento";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import {
  arredondar2Casas,
  calcularPerimetroLiquidoAmbiente,
} from "@/lib/quantificador/geometria";
import { normalizarTexto } from "@/lib/texto";

/**
 * Identifica se um ambiente molhado possui área de chuveiro/banho (box),
 * segundo os critérios da NBR 9575.
 * Abrange: banheiros, bwc, sanitários, banhos e suítes.
 * Lavabos comuns são excluídos, a menos que citem ducha ou chuveiro.
 */
export function isBanheiroComBox(nome: string): boolean {
  const norm = normalizarTexto(nome);
  if (norm.includes("chuveiro") || norm.includes("ducha")) {
    return true;
  }
  if (norm.includes("lavabo")) {
    return false;
  }
  return (
    norm.includes("banheiro") ||
    norm.includes("banho") ||
    norm.includes("bwc") ||
    norm.includes("wc") ||
    norm.includes("sanit") ||
    norm.includes("suite")
  );
}

/**
 * Motor determinístico de Impermeabilização de Áreas Molhadas (Pisos, Rodapés e Box de Chuveiro):
 * Referências normativas: SINAPI / Caixa (Composições 98546 e 98547), NBR 9575 e NBR 9574.
 *
 * Componentes de cálculo:
 * 1. Área de Piso: soma da área útil de todas as áreas molhadas (NBR 15575).
 * 2. Rodapé / Meia-cana vertical: perímetro líquido × 0,20m de altura de subida vertical.
 * 3. Box de Chuveiro: para banheiros, 2 paredes de canto de 0,90m de largura subindo de 0,20m até 2,10m
 *    (2 × 0,90m × 1,90m = 3,42 m² por banheiro).
 *
 * Suporte a duas colunas: Qtd. Projeto (takeoff líquido) vs Qtd. Compra (com perdas TCPO).
 */
export function calcularImpermeabilizacao(
  ambientes: readonly AmbienteParaRodape[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const material = MATERIAIS.IMPERMEABILIZACAO_POLIMERICA;
  const perdaEfetiva =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : material.perdaPadrao;
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);

  const areasMolhadas = ambientes.filter((a) => isAreaMolhada(a.nome));

  if (areasMolhadas.length === 0) {
    const total = totalDeAmbientes ?? 0;
    const causa =
      total === 0
        ? "Nenhum ambiente informado."
        : "Nenhum ambiente com área molhada identificado.";
    const textoVazio = `${causa} Área total = 0m² de ${material.material}.`;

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
        unidadeBase: "m²",
        perdaAplicadaPercentual: 0,
        grandezaComPerda: 0,
        quantidadeProjeto: 0,
        quantidadeCompra: 0,
        modoCalculo,
        composicao: {
          fonte: material.fonte,
          consumoPorUnidade: material.consumoPorUnidade,
          unidadeConsumo: "m²/m²",
          dataVigencia: material.dataAtualizacao,
        },
        textoFormatado: textoVazio,
      },
      confianca: "baixa",
    };
  }

  // 1. Área de piso
  const areaPisoMolhadoTotal = arredondar2Casas(
    areasMolhadas.reduce((acc, a) => acc + Math.max(0, a.area_m2), 0),
  );

  // 2. Rodapés molhados (subida vertical h=0,20m sobre o perímetro líquido)
  const detalhes = areasMolhadas.map((amb) =>
    calcularPerimetroLiquidoAmbiente(amb.nome, Math.max(0, amb.area_m2), amb.pagina_origem),
  );

  const perimetroLiquidoTotal = arredondar2Casas(
    detalhes.reduce((acc, d) => acc + d.perimetroLiquidoM, 0),
  );
  const areaRodapeMolhadoTotal = arredondar2Casas(perimetroLiquidoTotal * 0.2);

  // 3. Paredes do box de chuveiro (h=0,20m até h=2,10m = 1,90m de altura útil)
  const banheirosComBox = areasMolhadas.filter(
    (a) => a.area_m2 > 0 && isBanheiroComBox(a.nome),
  );
  const totalBanheirosComBox = banheirosComBox.length;
  // 2 paredes de canto × 0,90m de largura × 1,90m de altura = 3,42 m² por box
  const areaBoxTotal = arredondar2Casas(totalBanheirosComBox * 3.42);

  // Total de projeto
  const areaProjeto = arredondar2Casas(
    areaPisoMolhadoTotal + areaRodapeMolhadoTotal + areaBoxTotal,
  );
  const areaCompra = arredondar2Casas(areaProjeto * (1 + perdaEfetiva));
  const quantidade =
    modoCalculo === "sinapi_oficial" ? areaProjeto : areaCompra;

  const detalhePiso = `${formatarNumeroPtBr(areaPisoMolhadoTotal)}m² de piso`;
  const detalheRodape = `${formatarNumeroPtBr(areaRodapeMolhadoTotal)}m² de rodapés (h=0,20m sobre ${formatarNumeroPtBr(perimetroLiquidoTotal)}m de perímetro)`;
  const detalheBox =
    totalBanheirosComBox > 0
      ? ` + ${formatarNumeroPtBr(areaBoxTotal)}m² de paredes de box (${totalBanheirosComBox} box de chuveiro h=2,10m: 2×0,90×1,90m)`
      : "";

  const avisoCustom =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(areaProjeto)}m² (perdas já embutidas na composição). `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustom} = ${formatarNumeroPtBr(areaCompra)}m² de ${material.material}. `;

  const textoFormatado =
    `Impermeabilização em áreas molhadas (${areasMolhadas.map((a) => a.nome).join(", ")}): ` +
    `${detalhePiso} + ${detalheRodape}${detalheBox} = ` +
    `${formatarNumeroPtBr(areaProjeto)}m² de área total impermeabilizada. ` +
    detalheModo +
    `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;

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
      ambientes: areasMolhadas.map((a) => a.nome),
      paginas: paginas.length > 0 ? paginas : [1],
      classeDado: "derivado",
    },
    grandezaBase: areaProjeto,
    unidadeBase: "m²",
    perdaAplicadaPercentual:
      modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
    grandezaComPerda: quantidade,
    quantidadeProjeto: areaProjeto,
    quantidadeCompra: areaCompra,
    modoCalculo,
    composicao: {
      fonte: material.fonte,
      consumoPorUnidade: material.consumoPorUnidade,
      unidadeConsumo: "m²/m²",
      dataVigencia: material.dataAtualizacao,
    },
    textoFormatado,
  };

  return {
    material: material.material,
    unidade: material.unidade,
    quantidade,
    quantidadeProjeto: areaProjeto,
    quantidadeCompra: areaCompra,
    modoCalculo,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: "alta",
  };
}
