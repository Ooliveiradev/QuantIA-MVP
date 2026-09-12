import type { Ambiente, NivelConfianca } from "@/types/extraction";

export interface ResultadoConfianca {
  nivel: NivelConfianca;
  justificativa: string;
}

/**
 * Calcula o nível de confiança determinístico do ambiente extraído e a justificativa associada.
 *
 * Em conformidade com a auditoria de extraibilidade (docs/EXTRAIBILIDADE.md) e Issue #95,
 * a autoavaliação da IA é desconsiderada por ser hiperconfiante (ruído).
 * A pontuação é atribuída deterministicamente:
 * - "alta": ambiente com nome reconhecível e área numérica explícita (area_m2 > 0).
 * - "media": ambiente com nome identificado, mas área ausente ou zerada (area_m2 === null ou <= 0).
 * - "baixa": ambiente sem identificação válida, anômalo ou com área fora de qualquer padrão tipológico (< 0).
 */
export function avaliarConfiancaAmbiente(
  ambiente: Pick<Ambiente, "nome" | "area_m2"> & Partial<Ambiente>,
): ResultadoConfianca {
  const nomeLimpo = ambiente.nome?.trim().toLowerCase() ?? "";

  const semNomeValido =
    !nomeLimpo ||
    nomeLimpo.includes("sem identificação") ||
    nomeLimpo.includes("não identificado") ||
    nomeLimpo.includes("desconhecido");

  if (semNomeValido) {
    return {
      nivel: "baixa",
      justificativa: "Nome do ambiente não identificado ou corrompido.",
    };
  }

  if (ambiente.area_m2 !== null && ambiente.area_m2 < 0) {
    return {
      nivel: "baixa",
      justificativa: "Área negativa detectada (inconsistência física).",
    };
  }

  if (ambiente.area_m2 === null || ambiente.area_m2 === 0) {
    return {
      nivel: "media",
      justificativa:
        "Ambiente identificado pelo nome, porém com área ausente ou zerada na prancha.",
    };
  }

  const temPagina =
    typeof ambiente.pagina_origem === "number" && ambiente.pagina_origem > 0;

  return {
    nivel: "alta",
    justificativa: temPagina
      ? `Área e nome identificados explicitamente na prancha (Pág. ${ambiente.pagina_origem}).`
      : "Área e nome identificados explicitamente na prancha.",
  };
}

/**
 * Atalho que retorna diretamente o enum do nível de confiança para compatibilidade retroativa.
 */
export function calcularConfiancaAmbiente(
  ambiente: Pick<Ambiente, "nome" | "area_m2"> & Partial<Ambiente>,
): NivelConfianca {
  return avaliarConfiancaAmbiente(ambiente).nivel;
}

/**
 * Combina múltiplos níveis de confiança de forma conservadora:
 * O resultado final adota o pior nível da lista.
 */
export function combinarConfiancas(
  niveis: readonly (NivelConfianca | undefined)[],
): NivelConfianca {
  if (niveis.length === 0) return "media";

  if (niveis.includes("baixa")) return "baixa";
  if (niveis.includes("media") || niveis.includes(undefined)) return "media";
  return "alta";
}
