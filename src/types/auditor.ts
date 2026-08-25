/**
 * Formato de saída do Agente Auditor (`lib/auditor`): inconsistências encontradas
 * nos ambientes extraídos, exibidas como alerta não bloqueante no Dashboard (Epic #6).
 */
export type InconsistenciaTipo = "AREA_AUSENTE";

export interface Inconsistencia {
  tipo: InconsistenciaTipo;
  ambiente: string;
  mensagem: string;
}
