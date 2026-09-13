import type { Ambiente, Esquadria, NivelConfianca } from "@/types/extraction";
import type {
  ItemCalculo,
  MemoriaCalculoEstruturada,
  ResultadoCalculo,
} from "@/types/calculo";
import type { Material } from "@/types/material";
import type { ScopeItemId } from "@/types/scope";
import { resolverMaterialDoAcabamento } from "@/lib/calculator/acabamento";
import {
  MATERIAIS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import {
  calcularConfiancaAmbiente,
  combinarConfiancas,
} from "@/lib/auditor/confianca";
import { calcularRodapeLinear } from "@/lib/calculator/perimetro";
import {
  calcularEmbocoReboco,
  calcularPinturaInterna,
} from "@/lib/calculator/paredes";

/**
 * Opções de parametrização do motor de cálculo de quantitativos.
 */
export interface OpcoesCalculo {
  readonly scopeItemIds?: readonly ScopeItemId[];
  /** Margem de perda global configurável (ex: 0.10 para 10%), sobrescrevendo a perda padrão (Issue #132). */
  readonly margemPerdaGlobal?: number;
  /** Pé-direito padrão em metros (default: 2.70m) (Issue #132). */
  readonly peDireitoM?: number;
  /** Quadro de esquadrias da prancha para dedução precisa de vãos de paredes. */
  readonly esquadrias?: readonly Esquadria[];
}

/**
 * Motor de cálculo determinístico: transforma os ambientes extraídos da planta
 * em quantitativos de materiais. Código puro (sem I/O, sem chamadas de rede/IA),
 * para ser testável isoladamente e reutilizável fora do contexto da API.
 *
 * Os ambientes são agrupados pelo acabamento informado na planta (issue #72),
 * e cada grupo recebe a perda do seu próprio material (issue #73).
 * Filtra os materiais retornados de acordo com o escopo selecionado pelo usuário (issue #131).
 * Propaga a confiança determinística de forma ponta a ponta (issue #83).
 */

/** Ambiente cuja área foi de fato extraída da planta. */
type AmbienteComArea = Ambiente & { area_m2: number };

/** Ambientes que compartilham o mesmo material de revestimento. */
interface GrupoDeAcabamento {
  material: Material;
  ambientes: AmbienteComArea[];
  areaBrutaM2: number;
  areaComPerdaM2: number;
  perdaEfetiva: number;
}

export function calcularQuantitativos(
  ambientes: Ambiente[],
  opcoes?: OpcoesCalculo,
): ResultadoCalculo {
  const grupos = agruparPorAcabamento(
    ambientesComArea(ambientes),
    opcoes?.margemPerdaGlobal,
  );

  const areaTotalM2 = somar(grupos, (grupo) => grupo.areaBrutaM2);
  const areaComPerdaM2 = somar(grupos, (grupo) => grupo.areaComPerdaM2);

  const scope = opcoes?.scopeItemIds;
  const deveIncluir = (id: ScopeItemId) => !scope || scope.includes(id);

  const validos = ambientesComArea(ambientes);
  const confiancaGlobal = combinarConfiancas(
    validos.map((a) => a.confianca ?? calcularConfiancaAmbiente(a)),
  );

  const itens: ItemCalculo[] = [];

  if (deveIncluir("piso")) {
    itens.push(...calcularRevestimentos(grupos, ambientes.length));
  }

  if (deveIncluir("rodape")) {
    itens.push(
      calcularRodapeLinear(
        validos,
        opcoes?.margemPerdaGlobal,
        undefined,
        ambientes.length,
      ),
    );
  }

  if (deveIncluir("argamassa")) {
    itens.push(
      calcularConsumoPorArea(
        MATERIAIS.ARGAMASSA_COLANTE_ACIII,
        areaComPerdaM2,
        confiancaGlobal,
        validos,
      ),
    );
  }

  if (deveIncluir("rejunte")) {
    itens.push(
      calcularConsumoPorArea(
        MATERIAIS.REJUNTE,
        areaComPerdaM2,
        confiancaGlobal,
        validos,
      ),
    );
  }

  const peDireitoM = opcoes?.peDireitoM ?? 2.7;

  if (deveIncluir("emboco_reboco")) {
    itens.push(
      calcularEmbocoReboco(
        validos,
        peDireitoM,
        opcoes?.esquadrias,
        opcoes?.margemPerdaGlobal,
        ambientes.length,
      ),
    );
  }

  if (deveIncluir("pintura")) {
    itens.push(
      calcularPinturaInterna(
        validos,
        peDireitoM,
        opcoes?.esquadrias,
        opcoes?.margemPerdaGlobal,
        ambientes.length,
      ),
    );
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
  margemPerdaGlobal?: number,
): GrupoDeAcabamento[] {
  const grupos = new Map<string, GrupoDeAcabamento>();

  for (const ambiente of ambientes) {
    const material = resolverMaterialDoAcabamento(
      ambiente.tipo_acabamento_informado,
    );
    const perdaEfetiva =
      margemPerdaGlobal !== undefined
        ? margemPerdaGlobal
        : material.perdaPadrao;

    const grupo = grupos.get(material.material) ?? {
      material,
      ambientes: [],
      areaBrutaM2: 0,
      areaComPerdaM2: 0,
      perdaEfetiva,
    };

    grupo.ambientes.push(ambiente);
    grupo.areaBrutaM2 += ambiente.area_m2;
    grupos.set(material.material, grupo);
  }

  for (const grupo of grupos.values()) {
    grupo.areaBrutaM2 = arredondar4Casas(grupo.areaBrutaM2);
    grupo.areaComPerdaM2 = arredondar4Casas(
      grupo.areaBrutaM2 * (1 + grupo.perdaEfetiva),
    );
  }

  return [...grupos.values()];
}

function arredondar4Casas(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 10_000) / 10_000;
}

function somar<T>(itens: readonly T[], valor: (item: T) => number): number {
  return arredondar4Casas(
    itens.reduce((total, item) => total + valor(item), 0),
  );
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

  return grupos.map((grupo) => {
    const confiancas = grupo.ambientes.map(
      (a) => a.confianca ?? calcularConfiancaAmbiente(a),
    );

    const textoFormatado = memoriaDoRevestimento(grupo);
    const paginas = Array.from(
      new Set(
        grupo.ambientes
          .map((a) => a.pagina_origem)
          .filter(
            (p): p is number => typeof p === "number" && Number.isFinite(p),
          ),
      ),
    ).sort((a, b) => a - b);

    const memoriaEstruturada: MemoriaCalculoEstruturada = {
      origem: {
        ambientes: grupo.ambientes.map((a) => a.nome),
        paginas: paginas.length > 0 ? paginas : [1],
        classeDado: "lido",
      },
      grandezaBase: grupo.areaBrutaM2,
      unidadeBase: "m²",
      perdaAplicadaPercentual: arredondar4Casas(grupo.perdaEfetiva * 100),
      grandezaComPerda: grupo.areaComPerdaM2,
      composicao: {
        fonte: grupo.material.fonte,
        consumoPorUnidade: grupo.material.consumoPorUnidade,
        unidadeConsumo: grupo.material.unidade,
        dataVigencia: grupo.material.dataAtualizacao,
      },
      textoFormatado,
    };

    return {
      material: grupo.material.material,
      unidade: grupo.material.unidade,
      quantidade: grupo.areaComPerdaM2,
      memoria: textoFormatado,
      memoriaEstruturada,
      confianca: combinarConfiancas(confiancas),
    };
  });
}

function revestimentoVazio(totalDeAmbientes: number): ItemCalculo {
  const causa =
    totalDeAmbientes === 0
      ? "Nenhum ambiente informado."
      : "Nenhum ambiente com área informada.";
  const textoFormatado = `${causa} Área total = 0m² de ${REVESTIMENTO_NAO_ESPECIFICADO.material}.`;

  return {
    material: REVESTIMENTO_NAO_ESPECIFICADO.material,
    unidade: REVESTIMENTO_NAO_ESPECIFICADO.unidade,
    quantidade: 0,
    memoria: textoFormatado,
    memoriaEstruturada: {
      origem: {
        ambientes: [],
        paginas: [],
        classeDado: "lido",
      },
      grandezaBase: 0,
      unidadeBase: "m²",
      perdaAplicadaPercentual: 0,
      grandezaComPerda: 0,
      textoFormatado,
    },
    confianca: "baixa",
  };
}

function memoriaDoRevestimento(grupo: GrupoDeAcabamento): string {
  const { material, ambientes, areaBrutaM2, areaComPerdaM2, perdaEfetiva } =
    grupo;
  const percentualPerda = perdaEfetiva * 100;
  const parcelas = ambientes
    .map(
      (ambiente) =>
        `${ambiente.nome} ${formatarNumeroPtBr(ambiente.area_m2)}m²`,
    )
    .join(" + ");

  const avisoCustomizada =
    perdaEfetiva !== material.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  return (
    `Soma das áreas de ${material.material} (${parcelas}) = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m². ` +
    `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda${avisoCustomizada} = ` +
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
  confianca?: NivelConfianca,
  ambientes: readonly AmbienteComArea[] = [],
): ItemCalculo {
  const quantidade = arredondar4Casas(
    areaComPerdaM2 * material.consumoPorUnidade,
  );
  const { unidade, consumoPorUnidade } = material;

  const textoFormatado =
    `Área com perda (${formatarNumeroPtBr(areaComPerdaM2)}m²) × ` +
    `${formatarNumeroPtBr(consumoPorUnidade)}${unidade}/m² = ` +
    `${formatarNumeroPtBr(quantidade)}${unidade} de ${material.material}. ` +
    procedencia(material);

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
    grandezaBase: areaComPerdaM2,
    unidadeBase: "m²",
    perdaAplicadaPercentual: 0,
    grandezaComPerda: quantidade,
    composicao: {
      fonte: material.fonte,
      consumoPorUnidade: material.consumoPorUnidade,
      unidadeConsumo: `${material.unidade}/m²`,
      dataVigencia: material.dataAtualizacao,
    },
    textoFormatado,
  };

  return {
    material: material.material,
    unidade,
    quantidade,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: confianca ?? "alta",
  };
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
