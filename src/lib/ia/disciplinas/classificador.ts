import type { DisciplinaDocumento } from "@/types/multidocumento";

/**
 * Heurística determinística para inferir a disciplina de engenharia de um documento PDF (Issue #87).
 * Utiliza palavras-chave presentes no nome do arquivo ou carimbo preliminar.
 */
export function inferirDisciplinaPorNomeArquivo(nomeArquivo: string): DisciplinaDocumento {
  const norm = nomeArquivo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // 1. Estrutural
  if (
    norm.includes("estrut") ||
    norm.includes("concreto") ||
    norm.includes("armacao") ||
    norm.includes("fundacao") ||
    norm.includes("viga") ||
    norm.includes("pilar") ||
    norm.includes("laje") ||
    norm.includes("forma")
  ) {
    return "estrutural";
  }

  // 2. Elétrico
  if (
    norm.includes("eletric") ||
    norm.includes("elet") ||
    norm.includes("unifilar") ||
    norm.includes("iluminacao") ||
    norm.includes("tomada") ||
    norm.includes("forca") ||
    norm.includes("cabeamento")
  ) {
    return "eletrico";
  }

  // 3. Hidrossanitário
  if (
    norm.includes("hidro") ||
    norm.includes("sanit") ||
    norm.includes("esgoto") ||
    norm.includes("pluvial") ||
    norm.includes("agua_fria") ||
    norm.includes("aguafria") ||
    norm.includes("tubulacao")
  ) {
    return "hidrossanitario";
  }

  // Default: Arquitetura
  return "arquitetura";
}
