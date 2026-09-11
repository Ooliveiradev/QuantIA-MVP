import type { Ambiente } from "@/types/extraction";
import type { ItemCalculo, ResultadoCalculo } from "@/types/calculo";
import type { Material } from "@/types/material";
import type { ScopeItemId } from "@/types/scope";
import { resolverMaterialDoAcabamento } from "@/lib/calculator/acabamento";
import {
  MATERIAIS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

/**
 * Opções de parametrização do motor de cálculo de quantitativos.
 */
export interface OpcoesCalculo {
  readonly scopeItemIds?: readonly ScopeItemId[];
}

/**
 * Motor de cálculo determinístico: transforma os ambientes extraídos da planta
 * em quantitativos de materiais. Código puro (sem I/O, sem chamadas de rede/IA),
 * para ser testável isoladamente e reutilizável fora do contexto da API.
 *
 * Os ambientes são agrupados pelo acabamento informado na planta (issue #72),
 * e cada grupo recebe a perda do seu próprio material (issue #73).
 * Filtra os materiais retornados de acordo com o escopo selecionado pelo usuário (issue #131).
 */

/** Ambiente cuja área foi de fato extraída da planta. */
type AmbienteComArea = Ambiente & { area_m2: number };

/** Ambientes que compartilham o mesmo material de revestimento. */
interface GrupoDeAcabamento {
  material: Material;
  ambientes: AmbienteComArea[];
  areaBrutaM2: number;
  areaComPerdaM2: number;
}

export function calcularQuantitativos(
  ambientes: Ambiente[],
  opcoes?: OpcoesCalculo,
): ResultadoCalculo {
  const grupos = agruparPorAcabamento(ambientesComArea(ambientes));

  const areaTotalM2 = somar(grupos, (grupo) => grupo.areaBrutaM2);
  const areaComPerdaM2 = somar(grupos, (grupo) => grupo.areaComPerdaM2);

  const scope = opcoes?.scopeItemIds;
  const deveIncluir = (id: ScopeItemId) => !scope || scope.includes(id);

  const itens: ItemCalculo[] = [];

  if (deveIncluir("piso")) {
    itens.push(...calcularRevestimentos(grupos, ambientes.length));
  }

  if (deveIncluir("argamassa")) {
    itens.push(
      calcularConsumoPorArea(MATERIAIS.ARGAMASSA_COLANTE_ACIII, areaComPerdaM2),
    );
  }

  if (deveIncluir("rejunte")) {
    itens.push(calcularConsumoPorArea(MATERIAIS.REJUNTE, areaComPerdaM2));
  }

  return { areaTotalM2, areaComPerdaM2, itens };
}

/**
 * Ambientes sem área extraída (`area_m2: null`) são reportados pelo Agente
 * Auditor (`lib/auditor`) e não entram no cálculo — nem na soma, nem na memória
 * de cálculo, para não sugerir uma quantidade sem base real.
 */
function ambientesComArea(ambientes: Ambiente[]): AmbienteComArea[] {
  return ambientes.filter(
    (ambiente): ambiente is AmbienteComArea => ambiente.area_m2 !== null,
  );
}

/**
 * Agrupa por material resolvido, preservando a ordem em que os acabamentos
 * aparecem na planta — a tabela fica na sequência que o orçamentista leu.
 */
function agruparPorAcabamento(
  ambientes: AmbienteComArea[],
): GrupoDeAcabamento[] {
  const grupos = new Map<string, GrupoDeAcabamento>();

  for (const ambiente of ambientes) {
    const material = resolverMaterialDoAcabamento(
      ambiente.tipo_acabamento_informado,
    );
    const grupo = grupos.get(material.material) ?? {
      material,
      ambientes: [],
      areaBrutaM2: 0,
      areaComPerdaM2: 0,
    };

    grupo.ambientes.push(ambiente);
    grupo.areaBrutaM2 += ambiente.area_m2;
    grupos.set(material.material, grupo);
  }

  for (const grupo of grupos.values()) {
    grupo.areaComPerdaM2 = grupo.areaBrutaM2 * (1 + grupo.material.perdaPadrao);
  }

  return [...grupos.values()];
}

function somar<T>(itens: readonly T[], valor: (item: T) => number): number {
  return itens.reduce((total, item) => total + valor(item), 0);
}

/**
 * Uma linha por acabamento. Sem nenhum grupo, devolve a linha zerada de "Piso"
 * para que o dashboard sempre tenha o que exibir — e a memória diz qual dos dois
 * casos ocorreu: nenhum ambiente na planta, ou nenhum deles com área legível.
 */
function calcularRevestimentos(
  grupos: GrupoDeAcabamento[],
  totalDeAmbientes: number,
): ItemCalculo[] {
  if (grupos.length === 0) {
    return [revestimentoVazio(totalDeAmbientes)];
  }

  return grupos.map((grupo) => ({
    material: grupo.material.material,
    unidade: grupo.material.unidade,
    quantidade: grupo.areaComPerdaM2,
    memoria: memoriaDoRevestimento(grupo),
  }));
}

function revestimentoVazio(totalDeAmbientes: number): ItemCalculo {
  const causa =
    totalDeAmbientes === 0
      ? "Nenhum ambiente informado."
      : "Nenhum ambiente com área informada.";

  return {
    material: REVESTIMENTO_NAO_ESPECIFICADO.material,
    unidade: REVESTIMENTO_NAO_ESPECIFICADO.unidade,
    quantidade: 0,
    memoria: `${causa} Área total = 0m² de ${REVESTIMENTO_NAO_ESPECIFICADO.material}.`,
  };
}

function memoriaDoRevestimento(grupo: GrupoDeAcabamento): string {
  const { material, ambientes, areaBrutaM2, areaComPerdaM2 } = grupo;
  const percentualPerda = material.perdaPadrao * 100;
  const parcelas = ambientes
    .map(
      (ambiente) =>
        `${ambiente.nome} ${formatarNumeroPtBr(ambiente.area_m2)}m²`,
    )
    .join(" + ");

  return (
    `Soma das áreas de ${material.material} (${parcelas}) = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m². ` +
    `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda = ` +
    `${formatarNumeroPtBr(areaComPerdaM2)}m² de ${material.material}. ` +
    procedencia(material)
  );
}

/**
 * Consumo proporcional à área já com perda (argamassa, rejunte). A perda não é
 * reaplicada aqui: esses materiais têm `perdaPadrao: 0` justamente porque a base
 * de cálculo deles já a incorpora.
 */
function calcularConsumoPorArea(
  material: Material,
  areaComPerdaM2: number,
): ItemCalculo {
  const quantidade = areaComPerdaM2 * material.consumoPorUnidade;
  const { unidade, consumoPorUnidade } = material;

  const memoria =
    `Área com perda (${formatarNumeroPtBr(areaComPerdaM2)}m²) × ` +
    `${formatarNumeroPtBr(consumoPorUnidade)}${unidade}/m² = ` +
    `${formatarNumeroPtBr(quantidade)}${unidade} de ${material.material}. ` +
    procedencia(material);

  return { material: material.material, unidade, quantidade, memoria };
}

/**
 * Procedência do índice, anexada a toda memória de cálculo (issue #73).
 *
 * Sem isso, "5 kg/m²" é um número sem dono: o orçamentista não consegue julgar
 * se confia nele nem saber de quando é.
 */
function procedencia(material: Material): string {
  return `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;
}
