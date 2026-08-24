/**
 * Formato canônico do resultado da extração de ambientes a partir da planta (PDF).
 * Consumido tanto pelo Agente Extrator (`lib/ia`) quanto pelo Motor de Cálculo (`lib/calculator`).
 */
export interface Ambiente {
  nome: string;
  area_m2: number;
  tipo_acabamento_informado: string | null;
}

export interface ExtractionResult {
  ambientes: Ambiente[];
}
