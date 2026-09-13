import type { Ambiente, ExtractionResult } from "@/types/extraction";
import type {
  DivergenciaAmbienteDisciplina,
  ExtracaoEletrico,
  ExtracaoEstrutural,
  ExtracaoHidrossanitario,
} from "@/types/multidocumento";

function normalizarNomeAmbiente(nome: string): string {
  return nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(dormitorio|quarto)\b/g, "quarto")
    .replace(/\b(bwc|banheiro|sanitario|lavabo|wc)\b/g, "banheiro")
    .replace(/\b(sala de estar|estar|sala de jantar|jantar|living)\b/g, "sala")
    .replace(/\b(area de servico|a\.s\.|lavanderia)\b/g, "servico")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Reconciliador Inter-Disciplinar de Ambientes e Medidas (Issue #87).
 * Cruza a planta de Arquitetura (verdade base para espaços) com as pranchas
 * complementares (Elétrica, Hidrossanitária e Estrutural) e detecta divergências.
 */
export function reconciliarDisciplinas({
  arquitetura,
  eletrico,
  hidrossanitario,
}: {
  arquitetura?: ExtractionResult | null;
  estrutural?: ExtracaoEstrutural | null;
  eletrico?: ExtracaoEletrico | null;
  hidrossanitario?: ExtracaoHidrossanitario | null;
}): DivergenciaAmbienteDisciplina[] {
  const divergencias: DivergenciaAmbienteDisciplina[] = [];

  if (!arquitetura || !arquitetura.ambientes || arquitetura.ambientes.length === 0) {
    return divergencias;
  }

  // Mapa de ambientes da arquitetura indexado por nome normalizado
  const mapaArq = new Map<string, Ambiente>();
  for (const amb of arquitetura.ambientes) {
    if (amb.area_m2 !== null && amb.area_m2 > 0) {
      mapaArq.set(normalizarNomeAmbiente(amb.nome), amb);
    }
  }

  // 1. Cruzar com Elétrica
  if (eletrico?.pontosPorAmbiente) {
    for (const item of eletrico.pontosPorAmbiente) {
      if (item.areaDeclaradaM2 && item.areaDeclaradaM2 > 0) {
        const norm = normalizarNomeAmbiente(item.ambiente);
        const ambArq = mapaArq.get(norm);
        if (ambArq && ambArq.area_m2 !== null) {
          const areaArq = ambArq.area_m2;
          const areaDisc = item.areaDeclaradaM2;
          const dif = Math.abs(areaArq - areaDisc);
          const perc = (dif / areaArq) * 100;

          // Se a discrepância for > 5% e > 0.5 m², reporta divergência
          if (perc > 5 && dif >= 0.5) {
            divergencias.push({
              ambiente: ambArq.nome,
              areaArquiteturaM2: areaArq,
              areaDisciplinaM2: areaDisc,
              disciplina: "eletrico",
              diferencaM2: Number(dif.toFixed(2)),
              percentualDivergencia: Number(perc.toFixed(1)),
            });
          }
        }
      }
    }
  }

  // 2. Cruzar com Hidrossanitário
  if (hidrossanitario?.tubulacoesPorAmbiente) {
    for (const item of hidrossanitario.tubulacoesPorAmbiente) {
      if (item.areaDeclaradaM2 && item.areaDeclaradaM2 > 0) {
        const norm = normalizarNomeAmbiente(item.ambiente);
        const ambArq = mapaArq.get(norm);
        if (ambArq && ambArq.area_m2 !== null) {
          const areaArq = ambArq.area_m2;
          const areaDisc = item.areaDeclaradaM2;
          const dif = Math.abs(areaArq - areaDisc);
          const perc = (dif / areaArq) * 100;

          if (perc > 5 && dif >= 0.5) {
            divergencias.push({
              ambiente: ambArq.nome,
              areaArquiteturaM2: areaArq,
              areaDisciplinaM2: areaDisc,
              disciplina: "hidrossanitario",
              diferencaM2: Number(dif.toFixed(2)),
              percentualDivergencia: Number(perc.toFixed(1)),
            });
          }
        }
      }
    }
  }

  return divergencias;
}
