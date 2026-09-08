import type { Material } from "@/types/material";

/**
 * Biblioteca de materiais do QuantIA (Etapa 6 do roadmap, issue #73).
 *
 * Substitui as três constantes soltas do MVP (`PERCENTUAL_PERDA_AREA`,
 * `CONSUMO_ARGAMASSA_KG_M2`, `CONSUMO_REJUNTE_KG_M2`) pela estrutura de sete
 * campos definida em `@/types/material` — mesma informação, agora com
 * procedência e com perda por material em vez de perda global.
 *
 * **Os números são exatamente os do MVP.** A migração de estrutura e a
 * recalibração dos índices são mudanças separadas de propósito: o comparador do
 * dataset (`lib/validation`, issue #70) precisa conseguir medir uma de cada vez,
 * senão não se sabe se a acurácia mudou por causa da estrutura ou dos valores.
 * Diferenciar a perda de porcelanato 90x90 da de cerâmica 45x45 é o próximo
 * commit, e depende dos `indices_do_profissional` dos 10 gabaritos.
 *
 * Tudo em código nesta fase; a migração para banco é a Fase 3 do PRD e a forma
 * de `Material` já a antecipa.
 */

/**
 * Procedência das três constantes que vieram do motor de cálculo original.
 *
 * Registrada como não-referenciada porque é a verdade: os valores foram fixados
 * no Epic #4 sem citar TCPO, SINAPI ou fabricante. É precisamente a lacuna que
 * a issue #73 aponta, e deixá-la visível na memória de cálculo é o que permite
 * fechá-la contra os gabaritos profissionais da issue #70.
 */
const FONTE_HERDADA_DO_MVP =
  "Herdada do MVP (Epic #4) — sem referência bibliográfica";

/** Data em que os índices herdados entraram no código (merge da PR #50). */
const DATA_INDICES_HERDADOS = "2026-08-24";

/**
 * Perda aplicada a revestimento sem índice próprio na biblioteca.
 *
 * É o 8% global do MVP, agora como piso de fallback em vez de regra única.
 */
export const PERDA_PADRAO_REVESTIMENTO = 0.08;

/** Revestimentos com índice próprio. Chave estável para referência em código. */
export const MATERIAIS = {
  PORCELANATO_90X90: {
    material: "Porcelanato 90x90",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_HERDADA_DO_MVP,
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  PORCELANATO_60X60: {
    material: "Porcelanato 60x60",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_HERDADA_DO_MVP,
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  CERAMICA_45X45: {
    material: "Cerâmica 45x45",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_HERDADA_DO_MVP,
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  LAMINADO: {
    material: "Laminado",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_HERDADA_DO_MVP,
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  ARGAMASSA_COLANTE_ACIII: {
    material: "Argamassa Colante ACIII",
    categoria: "argamassa",
    unidade: "kg",
    consumoPorUnidade: 5,
    perdaPadrao: 0,
    fonte: FONTE_HERDADA_DO_MVP,
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  REJUNTE: {
    material: "Rejunte",
    categoria: "rejunte",
    unidade: "kg",
    consumoPorUnidade: 0.5,
    perdaPadrao: 0,
    fonte: FONTE_HERDADA_DO_MVP,
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
} as const satisfies Record<string, Material>;

/**
 * Revestimento usado quando a planta não informa acabamento para o ambiente.
 *
 * Mantém o rótulo genérico "Piso" do MVP: sem acabamento na planta, afirmar
 * "Porcelanato 90x90" seria inventar. O nome genérico é o dado honesto.
 */
export const REVESTIMENTO_NAO_ESPECIFICADO: Material = {
  material: "Piso",
  categoria: "revestimento",
  unidade: "m²",
  consumoPorUnidade: 1,
  perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
  fonte: FONTE_HERDADA_DO_MVP,
  dataAtualizacao: DATA_INDICES_HERDADOS,
};

/**
 * Materiais da Fase 2 — modelados, sem uso no cálculo.
 *
 * Ficam num catálogo separado em vez de um campo `ativo: boolean` para que
 * "não entra na conta" seja garantido pela estrutura: nenhum código de cálculo
 * importa este objeto. Os índices ficam zerados porque atribuir consumo sem
 * fonte seria exatamente o problema que a issue #73 existe para resolver.
 */
export const MATERIAIS_FASE_2 = {
  BLOCO_CERAMICO: {
    material: "Bloco Cerâmico",
    categoria: "alvenaria",
    unidade: "un",
    consumoPorUnidade: 0,
    perdaPadrao: 0,
    fonte: "Índice a definir — material modelado para a Fase 2",
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  CIMENTO_CP_II: {
    material: "Cimento CP-II",
    categoria: "aglomerante",
    unidade: "kg",
    consumoPorUnidade: 0,
    perdaPadrao: 0,
    fonte: "Índice a definir — material modelado para a Fase 2",
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  AREIA_MEDIA: {
    material: "Areia Média",
    categoria: "agregado",
    unidade: "m³",
    consumoPorUnidade: 0,
    perdaPadrao: 0,
    fonte: "Índice a definir — material modelado para a Fase 2",
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
  TINTA_ACRILICA: {
    material: "Tinta Acrílica",
    categoria: "tinta",
    unidade: "L",
    consumoPorUnidade: 0,
    perdaPadrao: 0,
    fonte: "Índice a definir — material modelado para a Fase 2",
    dataAtualizacao: DATA_INDICES_HERDADOS,
  },
} as const satisfies Record<string, Material>;

/** Revestimentos cadastrados, na ordem em que o lookup por acabamento os testa. */
export const REVESTIMENTOS_CADASTRADOS: readonly Material[] = [
  MATERIAIS.PORCELANATO_90X90,
  MATERIAIS.PORCELANATO_60X60,
  MATERIAIS.CERAMICA_45X45,
  MATERIAIS.LAMINADO,
];
