import type { ScopeItemId, ScopePreset } from "@/types/scope";
import { ALL_SCOPE_ITEM_IDS, TEMPLATE_PRESETS } from "./presets";

const USER_PRESETS_STORAGE_KEY = "quantia_user_presets";
const ACTIVE_SCOPE_STORAGE_KEY = "quantia_active_scope_id";

function isValidScopeItemId(id: unknown): id is ScopeItemId {
  return typeof id === "string" && ALL_SCOPE_ITEM_IDS.includes(id as ScopeItemId);
}

/**
 * Lê com segurança os presets personalizados do usuário salvos no LocalStorage.
 */
export function carregarPresetsUsuario(): ScopePreset[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(USER_PRESETS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is ScopePreset => {
      if (!item || typeof item !== "object") return false;
      const candidate = item as Partial<ScopePreset>;
      return (
        typeof candidate.id === "string" &&
        typeof candidate.name === "string" &&
        Array.isArray(candidate.itemIds) &&
        candidate.itemIds.length > 0 &&
        candidate.itemIds.every(isValidScopeItemId)
      );
    });
  } catch {
    return [];
  }
}

/**
 * Salva um novo preset personalizado no LocalStorage.
 */
export function salvarPresetUsuario(
  name: string,
  itemIds: readonly ScopeItemId[],
): ScopePreset {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("O nome do preset não pode ser vazio.");
  }
  if (itemIds.length === 0) {
    throw new Error("Selecione ao menos um item para o preset.");
  }

  const existing = carregarPresetsUsuario();
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const id = `user-${suffix}`;
  const newPreset: ScopePreset = {
    id,
    name: trimmedName,
    description: `Preset personalizado criado com ${itemIds.length} ${itemIds.length === 1 ? "item" : "itens"}.`,
    itemIds: [...itemIds],
    isBuiltIn: false,
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        USER_PRESETS_STORAGE_KEY,
        JSON.stringify([...existing, newPreset]),
      );
      notifyPresetsChanged();
    } catch {
      // Ignora falhas de cota ou navegação privada restritiva
    }
  }

  return newPreset;
}

/**
 * Remove um preset personalizado do LocalStorage pelo ID.
 */
export function excluirPresetUsuario(presetId: string): ScopePreset[] {
  const existing = carregarPresetsUsuario();
  const filtered = existing.filter((p) => p.id !== presetId);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        USER_PRESETS_STORAGE_KEY,
        JSON.stringify(filtered),
      );
      notifyPresetsChanged();
    } catch {
      // Ignora falhas de armazenamento
    }
  }

  return filtered;
}

let cachedPresets: ScopePreset[] = [];
let cachedRaw: string | null = null;

function notifyPresetsChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("quantia:presets_changed"));
  }
}

/**
 * Assina atualizações da lista de presets personalizados.
 */
export function subscribeToPresets(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("quantia:presets_changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("quantia:presets_changed", callback);
  };
}

/**
 * Snapshot estável para useSyncExternalStore.
 */
export function getPresetsSnapshot(): ScopePreset[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(USER_PRESETS_STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedPresets = carregarPresetsUsuario();
    }
  } catch {
    return cachedPresets;
  }
  return cachedPresets;
}

const EMPTY_PRESETS: ScopePreset[] = [];

/**
 * Snapshot do lado do servidor para useSyncExternalStore.
 */
export function getServerPresetsSnapshot(): ScopePreset[] {
  return EMPTY_PRESETS;
}

/**
 * Retorna todos os presets disponíveis: os modelos prontos embutidos + os criados pelo usuário.
 */
export function obterTodosOsPresets(): ScopePreset[] {
  const userPresets = carregarPresetsUsuario();
  return [...TEMPLATE_PRESETS, ...userPresets];
}

/**
 * Salva o ID do escopo ativo atual para persistência entre sessões.
 */
export function salvarEscopoAtivoId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_SCOPE_STORAGE_KEY, id);
  } catch {
    // Fallback silencioso
  }
}

/**
 * Recupera o ID do escopo ativo salvo no LocalStorage.
 */
export function obterEscopoAtivoIdSalvo(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_SCOPE_STORAGE_KEY);
  } catch {
    return null;
  }
}

