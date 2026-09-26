/**
 * Nível de severidade da inconsistência detectada pelo Agente Auditor (Issue #88).
 */
export type InconsistenciaSeveridade = "alta" | "media" | "baixa";

/**
 * Formato de saída do Agente Auditor (`lib/auditor`): inconsistências encontradas
 * ao longo de toda a cadeia de extração, quantificação e cálculo (Epic #6, Issue #88).
 */
export type InconsistenciaTipo =
  | "AREA_AUSENTE"
  | "ACABAMENTO_AUSENTE"
  | "AREA_FORA_DE_FAIXA"
  | "AMBIENTE_DUPLICADO"
  | "CONFIANCA_BAIXA"
  | "DIVERGENCIA_DISCIPLINAS"
  | "MEDICAO_AUSENTE";

export interface Inconsistencia {
  tipo: InconsistenciaTipo;
  ambiente: string;
  mensagem: string;
  severidade?: InconsistenciaSeveridade;
  pagina?: number;
  acaoSugerida?: string;
}
