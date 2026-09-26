/**
 * Identificadores únicos de itens mensuráveis no escopo de quantificação.
 */
export type ScopeItemId =
  | "piso"
  | "argamassa"
  | "rejunte"
  | "rodape"
  | "emboco_reboco"
  | "pintura"
  | "revestimento_parede"
  | "impermeabilizacao"
  | "fachada"
  | "alvenaria"
  | "estrutura"
  | "eletrica"
  | "hidrossanitario";

/**
 * Categorias macro de materiais da construção civil.
 */
export type ScopeCategory =
  | "pisos"
  | "rodapes"
  | "paredes"
  | "estrutura"
  | "eletrica"
  | "hidrossanitario";

/**
 * Metadados descritivos de um item do escopo.
 */
export interface ScopeItemDefinition {
  readonly id: ScopeItemId;
  readonly name: string;
  readonly category: ScopeCategory;
  readonly categoryLabel: string;
  readonly unit: string;
  readonly description: string;
  readonly badge?: string;
}

/**
 * Modelo de escopo pré-definido ou personalizado pelo usuário.
 */
export interface ScopePreset {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly itemIds: readonly ScopeItemId[];
  readonly isBuiltIn?: boolean;
}

/**
 * Escopo selecionado ativo na interface.
 */
export interface ActiveScope {
  readonly id?: string;
  readonly name: string;
  readonly itemIds: readonly ScopeItemId[];
  readonly isCustom: boolean;
}
