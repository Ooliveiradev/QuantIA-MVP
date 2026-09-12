import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { Ambiente } from "@/types/extraction";

export interface HistoricoItem {
  id: string;
  fileName: string;
  timestamp: string;
  areaTotalM2: number;
  ambientesCount: number;
  resultado: ResultadoCalculo;
  ambientes: Ambiente[];
  inconsistencias: Inconsistencia[];
  isSample?: boolean;
}

const HISTORICO_STORAGE_NOME = "quantia_historico_projetos_v1";
const MAX_HISTORICO_ITENS = 10;

let memorySnapshot: HistoricoItem[] = [];
let isInitialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeToHistorico(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getHistoricoSnapshot(): HistoricoItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  if (!isInitialized) {
    memorySnapshot = lerHistoricoDoStorage();
    isInitialized = true;
  }
  return memorySnapshot;
}

const EMPTY_HISTORICO: HistoricoItem[] = [];

export function getServerHistoricoSnapshot(): HistoricoItem[] {
  return EMPTY_HISTORICO;
}

function lerHistoricoDoStorage(): HistoricoItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORICO_STORAGE_NOME);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function escreverHistoricoNoStorage(itens: HistoricoItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HISTORICO_STORAGE_NOME, JSON.stringify(itens));
  } catch (error) {
    console.error("Falha ao salvar histórico no localStorage:", error);
  }
}

export function salvarNoHistorico(
  item: Omit<HistoricoItem, "id" | "timestamp">,
): HistoricoItem {
  const atual = getHistoricoSnapshot();
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const novoItem: HistoricoItem = {
    ...item,
    id: `hist_${suffix}`,
    timestamp: new Date().toISOString(),
  };

  // Remove duplicata anterior com o mesmo fileName para evitar poluição
  const filtrado = atual.filter((i) => i.fileName !== novoItem.fileName);
  const atualizado = [novoItem, ...filtrado].slice(0, MAX_HISTORICO_ITENS);

  memorySnapshot = atualizado;
  escreverHistoricoNoStorage(atualizado);
  notifyListeners();
  return novoItem;
}

export function removerDoHistorico(id: string): void {
  const atual = getHistoricoSnapshot();
  const atualizado = atual.filter((i) => i.id !== id);
  memorySnapshot = atualizado;
  escreverHistoricoNoStorage(atualizado);
  notifyListeners();
}

export function limparHistorico(): void {
  memorySnapshot = [];
  escreverHistoricoNoStorage([]);
  notifyListeners();
}
