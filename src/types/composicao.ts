/**
 * Modelo de dados para o Banco de Composições Versionado (Issue #85).
 * Suporta referências oficiais (SINAPI Caixa/IBGE e TCPO PINI) e parâmetros próprios do usuário
 * com versionamento temporal por data de vigência e estado (UF).
 */

export type FonteComposicao = "sinapi" | "tcpo" | "proprio";

export interface InsumoComposicao {
  codigo: string;
  descricao: string;
  unidade: string;
  coeficiente: number;
  perdaPadrao: number;
}

export interface Composicao {
  id?: string;
  codigo: string;
  fonte: FonteComposicao;
  versao: string;
  dataVigencia: string; // ISO AAAA-MM-DD
  descricao: string;
  unidade: string;
  estado: string; // "GERAL" ou UF (SP, RJ, etc.)
  insumos: InsumoComposicao[];
  observacoes?: string;
}

export interface ParametroProprioUsuario {
  codigoComposicao: string;
  coeficienteConsumo?: number;
  margemPerda?: number;
  descricaoCustomizada?: string;
  observacoes?: string;
  dataCriacao?: string;
}

export interface FiltroResolucaoComposicao {
  dataReferencia?: string; // Data do orçamento (ISO AAAA-MM-DD)
  estadoUF?: string;
  parametrosProprios?: readonly ParametroProprioUsuario[];
}

export interface ComposicaoResolvida {
  composicao: Composicao;
  ehParametroProprio: boolean;
  procedenciaExplicativa: string;
  versaoUtilizada: string;
  dataVigenciaUtilizada: string;
}
