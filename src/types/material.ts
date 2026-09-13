/**
 * Biblioteca de materiais (Etapa 6 do roadmap, issue #73).
 *
 * Cada índice de consumo do QuantIA vive aqui com a sua procedência. Sem
 * `fonte` e `dataAtualizacao`, "5 kg/m²" é opinião — num produto cuja proposta
 * é rastreabilidade profissional, o orçamentista precisa saber se o índice veio
 * da TCPO, do fabricante ou de estimativa própria, e de quando é.
 *
 * A estrutura antecipa deliberadamente a migração para banco (Fase 3 do PRD):
 * é uma linha de tabela, não um punhado de constantes.
 */

/** Papel do material no cálculo, usado para agrupar a tabela quantitativa. */
export type CategoriaMaterial =
  | "revestimento"
  | "argamassa"
  | "rejunte"
  | "rodape"
  | "parede"
  | "alvenaria"
  | "estrutura"
  | "aglomerante"
  | "agregado"
  | "tinta";

export type UnidadeMaterial = "m²" | "kg" | "un" | "m³" | "L" | "m";

export interface Material {
  /** Nome exibido na tabela e na memória de cálculo. Único dentro do catálogo. */
  material: string;
  categoria: CategoriaMaterial;
  unidade: UnidadeMaterial;
  /**
   * Consumo por unidade da base de cálculo — sempre por m² de área com perda
   * nesta fase. Revestimentos consomem 1 m² por m², e é o que mantém a conta
   * uniforme entre "quanto de piso" e "quanto de argamassa".
   */
  consumoPorUnidade: number;
  /**
   * Perda aplicada sobre a área bruta, em fração (0,08 = 8%).
   *
   * Só faz sentido em revestimento: porcelanato 90x90 tem perda maior que
   * cerâmica pequena porque o recorte desperdiça mais peça. Argamassa e rejunte
   * ficam em 0 — já são calculados sobre a área que saiu com a perda aplicada,
   * e cobrá-la de novo seria contá-la duas vezes.
   */
  perdaPadrao: number;
  /** Procedência do índice. Exibida na memória de cálculo. */
  fonte: string;
  /** Data da última revisão do índice, em ISO `AAAA-MM-DD`. */
  dataAtualizacao: string;
}
