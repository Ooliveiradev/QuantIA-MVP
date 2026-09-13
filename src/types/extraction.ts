export type NivelConfianca = "alta" | "media" | "baixa";

/**
 * Formato canônico do resultado da extração de ambientes a partir da planta (PDF).
 * Consumido tanto pelo Agente Extrator (`lib/ia`) quanto pelo Motor de Cálculo (`lib/calculator`).
 */
export interface Ambiente {
  nome: string;
  /** Área em m² informada na planta. `null` quando o ambiente foi identificado mas não tem área extraída. */
  area_m2: number | null;
  tipo_acabamento_informado: string | null;
  /** Página (1-indexada) do PDF onde o ambiente ou prancha se encontra. */
  pagina_origem?: number | null;
  /** Pavimento ou bloco identificado na prancha (ex.: "Térreo", "Superior", "Mezanino"). */
  pavimento?: string | null;
  /** Nível de confiança determinístico do dado (calculado matematicamente pelo sistema). */
  confianca?: NivelConfianca;
  /** Justificativa técnica e auditável da classificação de confiança. */
  justificativaConfianca?: string;
}

export interface Esquadria {
  codigo: string;
  tipo: "porta" | "janela";
  largura_m: number;
  altura_m: number;
  peitoril_m?: number | null;
  quantidade?: number;
  ambiente?: string | null;
}

export interface ExtractionResult {
  /** Nome ou título do projeto identificado no carimbo/selo principal da prancha. */
  projeto?: string | null;
  /** Pé-direito extraído explicitamente de pranchas de corte ou memorial (em metros). */
  pe_direito_m?: number | null;
  ambientes: Ambiente[];
  /** Quadro de esquadrias (portas e janelas) extraído da prancha. */
  esquadrias?: Esquadria[];
}
