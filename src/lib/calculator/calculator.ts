import type { Ambiente } from "@/types/extraction";
import type { ItemCalculo, ResultadoCalculo } from "@/types/calculo";
import {
  CONSUMO_ARGAMASSA_KG_M2,
  CONSUMO_REJUNTE_KG_M2,
  PERCENTUAL_PERDA_AREA,
} from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

/**
 * Motor de cálculo determinístico: transforma os ambientes extraídos da planta
 * em quantitativos de materiais. Código puro (sem I/O, sem chamadas de rede/IA),
 * para ser testável isoladamente e reutilizável fora do contexto da API.
 */
export function calcularQuantitativos(ambientes: Ambiente[]): ResultadoCalculo {
  const areaTotalM2 = somarAreas(ambientes);
  const areaComPerdaM2 = areaTotalM2 * (1 + PERCENTUAL_PERDA_AREA);

  const itens: ItemCalculo[] = [
    calcularPiso(ambientes, areaTotalM2, areaComPerdaM2),
    calcularConsumoPorArea({
      areaComPerdaM2,
      indiceConsumo: CONSUMO_ARGAMASSA_KG_M2,
      material: "Argamassa Colante ACIII",
      unidade: "kg",
    }),
    calcularConsumoPorArea({
      areaComPerdaM2,
      indiceConsumo: CONSUMO_REJUNTE_KG_M2,
      material: "Rejunte",
      unidade: "kg",
    }),
  ];

  return { areaTotalM2, areaComPerdaM2, itens };
}

function somarAreas(ambientes: Ambiente[]): number {
  return ambientes.reduce((soma, ambiente) => soma + (ambiente.area_m2 ?? 0), 0);
}

/**
 * Ambientes sem área extraída (`area_m2: null`) são reportados pelo Agente
 * Auditor (`lib/auditor`) e não entram no cálculo do Piso — nem na soma, nem
 * na memória de cálculo, para não sugerir uma quantidade sem base real.
 */
function ambientesComArea(
  ambientes: Ambiente[],
): (Ambiente & { area_m2: number })[] {
  return ambientes.filter(
    (ambiente): ambiente is Ambiente & { area_m2: number } =>
      ambiente.area_m2 !== null,
  );
}

function calcularPiso(
  ambientes: Ambiente[],
  areaTotalM2: number,
  areaComPerdaM2: number,
): ItemCalculo {
  if (ambientes.length === 0) {
    return {
      material: "Piso",
      unidade: "m²",
      quantidade: 0,
      memoria: "Nenhum ambiente informado. Área total = 0m² de Piso.",
    };
  }

  const comArea = ambientesComArea(ambientes);
  if (comArea.length === 0) {
    return {
      material: "Piso",
      unidade: "m²",
      quantidade: 0,
      memoria: "Nenhum ambiente com área informada. Área total = 0m² de Piso.",
    };
  }

  const percentualPerda = PERCENTUAL_PERDA_AREA * 100;
  const parcelas = comArea
    .map(
      (ambiente) =>
        `${ambiente.nome} ${formatarNumeroPtBr(ambiente.area_m2)}m²`,
    )
    .join(" + ");

  const memoria =
    `Soma das áreas (${parcelas}) = ${formatarNumeroPtBr(areaTotalM2)}m². ` +
    `+ ${percentualPerda}% de perda = ${formatarNumeroPtBr(areaComPerdaM2)}m² de Piso.`;

  return {
    material: "Piso",
    unidade: "m²",
    quantidade: areaComPerdaM2,
    memoria,
  };
}

function calcularConsumoPorArea(params: {
  areaComPerdaM2: number;
  indiceConsumo: number;
  material: string;
  unidade: string;
}): ItemCalculo {
  const { areaComPerdaM2, indiceConsumo, material, unidade } = params;
  const quantidade = areaComPerdaM2 * indiceConsumo;

  const memoria =
    `Área com perda (${formatarNumeroPtBr(areaComPerdaM2)}m²) × ` +
    `${formatarNumeroPtBr(indiceConsumo)}${unidade}/m² = ` +
    `${formatarNumeroPtBr(quantidade)}${unidade} de ${material}.`;

  return { material, unidade, quantidade, memoria };
}
