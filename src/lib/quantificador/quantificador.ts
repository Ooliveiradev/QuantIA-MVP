import type {
  DetalheAmbienteFisico,
  GrandezaEsquadrias,
  GrandezaPisoPorAcabamento,
  GrandezasFisicas,
  GrandezaValor,
  ItemEsquadriaCalculada,
} from "@/types/calculo";
import type { Ambiente, Esquadria } from "@/types/extraction";
import {
  calcularConfiancaAmbiente,
  combinarConfiancas,
} from "@/lib/auditor/confianca";
import {
  arredondar2Casas,
  arredondar4Casas,
  calcularPerimetroLiquidoAmbiente,
  estimarPerimetroBruto,
  estimarVaoPorta,
} from "./geometria";

/**
 * Opções de entrada para o Agente Quantificador.
 */
export interface OpcoesQuantificador {
  /** Pé-direito informado pelo usuário ou obtido em corte (m). Default: 2.70m. */
  readonly peDireitoM?: number;
  /** Quadro de esquadrias lido na prancha (portas e janelas). */
  readonly esquadrias?: readonly Esquadria[];
  /** Dados estruturais complementares (Issue #87). */
  readonly estrutural?: import("@/types/multidocumento").ExtracaoEstrutural | null;
  /** Dados elétricos complementares (Issue #87). */
  readonly eletrico?: import("@/types/multidocumento").ExtracaoEletrico | null;
  /** Dados hidrossanitários complementares (Issue #87). */
  readonly hidrossanitario?: import("@/types/multidocumento").ExtracaoHidrossanitario | null;
}

/**
 * Ambiente com área extraída garantida (área !== null).
 */
export type AmbienteValido = Ambiente & { area_m2: number };

/**
 * Agente Quantificador (Issue #90 e #91):
 * Módulo puro responsável por calcular grandezas físicas reais do edifício:
 * - Áreas de piso (m²)
 * - Perímetros bruto e líquido (m)
 * - Pé-direito e volumes (m e m³)
 * - Áreas brutas e líquidas de paredes verticais (m²)
 * - Contagem e dimensões de esquadrias (un e m²)
 *
 * Módulo 100% puro: ZERO referência a composições de mercado, SINAPI ou perdas de materiais.
 */
export function quantificarGrandezas(
  ambientes: Ambiente[],
  opcoes?: OpcoesQuantificador,
): GrandezasFisicas {
  const validos = ambientesComArea(ambientes);
  const peDireito = opcoes?.peDireitoM ?? 2.7;
  const foiPeDireitoInformado = opcoes?.peDireitoM !== undefined;

  const confiancaGlobal = combinarConfiancas(
    validos.map((a) => a.confianca ?? calcularConfiancaAmbiente(a)),
  );

  // 1. Áreas de piso agrupadas pelo acabamento informado
  const pisosPorAcabamento = agruparPisosPorAcabamento(validos);

  // 2. Área total de piso
  const areaTotalPisoValor = somar(validos, (a) => a.area_m2);
  const paginasValidas = extrairPaginas(validos);

  const areaTotalPisoM2: GrandezaValor = {
    valor: areaTotalPisoValor,
    unidade: "m²",
    origem: "lido",
    confianca: confiancaGlobal,
    ambientes: validos.map((a) => a.nome),
    paginas: paginasValidas,
    detalhes: `Soma das áreas lidas de ${validos.length} ambiente(s).`,
  };

  // 3. Perímetros dos ambientes
  const detalhesPerimetro = validos.map((a) =>
    calcularPerimetroLiquidoAmbiente(a.nome, a.area_m2, a.pagina_origem),
  );

  const somaPerimetroBruto = arredondar2Casas(
    detalhesPerimetro.reduce((acc, d) => acc + d.perimetroBrutoM, 0),
  );
  const somaPerimetroLiquido = arredondar2Casas(
    detalhesPerimetro.reduce((acc, d) => acc + d.perimetroLiquidoM, 0),
  );

  const perimetroBrutoTotalM: GrandezaValor = {
    valor: somaPerimetroBruto,
    unidade: "m",
    origem: "derivado",
    confianca: "media",
    ambientes: validos.map((a) => a.nome),
    paginas: paginasValidas,
    detalhes: "Estimado parametricamente por proporção ortogonal (4 × √área).",
  };

  const perimetroLiquidoTotalM: GrandezaValor = {
    valor: somaPerimetroLiquido,
    unidade: "m",
    origem: "derivado",
    confianca: "media",
    ambientes: validos.map((a) => a.nome),
    paginas: paginasValidas,
    detalhes: "Perímetro bruto deduzindo vãos de portas por tipologia de cômodo.",
  };

  // 4. Pé-direito
  const peDireitoM: GrandezaValor = {
    valor: peDireito,
    unidade: "m",
    origem: foiPeDireitoInformado ? "informado_usuario" : "derivado",
    confianca: foiPeDireitoInformado ? "alta" : "media",
    detalhes: foiPeDireitoInformado
      ? "Informado nas premissas de obra."
      : "Valor padrão normativo sugerido (2,70m).",
  };

  // 5. Esquadrias (contagem e vãos)
  const esquadrias = quantificarEsquadrias(opcoes?.esquadrias, validos);

  // 6. Paredes verticais
  const areaParedesBruta = arredondar2Casas(somaPerimetroBruto * peDireito);
  const areaParedesLiquida = arredondar2Casas(
    Math.max(0, areaParedesBruta - esquadrias.areaTotalVaosM2),
  );

  const areaParedesBrutaM2: GrandezaValor = {
    valor: areaParedesBruta,
    unidade: "m²",
    origem: "derivado",
    confianca: "media",
    ambientes: validos.map((a) => a.nome),
    paginas: paginasValidas,
    detalhes: `Perímetro bruto total (${somaPerimetroBruto}m) × pé-direito (${peDireito}m).`,
  };

  const areaParedesLiquidaM2: GrandezaValor = {
    valor: areaParedesLiquida,
    unidade: "m²",
    origem: "derivado",
    confianca: "media",
    ambientes: validos.map((a) => a.nome),
    paginas: paginasValidas,
    detalhes:
      esquadrias.areaDescontoVaosNormativoM2 === 0 &&
      esquadrias.areaTotalVaosM2 > 0
        ? `Área bruta (${areaParedesBruta}m²) com 0,00m² deduzidos segundo norma SINAPI/TCPO (${esquadrias.areaTotalVaosM2}m² de vãos ≤ 2,00m² compensam requadração).`
        : `Área bruta (${areaParedesBruta}m²) − dedução normativa SINAPI/TCPO (${esquadrias.areaDescontoVaosNormativoM2}m²).`,
  };

  // 7. Volume total
  const volumeTotalM3: GrandezaValor = {
    valor: arredondar2Casas(areaTotalPisoValor * peDireito),
    unidade: "m³",
    origem: "derivado",
    confianca: confiancaGlobal,
    ambientes: validos.map((a) => a.nome),
    paginas: paginasValidas,
    detalhes: `Área total de piso (${areaTotalPisoValor}m²) × pé-direito (${peDireito}m).`,
  };

  // 8. Detalhamento por ambiente individual
  const ambientesDetalhados: DetalheAmbienteFisico[] = validos.map((amb) => {
    const pBruto = estimarPerimetroBruto(amb.area_m2);
    const vaoPorta = estimarVaoPorta(amb.nome);
    const pLiquido = arredondar2Casas(Math.max(0, pBruto - vaoPorta));
    const aParedesBruta = arredondar2Casas(pBruto * peDireito);
    // Vão estimado do ambiente individual
    const vaoAmbM2 = arredondar2Casas(
      vaoPorta * 2.1 + (amb.area_m2 >= 5 ? 1.44 : 0.36),
    );
    const aParedesLiquida = arredondar2Casas(
      Math.max(0, aParedesBruta - vaoAmbM2),
    );
    const volumeAmb = arredondar2Casas(amb.area_m2 * peDireito);
    const confianca = amb.confianca ?? calcularConfiancaAmbiente(amb);

    return {
      nome: amb.nome,
      areaM2: amb.area_m2,
      tipoAcabamento: amb.tipo_acabamento_informado ?? null,
      perimetroBrutoM: pBruto,
      vaoPortaM: vaoPorta,
      perimetroLiquidoM: pLiquido,
      peDireitoM: peDireito,
      areaParedesBrutaM2: aParedesBruta,
      areaParedesLiquidaM2: aParedesLiquida,
      volumeM3: volumeAmb,
      paginaOrigem: amb.pagina_origem,
      confianca,
    };
  });

  // 9. Grandezas de disciplinas complementares (Issue #87)
  let volumeConcretoEstruturalM3: GrandezaValor | undefined;
  let massaAcoEstruturalKg: GrandezaValor | undefined;
  let areaFormasEstruturalM2: GrandezaValor | undefined;

  if (opcoes?.estrutural) {
    const est = opcoes.estrutural;
    const vol = est.volumeConcretoTotalM3 ?? (est.elementos.length > 0 ? somar(est.elementos, (e) => e.volumeM3) : 0);
    if (vol > 0) {
      volumeConcretoEstruturalM3 = {
        valor: arredondar2Casas(vol),
        unidade: "m³",
        origem: est.volumeConcretoTotalM3 ? "lido" : "derivado",
        confianca: "alta",
        detalhes: "Volume de concreto usinado extraído do projeto estrutural.",
      };

      const massaAco = est.massaTotalAcoKg ?? (est.taxaAcoKgM3 ? vol * est.taxaAcoKgM3 : somar(est.elementos, (e) => e.armaduraKg ?? 0));
      if (massaAco > 0) {
        massaAcoEstruturalKg = {
          valor: arredondar2Casas(massaAco),
          unidade: "kg",
          origem: est.massaTotalAcoKg ? "lido" : "derivado",
          confianca: "alta",
          detalhes: "Massa de armadura de aço CA-50 extraída do projeto estrutural.",
        };
      }

      const formas = est.areaFormasM2 ?? somar(est.elementos, (e) => e.areaFormasM2 ?? 0);
      if (formas > 0) {
        areaFormasEstruturalM2 = {
          valor: arredondar2Casas(formas),
          unidade: "m²",
          origem: est.areaFormasM2 ? "lido" : "derivado",
          confianca: "alta",
          detalhes: "Área de contato de formas de madeira extraída do projeto estrutural.",
        };
      }
    }
  }

  let totalPontosEletricos: GrandezaValor | undefined;
  let comprimentoEletrodutosM: GrandezaValor | undefined;
  let comprimentoCabosEletricosM: GrandezaValor | undefined;

  if (opcoes?.eletrico) {
    const el = opcoes.eletrico;
    if (el.totalPontosTomadaIluminacao > 0) {
      totalPontosEletricos = {
        valor: el.totalPontosTomadaIluminacao,
        unidade: "un",
        origem: "lido",
        confianca: "alta",
        detalhes: "Contagem de pontos elétricos lida do projeto elétrico.",
      };
    }
    if (el.comprimentoEletrodutosM > 0) {
      comprimentoEletrodutosM = {
        valor: arredondar2Casas(el.comprimentoEletrodutosM),
        unidade: "m",
        origem: "lido",
        confianca: "alta",
        detalhes: "Metragem linear de eletrodutos flexíveis lida do projeto elétrico.",
      };
    }
    if (el.comprimentoCabosFiosM > 0) {
      comprimentoCabosEletricosM = {
        valor: arredondar2Casas(el.comprimentoCabosFiosM),
        unidade: "m",
        origem: "lido",
        confianca: "alta",
        detalhes: "Metragem linear de condutores de cobre lida do projeto elétrico.",
      };
    }
  }

  let tubulacaoEsgotoM: GrandezaValor | undefined;
  let tubulacaoAguaFriaM: GrandezaValor | undefined;

  if (opcoes?.hidrossanitario) {
    const hid = opcoes.hidrossanitario;
    if (hid.comprimentoTubulacaoEsgotoM > 0) {
      tubulacaoEsgotoM = {
        valor: arredondar2Casas(hid.comprimentoTubulacaoEsgotoM),
        unidade: "m",
        origem: "lido",
        confianca: "alta",
        detalhes: "Metragem linear de tubulação de esgoto PVC lida do projeto hidrossanitário.",
      };
    }
    if (hid.comprimentoTubulacaoAguaFriaM > 0) {
      tubulacaoAguaFriaM = {
        valor: arredondar2Casas(hid.comprimentoTubulacaoAguaFriaM),
        unidade: "m",
        origem: "lido",
        confianca: "alta",
        detalhes: "Metragem linear de tubulação de água fria PVC lida do projeto hidrossanitário.",
      };
    }
  }

  return {
    pisosPorAcabamento,
    areaTotalPisoM2,
    perimetroBrutoTotalM,
    perimetroLiquidoTotalM,
    peDireitoM,
    areaParedesBrutaM2,
    areaParedesLiquidaM2,
    esquadrias,
    volumeTotalM3,
    ambientesDetalhados,
    volumeConcretoEstruturalM3,
    massaAcoEstruturalKg,
    areaFormasEstruturalM2,
    totalPontosEletricos,
    comprimentoEletrodutosM,
    comprimentoCabosEletricosM,
    tubulacaoEsgotoM,
    tubulacaoAguaFriaM,
  };
}

function ambientesComArea(ambientes: Ambiente[]): AmbienteValido[] {
  return ambientes.filter(
    (a): a is AmbienteValido => typeof a.area_m2 === "number",
  );
}

function extrairPaginas(ambientes: readonly Ambiente[]): number[] {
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

function somar<T>(itens: readonly T[], valor: (item: T) => number): number {
  return arredondar4Casas(
    itens.reduce((total, item) => total + valor(item), 0),
  );
}

function agruparPisosPorAcabamento(
  ambientes: AmbienteValido[],
): GrandezaPisoPorAcabamento[] {
  const grupos = new Map<string, GrandezaPisoPorAcabamento>();

  for (const amb of ambientes) {
    const chave = amb.tipo_acabamento_informado?.trim() || "__SEM_ESPECIFICACAO__";
    const confianca = amb.confianca ?? calcularConfiancaAmbiente(amb);

    const existente = grupos.get(chave);
    if (!existente) {
      grupos.set(chave, {
        acabamento: amb.tipo_acabamento_informado?.trim() || null,
        areaM2: amb.area_m2,
        ambientes: [amb.nome],
        paginas: amb.pagina_origem ? [amb.pagina_origem] : [1],
        confianca,
      });
    } else {
      existente.areaM2 = arredondar4Casas(existente.areaM2 + amb.area_m2);
      existente.ambientes.push(amb.nome);
      if (amb.pagina_origem && !existente.paginas.includes(amb.pagina_origem)) {
        existente.paginas.push(amb.pagina_origem);
        existente.paginas.sort((a, b) => a - b);
      }
      existente.confianca = combinarConfiancas([existente.confianca, confianca]);
    }
  }

  return [...grupos.values()];
}

function quantificarEsquadrias(
  esquadrias: readonly Esquadria[] | undefined,
  ambientes: readonly AmbienteValido[],
): GrandezaEsquadrias {
  if (esquadrias && esquadrias.length > 0) {
    let totalPortas = 0;
    let totalJanelas = 0;
    let vaoPortasM2 = 0;
    let vaoJanelasM2 = 0;
    let vaoPortasLinearM = 0;
    let areaDescontoNormativoTotal = 0;
    let compVergas = 0;
    let compContravergas = 0;
    let compSoleiras = 0;
    let compPeitoris = 0;

    const itens: ItemEsquadriaCalculada[] = esquadrias.map((esq) => {
      const qtd = esq.quantidade && esq.quantidade > 0 ? esq.quantidade : 1;
      const areaUnitaria = esq.largura_m * esq.altura_m;
      const areaVaoTotal = arredondar2Casas(areaUnitaria * qtd);
      const isPorta = esq.tipo === "porta";

      // Regra dos 2,00m² SINAPI/TCPO:
      const excesso = Math.max(0, areaUnitaria - 2.0);
      areaDescontoNormativoTotal += excesso * qtd;

      // Vergas (portas e janelas, 20cm transpasse cada lado)
      compVergas += (esq.largura_m + 0.4) * qtd;

      if (isPorta) {
        totalPortas += qtd;
        vaoPortasM2 += areaVaoTotal;
        vaoPortasLinearM += esq.largura_m * qtd;
        compSoleiras += esq.largura_m * qtd;
      } else {
        totalJanelas += qtd;
        vaoJanelasM2 += areaVaoTotal;
        // Contravergas e peitoris sob janelas
        compContravergas += (esq.largura_m + 0.4) * qtd;
        compPeitoris += (esq.largura_m + 0.1) * qtd;
      }

      return {
        tipo: esq.tipo,
        identificador: esq.codigo,
        larguraM: esq.largura_m,
        alturaM: esq.altura_m,
        quantidade: qtd,
        areaVaoTotalM2: areaVaoTotal,
        ambiente: esq.ambiente,
      };
    });

    const areaTotalVaosM2 = arredondar2Casas(vaoPortasM2 + vaoJanelasM2);

    return {
      totalPortas,
      totalJanelas,
      totalUnidades: totalPortas + totalJanelas,
      vaoPortasM2: arredondar2Casas(vaoPortasM2),
      vaoJanelasM2: arredondar2Casas(vaoJanelasM2),
      areaTotalVaosM2,
      areaDescontoVaosNormativoM2: arredondar2Casas(areaDescontoNormativoTotal),
      vaoPortasLinearM: arredondar2Casas(vaoPortasLinearM),
      comprimentoVergasM: arredondar2Casas(compVergas),
      comprimentoContravergasM: arredondar2Casas(compContravergas),
      comprimentoSoleirasM: arredondar2Casas(compSoleiras),
      comprimentoPeitorisM: arredondar2Casas(compPeitoris),
      origemVaos: "quadro_esquadrias",
      itens,
    };
  }

  // Dedução paramétrica quando a prancha não traz quadro de esquadrias
  let totalPortas = 0;
  let totalJanelas = 0;
  let vaoPortasM2 = 0;
  let vaoJanelasM2 = 0;
  let vaoPortasLinearM = 0;
  let areaDescontoNormativoTotal = 0;
  let compVergas = 0;
  let compContravergas = 0;
  let compSoleiras = 0;
  let compPeitoris = 0;
  const itens: ItemEsquadriaCalculada[] = [];

  for (const amb of ambientes) {
    const vaoPortaL = estimarVaoPorta(amb.nome);
    const areaPorta = arredondar2Casas(vaoPortaL * 2.1);
    const largJanela = amb.area_m2 >= 5 ? 1.2 : 0.6;
    const areaJanela = amb.area_m2 >= 5 ? 1.44 : 0.36;

    totalPortas += 1;
    totalJanelas += 1;
    vaoPortasM2 += areaPorta;
    vaoJanelasM2 += areaJanela;
    vaoPortasLinearM += vaoPortaL;

    const excessoPorta = Math.max(0, areaPorta - 2.0);
    const excessoJanela = Math.max(0, areaJanela - 2.0);
    areaDescontoNormativoTotal += excessoPorta + excessoJanela;

    compVergas += (vaoPortaL + 0.4) + (largJanela + 0.4);
    compContravergas += (largJanela + 0.4);
    compSoleiras += vaoPortaL;
    compPeitoris += (largJanela + 0.1);

    itens.push({
      tipo: "porta",
      larguraM: vaoPortaL,
      alturaM: 2.1,
      quantidade: 1,
      areaVaoTotalM2: areaPorta,
      ambiente: amb.nome,
    });

    itens.push({
      tipo: "janela",
      larguraM: largJanela,
      alturaM: largJanela,
      quantidade: 1,
      areaVaoTotalM2: areaJanela,
      ambiente: amb.nome,
    });
  }

  const areaTotalVaosM2 = arredondar2Casas(vaoPortasM2 + vaoJanelasM2);

  return {
    totalPortas,
    totalJanelas,
    totalUnidades: totalPortas + totalJanelas,
    vaoPortasM2: arredondar2Casas(vaoPortasM2),
    vaoJanelasM2: arredondar2Casas(vaoJanelasM2),
    areaTotalVaosM2,
    areaDescontoVaosNormativoM2: arredondar2Casas(areaDescontoNormativoTotal),
    vaoPortasLinearM: arredondar2Casas(vaoPortasLinearM),
    comprimentoVergasM: arredondar2Casas(compVergas),
    comprimentoContravergasM: arredondar2Casas(compContravergas),
    comprimentoSoleirasM: arredondar2Casas(compSoleiras),
    comprimentoPeitorisM: arredondar2Casas(compPeitoris),
    origemVaos: "parametrico",
    itens,
  };
}
