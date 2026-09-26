import type {
  GrandezasFisicas,
  ItemCalculo,
  MemoriaCalculoEstruturada,
  PremissasEstruturaisConfirmadas,
  ResultadoCalculo,
} from "@/types/calculo";
import type { Ambiente, Esquadria, NivelConfianca } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { ScopeItemId } from "@/types/scope";
import {
  resolverMaterialDoAcabamento,
  isAreaMolhadaInterna,
  isAmbienteExterno,
} from "@/lib/calculator/acabamento";
import {
  MATERIAIS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import {
  calcularConfiancaAmbiente,
  combinarConfiancas,
} from "@/lib/auditor/confianca";
import {
  calcularEmbocoReboco,
  calcularPinturaInterna,
  calcularItemVergasContravergas,
  calcularRevestimentoCeramicoParede,
} from "@/lib/calculator/paredes";
import {
  calcularRodapeLinear,
  calcularSoleirasPortas,
  calcularPeitorisJanelas,
} from "@/lib/calculator/perimetro";
import { calcularImpermeabilizacao } from "@/lib/calculator/impermeabilizacao";
import { calcularFachadaExterna } from "@/lib/calculator/fachada";
import { calcularAlvenariaBlocos } from "@/lib/calculator/alvenaria";
import { calcularEstruturaParametrica } from "@/lib/calculator/estrutura";
import { calcularLajeTrelicada } from "@/lib/calculator/laje";
import {
  arredondar4Casas,
  arredondar2Casas,
} from "@/lib/quantificador/geometria";
import { resolverComposicao } from "./resolvedor";
import type { FiltroResolucaoComposicao } from "@/types/composicao";
import type { ModoCalculo } from "@/types/calculo";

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
  /** Filtro de resolução temporal e parâmetros próprios do usuário (Issue #85). */
  readonly filtroResolucao?: FiltroResolucaoComposicao;
  /** Regime orçamentário: Oficial SINAPI (perda zero no takeoff) ou Compra/Canteiro (perdas TCPO). */
  readonly modoCalculo?: ModoCalculo;
  /** Critério de dedução de vãos: SINAPI/TCPO 2,00m² ou integral 100%. */
  readonly criterioDescontoVaos?: "sinapi_normativo" | "integral";
  /** Habilita somente as hipóteses estruturais confirmadas explicitamente. */
  readonly premissasEstruturais?: PremissasEstruturaisConfirmadas;
  readonly areaAlvenariaLiquidaM2?: number;
  readonly areaFachadaLiquidaM2?: number;
  readonly areaRevestimentoParedeM2?: number;
  readonly incluirSoleirasGranito?: boolean;
  readonly incluirPeitorisGranito?: boolean;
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
    (ambientesOriginais
      ? ambientesOriginais.length
      : grandezas.ambientesDetalhados.length);

  const grupos = agruparPorAcabamento(validos, opcoes?.margemPerdaGlobal);

  const areaTotalM2 = somar(grupos, (grupo) => grupo.areaBrutaM2);
  const areaComPerdaM2 = somar(grupos, (grupo) => grupo.areaComPerdaM2);

  const scope = opcoes?.scopeItemIds;
  const deveIncluir = (id: ScopeItemId) => !scope || scope.includes(id);

  const confiancaGlobal = combinarConfiancas(
    validos.map((a) => a.confianca ?? calcularConfiancaAmbiente(a)),
  );

  const modoCalculo = opcoes?.modoCalculo ?? "compra_canteiro";
  const itens: ItemCalculo[] = [];

  if (deveIncluir("piso")) {
    itens.push(...calcularRevestimentos(grupos, totalDeAmbientes, modoCalculo));
  }

  if (deveIncluir("rodape")) {
    itens.push(
      calcularRodapeLinear(
        validos,
        opcoes?.margemPerdaGlobal,
        undefined,
        totalDeAmbientes,
        modoCalculo,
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
        areaTotalM2,
        modoCalculo,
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
        areaTotalM2,
        modoCalculo,
      ),
    );
  }

  if (deveIncluir("impermeabilizacao")) {
    const itemImpermeabilizacao = calcularImpermeabilizacao(
      validos,
      opcoes?.margemPerdaGlobal,
      totalDeAmbientes,
      modoCalculo,
    );
    if (
      (itemImpermeabilizacao.quantidadeProjeto ?? 0) > 0 ||
      (scope && scope.includes("impermeabilizacao"))
    ) {
      itens.push(itemImpermeabilizacao);
    }
  }

  const peDireitoM = opcoes?.peDireitoM ?? grandezas.peDireitoM.valor ?? 2.7;

  if (deveIncluir("emboco_reboco")) {
    const ambientesParaEmboco = deveIncluir("fachada")
      ? validos.filter((a) => !isAmbienteExterno(a.nome))
      : validos;

    const esquadriasParaEmboco =
      opcoes?.esquadrias && opcoes.esquadrias.some((e) => Boolean(e.ambiente))
        ? opcoes.esquadrias.filter(
            (e) =>
              !e.ambiente ||
              (deveIncluir("fachada") ? !isAmbienteExterno(e.ambiente) : true),
          )
        : opcoes?.esquadrias;

    itens.push(
      calcularEmbocoReboco(
        ambientesParaEmboco,
        peDireitoM,
        esquadriasParaEmboco,
        opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
        modoCalculo,
        opcoes?.criterioDescontoVaos,
      ),
    );
  }

  if (deveIncluir("revestimento_parede")) {
    itens.push(
      ...calcularRevestimentoCeramicoParede(
        validos,
        peDireitoM,
        opcoes?.esquadrias,
        opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
        modoCalculo,
        opcoes?.criterioDescontoVaos,
        opcoes?.areaRevestimentoParedeM2,
      ),
    );
  }

  if (deveIncluir("fachada")) {
    itens.push(
      ...calcularFachadaExterna(
        validos,
        peDireitoM,
        opcoes?.esquadrias,
        opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
        modoCalculo,
        opcoes?.criterioDescontoVaos,
        {
          exigirItensZeradosSeVazio: Boolean(
            scope && scope.includes("fachada"),
          ),
          areaFachadaInformadaM2: opcoes?.areaFachadaLiquidaM2,
        },
      ),
    );
  }

  if (deveIncluir("pintura")) {
    const areaRevestimento = opcoes?.areaRevestimentoParedeM2;
    const temRevestimentoConfirmado =
      deveIncluir("revestimento_parede") &&
      areaRevestimento !== undefined &&
      Number.isFinite(areaRevestimento) &&
      areaRevestimento > 0;
    let ambientesParaPintura = validos;
    if (temRevestimentoConfirmado) {
      ambientesParaPintura = ambientesParaPintura.filter(
        (a) => !isAreaMolhadaInterna(a.nome),
      );
    }
    if (deveIncluir("fachada")) {
      ambientesParaPintura = ambientesParaPintura.filter(
        (a) => !isAmbienteExterno(a.nome),
      );
    }

    const esquadriasParaPintura =
      opcoes?.esquadrias && opcoes.esquadrias.some((e) => Boolean(e.ambiente))
        ? opcoes.esquadrias.filter(
            (e) =>
              (!temRevestimentoConfirmado ||
                !e.ambiente ||
                !isAreaMolhadaInterna(e.ambiente)) &&
              (!deveIncluir("fachada") ||
                !e.ambiente ||
                !isAmbienteExterno(e.ambiente)),
          )
        : opcoes?.esquadrias;

    itens.push(
      calcularPinturaInterna(
        ambientesParaPintura,
        peDireitoM,
        esquadriasParaPintura,
        opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
        modoCalculo,
        opcoes?.criterioDescontoVaos,
      ),
    );
  }

  if (deveIncluir("alvenaria")) {
    itens.push(
      ...calcularAlvenariaBlocos(
        validos,
        peDireitoM,
        opcoes?.esquadrias,
        opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
        modoCalculo,
        opcoes?.criterioDescontoVaos,
        {
          exigirItensZeradosSeVazio: Boolean(
            scope && scope.includes("alvenaria"),
          ),
          areaAlvenariaInformadaM2: opcoes?.areaAlvenariaLiquidaM2,
        },
      ),
    );
  }

  // 6. Disciplina Estrutural (Issue #87, #85 e Peça 1 Fase 3)
  if (deveIncluir("estrutura")) {
    const temConcreto = (grandezas.volumeConcretoEstruturalM3?.valor ?? 0) > 0;
    const temAco = (grandezas.massaAcoEstruturalKg?.valor ?? 0) > 0;
    const temFormas = (grandezas.areaFormasEstruturalM2?.valor ?? 0) > 0;

    // Cada grandeza lida tem precedência sobre a hipótese correspondente.
    if (temConcreto || temAco || temFormas) {
      itens.push(
        ...normalizarItensLegados(
          calcularEstrutura(grandezas, opcoes?.filtroResolucao),
          modoCalculo,
          opcoes?.margemPerdaGlobal,
        ),
      );
    }

    if (
      opcoes?.premissasEstruturais?.estimativaEstrutura &&
      validos.length > 0
    ) {
      const [concreto, vigas, pilares, acoCA50, acoCA60, formas] =
        calcularEstruturaParametrica(validos, peDireitoM, opcoes?.esquadrias, {
          modoCalculo,
          margemPerdaGlobal: opcoes?.margemPerdaGlobal,
          totalDeAmbientes,
          filtroResolucao: opcoes?.filtroResolucao,
          volumeConcretoReferenciaM3: temConcreto
            ? grandezas.volumeConcretoEstruturalM3?.valor
            : undefined,
        });
      if (!temConcreto) itens.push(concreto, vigas, pilares);
      if (!temAco) itens.push(acoCA50, acoCA60);
      if (!temFormas) itens.push(formas);
    }

    const areaLaje = opcoes?.premissasEstruturais?.areaLajeTrelicadaM2;
    if (areaLaje !== undefined && Number.isFinite(areaLaje) && areaLaje > 0) {
      const [laje, concretoCapa, malha] = calcularLajeTrelicada(validos, {
        areaLajeConfirmadaM2: areaLaje,
        modoCalculo,
        margemPerdaGlobal: opcoes?.margemPerdaGlobal,
        totalDeAmbientes,
        filtroResolucao: opcoes?.filtroResolucao,
      });
      itens.push(laje, malha);
      // O volume estrutural global lido pode incluir a capa. Evita contabilizar concreto duas vezes.
      if (!temConcreto) itens.push(concretoCapa);
    }
  }

  // 7. Disciplina Elétrica (Issue #87 e #85)
  if (deveIncluir("eletrica")) {
    itens.push(
      ...normalizarItensLegados(
        calcularEletrica(grandezas, opcoes?.filtroResolucao),
        modoCalculo,
        opcoes?.margemPerdaGlobal,
      ),
    );
  }

  // 8. Disciplina Hidrossanitária (Issue #87 e #85)
  if (deveIncluir("hidrossanitario")) {
    itens.push(
      ...normalizarItensLegados(
        calcularHidrossanitario(grandezas, opcoes?.filtroResolucao),
        modoCalculo,
        opcoes?.margemPerdaGlobal,
      ),
    );
  }

  // 9. Insumos complementares de vedação e esquadrias (quando houver esquadrias)
  if (opcoes?.esquadrias && opcoes.esquadrias.length > 0) {
    if (!scope || scope.includes("estrutura")) {
      itens.push(
        calcularItemVergasContravergas(
          opcoes.esquadrias,
          validos,
          opcoes?.margemPerdaGlobal,
          modoCalculo,
        ),
      );
    }
    if (
      (!scope || scope.includes("rodape")) &&
      opcoes?.incluirSoleirasGranito
    ) {
      itens.push(
        calcularSoleirasPortas(
          opcoes.esquadrias,
          validos,
          opcoes?.margemPerdaGlobal,
          modoCalculo,
        ),
      );
    }
    if (
      (!scope || scope.includes("rodape")) &&
      opcoes?.incluirPeitorisGranito
    ) {
      itens.push(
        calcularPeitorisJanelas(
          opcoes.esquadrias,
          validos,
          opcoes?.margemPerdaGlobal,
          modoCalculo,
        ),
      );
    }
  }

  return { areaTotalM2, areaComPerdaM2, modoCalculo, itens };
}

/** Preserva medição e compra nos itens de disciplinas com fórmulas legadas. */
function normalizarItensLegados(
  itens: ItemCalculo[],
  modoCalculo: ModoCalculo,
  margemPerdaGlobal?: number,
): ItemCalculo[] {
  return itens.map((item) => {
    const mem = item.memoriaEstruturada;
    const projeto = mem?.grandezaBase ?? item.quantidade;
    const compra =
      mem && mem.perdaAplicadaPercentual > 0 && margemPerdaGlobal !== undefined
        ? arredondar2Casas(projeto * (1 + margemPerdaGlobal))
        : item.quantidade;
    const quantidade = modoCalculo === "sinapi_oficial" ? projeto : compra;
    const houveOverride =
      margemPerdaGlobal !== undefined && mem && mem.perdaAplicadaPercentual > 0;
    const descricao =
      modoCalculo === "compra_canteiro" && !houveOverride
        ? item.memoria
        : `${item.material}: grandeza de projeto registrada. Fonte: ${mem?.composicao?.fonte ?? "não informada"}.`;
    const memoria = `${descricao} Medição de projeto: ${formatarNumeroPtBr(projeto)} ${item.unidade}; compra: ${formatarNumeroPtBr(compra)} ${item.unidade}${houveOverride ? ` (perda global configurada: ${formatarNumeroPtBr(margemPerdaGlobal * 100)}%)` : ""}.`;
    return {
      ...item,
      quantidade,
      quantidadeProjeto: projeto,
      quantidadeCompra: compra,
      modoCalculo,
      memoria,
      memoriaEstruturada: mem && {
        ...mem,
        perdaAplicadaPercentual:
          modoCalculo === "sinapi_oficial"
            ? 0
            : projeto > 0
              ? arredondar2Casas((compra / projeto - 1) * 100)
              : 0,
        grandezaComPerda: quantidade,
        quantidadeProjeto: projeto,
        quantidadeCompra: compra,
        modoCalculo,
        textoFormatado: memoria,
      },
    };
  });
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
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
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

    const qtdProjeto = grupo.areaBrutaM2;
    const qtdCompra = grupo.areaComPerdaM2;
    const quantidade =
      modoCalculo === "sinapi_oficial" ? qtdProjeto : qtdCompra;

    const memoriaEstruturada: MemoriaCalculoEstruturada = {
      origem: {
        ambientes: grupo.ambientes.map((a) => a.nome),
        paginas: paginas.length > 0 ? paginas : [1],
        classeDado: "lido",
      },
      grandezaBase: grupo.areaBrutaM2,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial"
          ? 0
          : arredondar4Casas(grupo.perdaEfetiva * 100),
      grandezaComPerda: quantidade,
      quantidadeProjeto: qtdProjeto,
      quantidadeCompra: qtdCompra,
      modoCalculo,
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
      quantidade,
      quantidadeProjeto: qtdProjeto,
      quantidadeCompra: qtdCompra,
      modoCalculo,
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
    quantidadeProjeto: 0,
    quantidadeCompra: 0,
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
      quantidadeProjeto: 0,
      quantidadeCompra: 0,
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
  ambientes: ReadonlyArray<{
    nome: string;
    pagina_origem?: number | null;
  }> = [],
  areaBrutaBaseM2?: number,
  modoCalculo: import("@/types/calculo").ModoCalculo = "compra_canteiro",
): ItemCalculo {
  const baseLiquida = areaBrutaBaseM2 ?? areaComPerdaM2;
  const qtdProjeto = arredondar4Casas(baseLiquida * material.consumoPorUnidade);
  const qtdCompra = arredondar4Casas(
    areaComPerdaM2 * material.consumoPorUnidade,
  );
  const quantidade = modoCalculo === "sinapi_oficial" ? qtdProjeto : qtdCompra;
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
    grandezaBase: baseLiquida,
    unidadeBase: "m²",
    perdaAplicadaPercentual: 0,
    grandezaComPerda: quantidade,
    quantidadeProjeto: qtdProjeto,
    quantidadeCompra: qtdCompra,
    modoCalculo,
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
    unidade: material.unidade,
    quantidade,
    quantidadeProjeto: qtdProjeto,
    quantidadeCompra: qtdCompra,
    modoCalculo,
    memoria: textoFormatado,
    memoriaEstruturada,
    confianca: confianca ?? "alta",
  };
}

function procedencia(material: Material): string {
  return `Fonte do índice: ${material.fonte} (atualizado em ${material.dataAtualizacao}).`;
}

function calcularEstrutura(
  grandezas: GrandezasFisicas,
  filtroResolucao?: FiltroResolucaoComposicao,
): ItemCalculo[] {
  const itens: ItemCalculo[] = [];
  const gConcreto = grandezas.volumeConcretoEstruturalM3;

  if (gConcreto && gConcreto.valor > 0) {
    const compConcreto = resolverComposicao("94970", filtroResolucao);
    const perdaConcreto = 0.03;
    const volComPerda = arredondar2Casas(gConcreto.valor * (1 + perdaConcreto));
    const textoConcreto = `Volume de concreto (${formatarNumeroPtBr(gConcreto.valor)}m³) + perda de 3% = ${formatarNumeroPtBr(volComPerda)}m³ de Concreto Usinado Fck 30 MPa (${compConcreto?.procedenciaExplicativa ?? "SINAPI 94970"}).`;

    itens.push({
      material: "Concreto Usinado Fck 30 MPa",
      unidade: "m³",
      quantidade: volComPerda,
      memoria: textoConcreto,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Estrutura Global"],
          paginas: [1],
          classeDado: gConcreto.origem === "lido" ? "lido" : "derivado",
        },
        grandezaBase: gConcreto.valor,
        unidadeBase: "m³",
        perdaAplicadaPercentual: 3,
        grandezaComPerda: volComPerda,
        composicao: {
          fonte: compConcreto?.procedenciaExplicativa ?? "SINAPI / Caixa 94970",
          codigo: "94970",
          descricao: compConcreto?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "m³/m³",
          dataVigencia: compConcreto?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: textoConcreto,
      },
      confianca: "alta",
    });
  }

  const gAco = grandezas.massaAcoEstruturalKg;
  if (gAco && gAco.valor > 0) {
    const compAco = resolverComposicao("92762", filtroResolucao);
    const perdaAco = 0.07;
    const massaComPerda = arredondar2Casas(gAco.valor * (1 + perdaAco));
    const textoAco = `Massa de armadura (${formatarNumeroPtBr(gAco.valor)}kg) + perda de 7% = ${formatarNumeroPtBr(massaComPerda)}kg de Aço CA-50 (${compAco?.procedenciaExplicativa ?? "SINAPI 92762"}).`;

    itens.push({
      material: "Armação de Aço CA-50",
      unidade: "kg",
      quantidade: massaComPerda,
      memoria: textoAco,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Estrutura Global"],
          paginas: [1],
          classeDado: gAco.origem === "lido" ? "lido" : "derivado",
        },
        grandezaBase: gAco.valor,
        unidadeBase: "kg",
        perdaAplicadaPercentual: 7,
        grandezaComPerda: massaComPerda,
        composicao: {
          fonte: compAco?.procedenciaExplicativa ?? "SINAPI / Caixa 92762",
          codigo: "92762",
          descricao: compAco?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "kg/kg",
          dataVigencia: compAco?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: textoAco,
      },
      confianca: "alta",
    });
  }

  const gFormas = grandezas.areaFormasEstruturalM2;
  if (gFormas && gFormas.valor > 0) {
    const compFormas = resolverComposicao("92412", filtroResolucao);
    const perdaFormas = 0.05;
    const formasComPerda = arredondar2Casas(gFormas.valor * (1 + perdaFormas));
    const textoFormas = `Área de contato (${formatarNumeroPtBr(gFormas.valor)}m²) + perda de 5% = ${formatarNumeroPtBr(formasComPerda)}m² de Formas de Madeira Resinada (${compFormas?.procedenciaExplicativa ?? "SINAPI 92412"}).`;

    itens.push({
      material: "Formas de Madeira Resinada 12mm",
      unidade: "m²",
      quantidade: formasComPerda,
      memoria: textoFormas,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Estrutura Global"],
          paginas: [1],
          classeDado: gFormas.origem === "lido" ? "lido" : "derivado",
        },
        grandezaBase: gFormas.valor,
        unidadeBase: "m²",
        perdaAplicadaPercentual: 5,
        grandezaComPerda: formasComPerda,
        composicao: {
          fonte: compFormas?.procedenciaExplicativa ?? "SINAPI / Caixa 92412",
          codigo: "92412",
          descricao: compFormas?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "m²/m²",
          dataVigencia: compFormas?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: textoFormas,
      },
      confianca: "alta",
    });
  }

  return itens;
}

function calcularEletrica(
  grandezas: GrandezasFisicas,
  filtroResolucao?: FiltroResolucaoComposicao,
): ItemCalculo[] {
  const itens: ItemCalculo[] = [];

  if (
    grandezas.totalPontosEletricos &&
    grandezas.totalPontosEletricos.valor > 0
  ) {
    const compPonto = resolverComposicao("91946", filtroResolucao);
    const pts = grandezas.totalPontosEletricos.valor;
    const texto = `Total de ${pts} ponto(s) elétrico(s) extraído(s) da prancha elétrica (${compPonto?.procedenciaExplicativa ?? "SINAPI 91946"}).`;

    itens.push({
      material: "Pontos de Tomada e Iluminação",
      unidade: "un",
      quantidade: pts,
      memoria: texto,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Instalação Elétrica"],
          paginas: [1],
          classeDado: "lido",
        },
        grandezaBase: pts,
        unidadeBase: "un",
        perdaAplicadaPercentual: 0,
        grandezaComPerda: pts,
        composicao: {
          fonte: compPonto?.procedenciaExplicativa ?? "SINAPI / Caixa 91946",
          codigo: "91946",
          descricao: compPonto?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "un/un",
          dataVigencia: compPonto?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: texto,
      },
      confianca: "alta",
    });
  }

  if (
    grandezas.comprimentoEletrodutosM &&
    grandezas.comprimentoEletrodutosM.valor > 0
  ) {
    const compEletro = resolverComposicao("91834", filtroResolucao);
    const mBase = grandezas.comprimentoEletrodutosM.valor;
    const mComPerda = arredondar2Casas(mBase * 1.05);
    const texto = `Comprimento de eletroduto (${formatarNumeroPtBr(mBase)}m) + perda de 5% = ${formatarNumeroPtBr(mComPerda)}m de Eletroduto Flexível PVC DN 25mm (${compEletro?.procedenciaExplicativa ?? "SINAPI 91834"}).`;

    itens.push({
      material: "Eletroduto Flexível Corrugado PVC DN 25mm",
      unidade: "m",
      quantidade: mComPerda,
      memoria: texto,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Instalação Elétrica"],
          paginas: [1],
          classeDado: "lido",
        },
        grandezaBase: mBase,
        unidadeBase: "m",
        perdaAplicadaPercentual: 5,
        grandezaComPerda: mComPerda,
        composicao: {
          fonte: compEletro?.procedenciaExplicativa ?? "SINAPI / Caixa 91834",
          codigo: "91834",
          descricao: compEletro?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "m/m",
          dataVigencia: compEletro?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: texto,
      },
      confianca: "alta",
    });
  }

  if (
    grandezas.comprimentoCabosEletricosM &&
    grandezas.comprimentoCabosEletricosM.valor > 0
  ) {
    const compCabo = resolverComposicao("91926", filtroResolucao);
    const mBase = grandezas.comprimentoCabosEletricosM.valor;
    const mComPerda = arredondar2Casas(mBase * 1.05);
    const texto = `Comprimento de condutores (${formatarNumeroPtBr(mBase)}m) + perda de 5% = ${formatarNumeroPtBr(mComPerda)}m de Cabo de Cobre Flexível 2,5mm² (${compCabo?.procedenciaExplicativa ?? "SINAPI 91926"}).`;

    itens.push({
      material: "Cabo de Cobre Flexível 2,5mm²",
      unidade: "m",
      quantidade: mComPerda,
      memoria: texto,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Instalação Elétrica"],
          paginas: [1],
          classeDado: "lido",
        },
        grandezaBase: mBase,
        unidadeBase: "m",
        perdaAplicadaPercentual: 5,
        grandezaComPerda: mComPerda,
        composicao: {
          fonte: compCabo?.procedenciaExplicativa ?? "SINAPI / Caixa 91926",
          codigo: "91926",
          descricao: compCabo?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "m/m",
          dataVigencia: compCabo?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: texto,
      },
      confianca: "alta",
    });
  }

  return itens;
}

function calcularHidrossanitario(
  grandezas: GrandezasFisicas,
  filtroResolucao?: FiltroResolucaoComposicao,
): ItemCalculo[] {
  const itens: ItemCalculo[] = [];

  if (grandezas.tubulacaoEsgotoM && grandezas.tubulacaoEsgotoM.valor > 0) {
    const compEsgoto = resolverComposicao("89714", filtroResolucao);
    const mBase = grandezas.tubulacaoEsgotoM.valor;
    const mComPerda = arredondar2Casas(mBase * 1.05);
    const texto = `Tubulação de esgoto (${formatarNumeroPtBr(mBase)}m) + perda de 5% = ${formatarNumeroPtBr(mComPerda)}m de Tubo PVC Esgoto DN 100mm (${compEsgoto?.procedenciaExplicativa ?? "SINAPI 89714"}).`;

    itens.push({
      material: "Tubo PVC Esgoto DN 100mm",
      unidade: "m",
      quantidade: mComPerda,
      memoria: texto,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Instalação Hidrossanitária"],
          paginas: [1],
          classeDado: "lido",
        },
        grandezaBase: mBase,
        unidadeBase: "m",
        perdaAplicadaPercentual: 5,
        grandezaComPerda: mComPerda,
        composicao: {
          fonte: compEsgoto?.procedenciaExplicativa ?? "SINAPI / Caixa 89714",
          codigo: "89714",
          descricao: compEsgoto?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "m/m",
          dataVigencia: compEsgoto?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: texto,
      },
      confianca: "alta",
    });
  }

  if (grandezas.tubulacaoAguaFriaM && grandezas.tubulacaoAguaFriaM.valor > 0) {
    const compAgua = resolverComposicao("89356", filtroResolucao);
    const mBase = grandezas.tubulacaoAguaFriaM.valor;
    const mComPerda = arredondar2Casas(mBase * 1.05);
    const texto = `Tubulação de água fria (${formatarNumeroPtBr(mBase)}m) + perda de 5% = ${formatarNumeroPtBr(mComPerda)}m de Tubo PVC Soldável DN 25mm (${compAgua?.procedenciaExplicativa ?? "SINAPI 89356"}).`;

    itens.push({
      material: "Tubo PVC Soldável Água Fria DN 25mm",
      unidade: "m",
      quantidade: mComPerda,
      memoria: texto,
      memoriaEstruturada: {
        origem: {
          ambientes: ["Instalação Hidrossanitária"],
          paginas: [1],
          classeDado: "lido",
        },
        grandezaBase: mBase,
        unidadeBase: "m",
        perdaAplicadaPercentual: 5,
        grandezaComPerda: mComPerda,
        composicao: {
          fonte: compAgua?.procedenciaExplicativa ?? "SINAPI / Caixa 89356",
          codigo: "89356",
          descricao: compAgua?.composicao.descricao,
          consumoPorUnidade: 1,
          unidadeConsumo: "m/m",
          dataVigencia: compAgua?.dataVigenciaUtilizada ?? "2026-09-01",
        },
        textoFormatado: texto,
      },
      confianca: "alta",
    });
  }

  return itens;
}
