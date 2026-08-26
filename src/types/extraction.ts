/**
 * Formato canônico do resultado da extração de ambientes a partir da planta (PDF).
 * Consumido tanto pelo Agente Extrator (`lib/ia`) quanto pelo Motor de Cálculo (`lib/calculator`).
 */
export interface Ambiente {
  nome: string;
  /** Área em m² informada na planta. `null` quando o ambiente foi identificado mas não tem área extraída. */
  area_m2: number | null;
  tipo_acabamento_informado: string | null;
}

export interface ExtractionResult {
  ambientes: Ambiente[];
}
