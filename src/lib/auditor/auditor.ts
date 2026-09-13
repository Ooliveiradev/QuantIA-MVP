import type { Ambiente } from "@/types/extraction";
import type { Inconsistencia } from "@/types/auditor";
import type { GrandezasFisicas, ResultadoCalculo } from "@/types/calculo";
import type { DivergenciaAmbienteDisciplina } from "@/types/multidocumento";
import {
  verificarAcabamentoAusente,
  verificarAmbientesDuplicados,
  verificarAreaAusente,
  verificarAreaForaDeFaixa,
  verificarConfiancaBaixa,
  verificarDivergenciaDisciplinas,
} from "./regras";

export interface ContextoAuditoria {
  readonly ambientes: readonly Ambiente[];
  readonly grandezas?: GrandezasFisicas;
  readonly resultado?: ResultadoCalculo;
  readonly divergencias?: readonly DivergenciaAmbienteDisciplina[];
}

export interface OpcoesAuditoria {
  readonly limitesFaixasArea?: Record<string, { min: number; max: number }>;
  readonly desativarAcabamentoAusente?: boolean;
  readonly desativarAreaForaDeFaixa?: boolean;
  readonly desativarAmbientesDuplicados?: boolean;
  readonly desativarConfiancaBaixa?: boolean;
  readonly desativarDivergenciaDisciplinas?: boolean;
}

const ORDEM_SEVERIDADE: Record<string, number> = {
  alta: 1,
  media: 2,
  baixa: 3,
};

/**
 * Agente Auditor (Epic #6, Issues #88 e #90):
 * Camada de consistência que audita a cadeia inteira (extração de ambientes,
 * grandezas físicas e resultados calculados) antes de entregar o relatório ao usuário.
 * Módulo de código puro (sem I/O), testável isoladamente.
 */
export function auditarCadeia(
  contexto: ContextoAuditoria,
  opcoes?: OpcoesAuditoria,
): Inconsistencia[] {
  const inconsistencias: Inconsistencia[] = [];

  // 1. Auditoria de extração básica: áreas ausentes
  inconsistencias.push(...verificarAreaAusente(contexto.ambientes));

  // 2. Auditoria de duplicidade: cômodos com mesmo nome e mesma área
  if (!opcoes?.desativarAmbientesDuplicados) {
    inconsistencias.push(...verificarAmbientesDuplicados(contexto.ambientes));
  }

  // 3. Auditoria de coerência arquitetônica: áreas fora de faixas plausíveis
  if (!opcoes?.desativarAreaForaDeFaixa) {
    inconsistencias.push(
      ...verificarAreaForaDeFaixa(contexto.ambientes, opcoes?.limitesFaixasArea),
    );
  }

  // 4. Auditoria de acabamentos: ambientes sem especificação quando outros possuem
  if (!opcoes?.desativarAcabamentoAusente) {
    inconsistencias.push(...verificarAcabamentoAusente(contexto.ambientes));
  }

  // 5. Auditoria de resultados: itens calculados com confiança rebaixada
  if (!opcoes?.desativarConfiancaBaixa && contexto.resultado) {
    inconsistencias.push(...verificarConfiancaBaixa(contexto.resultado.itens));
  }

  // 6. Auditoria de divergências inter-disciplinares (Issue #87)
  if (!opcoes?.desativarDivergenciaDisciplinas && contexto.divergencias) {
    inconsistencias.push(...verificarDivergenciaDisciplinas(contexto.divergencias));
  }

  // Ordena por severidade: alta primeiro, depois media, depois baixa
  return inconsistencias.sort((a, b) => {
    const pesoA = ORDEM_SEVERIDADE[a.severidade ?? "baixa"] ?? 99;
    const pesoB = ORDEM_SEVERIDADE[b.severidade ?? "baixa"] ?? 99;
    return pesoA - pesoB;
  });
}

/**
 * Auditoria de ambientes (compatibilidade com chamadas simples da API e Epic #6).
 */
export function auditarAmbientes(ambientes: readonly Ambiente[]): Inconsistencia[] {
  return verificarAreaAusente(ambientes);
}

export * from "./regras";
