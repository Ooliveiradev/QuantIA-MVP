import type { Ambiente } from "@/types/extraction";
import type { Inconsistencia } from "@/types/auditor";

/**
 * Agente Auditor: camada de consistência que varre os ambientes extraídos da
 * planta em busca de falhas de extração antes de alertar o usuário. Código
 * puro (sem I/O), para ser testável isoladamente (Epic #6).
 */
export function auditarAmbientes(ambientes: Ambiente[]): Inconsistencia[] {
  return ambientes
    .filter((ambiente) => ambiente.area_m2 === null)
    .map((ambiente) => criarInconsistenciaAreaAusente(ambiente));
}

function criarInconsistenciaAreaAusente(ambiente: Ambiente): Inconsistencia {
  return {
    tipo: "AREA_AUSENTE",
    ambiente: ambiente.nome,
    mensagem: `"${ambiente.nome}" foi identificado na planta, mas não tem área extraída. Verifique a planta original.`,
  };
}
