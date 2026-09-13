import type {
  GrandezasFisicas,
  ItemCalculo,
  MemoriaCalculoEstruturada,
  ResultadoCalculo,
} from "@/types/calculo";
import type { Ambiente, Esquadria, NivelConfianca } from "@/types/extraction";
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
import { arredondar4Casas } from "@/lib/quantificador/geometria";

/**
 * Opções de parametrização para o Agente de Composições.
 */
export interface OpcoesComposicoes {
  readonly scopeItemIds?: readonly ScopeItemId[];
  /** Margem de perda global configurável (ex: 0.10 para 10%), sobrescrevendo a perda padrão (Issue #132). */
  readonly margemPerdaGlobal?: number;
  /** Pé-direito padrão em metros (default: 2.70m). */
  readonly peDireitoM?: number;
  /** Quadro de esquadrias da prancha para dedução de vãos de paredes. */
  readonly esquadrias?: readonly Esquadria[];
  /** Total de ambientes informados na planta (para relatar casos de nenhum com área legível). */
  readonly totalAmbientesInformados?: number;
}

interface GrupoDeAcabamento {
  material: Material;
  ambientes: Array<{
    nome: string;
    area_m2: number;
    pagina_origem?: number | null;
    confianca?: NivelConfianca;
    tipo_acabamento_informado?: string | null;
  }>;
  areaBrutaM2: number;
  areaComPerdaM2: number;
  perdaEfetiva: number;
}

/**
 * Agente de Composições (Issue #90):
 * Transforma grandezas físicas puras (m², m, m³, un) em quantitativos de materiais,
 * aplicando perdas específicas de insumos, consumos normativos (SINAPI / TCPO)
 * e gerando memórias de cálculo auditáveis.
 */
export function aplicarComposicoes(
  grandezas: GrandezasFisicas,
  opcoes?: OpcoesComposicoes,
  ambientesOriginais?: readonly Ambiente[],
): ResultadoCalculo {
  // Constrói lista de ambientes válidos com área a partir dos ambientes originais ou dos detalhados nas grandezas
  const validos = ambientesOriginais
    ? ambientesOriginais.filter(
        (a): a is Ambiente & { area_m2: number } => a.area_m2 !== null,
      )
    : grandezas.ambientesDetalhados.map((d) => ({
        nome: d.nome,
        area_m2: d.areaM2,
        tipo_acabamento_informado: d.tipoAcabamento,
        pagina_origem: d.paginaOrigem,
        confianca: d.confianca,
      }));

  const totalDeAmbientes =
    opcoes?.totalAmbientesInformados ??
    (ambientesOriginais ? ambientesOriginais.length : grandezas.ambientesDetalhados.length);

  const grupos = agruparPorAcabamento(validos, opcoes?.margemPerdaGlobal);

  const areaTotalM2 = somar(grupos, (grupo) => grupo.areaBrutaM2);
  const areaComPerdaM2 = somar(grupos, (grupo) => grupo.areaComPerdaM2);

  const scope = opcoes?.scopeItemIds;
  const deveIncluir = (id: ScopeItemId) => !scope || scope.includes(id);

  const confiancaGlobal = combinarConfiancas(
    validos.map((a) => a.confianca ?? calcularConfiancaAmbiente(a)),
  );

  const itens: ItemCalculo[] = [];

  if (deveIncluir("piso")) {
    itens.push(...calcularRevestimentos(grupos, totalDeAmbientes));
  }

  if (deveIncluir("rodape")) {
    itens.push(
      calcularRodapeLinear(
        validos,
        opcoes?.margemPerdaGlobal,
        undefined,
        totalDeAmbientes,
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

  const peDireitoM = opcoes?.peDireitoM ?? grandezas.peDireitoM.valor ?? 2.7;

  if (deveIncluir("emboco_reboco")) {
    itens.push(
      calcularEmbocoReboco(
        validos,
        peDireitoM,
        opcoes?.esquadrias,
        opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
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
        totalDeAmbientes,
      ),
    );
  }

  return { areaTotalM2, areaComPerdaM2, itens };
}

function agruparPorAcabamento(
  ambientes: Array<{
    nome: string;
    area_m2: number;
    tipo_acabamento_informado?: string | null;
    pagina_origem?: number | null;
    confianca?: NivelConfianca;
  }>,
  margemPerdaGlobal?: number,
): GrupoDeAcabamento[] {
  const grupos = new Map<string, GrupoDeAcabamento>();

  for (const ambiente of ambientes) {
    const material = resolverMaterialDoAcabamento(
      ambiente.tipo_acabamento_informado ?? null,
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

function somar<T>(itens: readonly T[], valor: (item: T) => number): number {
  return arredondar4Casas(
    itens.reduce((total, item) => total + valor(item), 0),
  );
}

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

function calcularConsumoPorArea(
  material: Material,
  areaComPerdaM2: number,
  confianca?: NivelConfianca,
  ambientes: ReadonlyArray<{ nome: string; pagina_origem?: number | null }> = [],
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

function procedencia(material: Material): string {
  return `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;
}
