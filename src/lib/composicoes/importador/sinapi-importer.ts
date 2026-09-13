import type { Composicao, InsumoComposicao } from "@/types/composicao";

export interface RegistroSinapiBruto {
  codigoComposicao: string;
  descricaoComposicao: string;
  unidadeComposicao: string;
  mesAnoVigencia: string; // Ex: "2026-09" ou "09/2026"
  estadoUF?: string;
  codigoInsumo?: string;
  descricaoInsumo?: string;
  unidadeInsumo?: string;
  coeficienteInsumo?: number | string;
  perdaPadraoInsumo?: number | string;
}

export interface ResultadoImportacaoSinapi {
  sucesso: boolean;
  totalRegistrosLidos: number;
  totalComposicoesProcessadas: number;
  composicoes: Composicao[];
  erros: string[];
}

/**
 * Normaliza datas de vigência para o padrão ISO AAAA-MM-01.
 */
export function normalizarDataVigencia(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    return `${trimmed}-01`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const matchMesAno = trimmed.match(/^(\d{1,2})\/(\d{4})$/);
  if (matchMesAno) {
    const mes = matchMesAno[1].padStart(2, "0");
    const ano = matchMesAno[2];
    return `${ano}-${mes}-01`;
  }
  return "2026-09-01";
}

/**
 * Importador oficial de registros analíticos do SINAPI (Caixa / IBGE) (Issue #85).
 * Processa linhas tabulares ou JSON e constrói composições analíticas tipadas.
 */
export function importarComposicoesSinapi(
  registros: readonly RegistroSinapiBruto[],
): ResultadoImportacaoSinapi {
  const erros: string[] = [];
  const agrupadoPorCodigoEVersao = new Map<string, Composicao>();

  registros.forEach((reg, index) => {
    const linhaNum = index + 1;
    if (!reg.codigoComposicao || !reg.descricaoComposicao) {
      erros.push(`Linha ${linhaNum}: Código ou descrição da composição ausente.`);
      return;
    }

    const dataVigencia = normalizarDataVigencia(reg.mesAnoVigencia || "2026-09");
    const versao = dataVigencia.slice(0, 7);
    const estado = (reg.estadoUF || "GERAL").toUpperCase().trim();
    const chave = `${reg.codigoComposicao.trim()}__${versao}__${estado}`;

    let composicao = agrupadoPorCodigoEVersao.get(chave);
    if (!composicao) {
      composicao = {
        codigo: reg.codigoComposicao.trim(),
        fonte: "sinapi",
        versao,
        dataVigencia,
        descricao: reg.descricaoComposicao.trim(),
        unidade: (reg.unidadeComposicao || "m²").trim(),
        estado,
        insumos: [],
      };
      agrupadoPorCodigoEVersao.set(chave, composicao);
    }

    if (reg.codigoInsumo && reg.descricaoInsumo) {
      const coefNum = Number(reg.coeficienteInsumo ?? 1.0);
      const perdaNum = Number(reg.perdaPadraoInsumo ?? 0.0);

      const insumo: InsumoComposicao = {
        codigo: reg.codigoInsumo.trim(),
        descricao: reg.descricaoInsumo.trim(),
        unidade: (reg.unidadeInsumo || "un").trim(),
        coeficiente: isNaN(coefNum) || coefNum <= 0 ? 1.0 : coefNum,
        perdaPadrao: isNaN(perdaNum) || perdaNum < 0 ? 0.0 : perdaNum,
      };

      composicao.insumos.push(insumo);
    }
  });

  const composicoes = Array.from(agrupadoPorCodigoEVersao.values());

  return {
    sucesso: erros.length === 0,
    totalRegistrosLidos: registros.length,
    totalComposicoesProcessadas: composicoes.length,
    composicoes,
    erros,
  };
}
