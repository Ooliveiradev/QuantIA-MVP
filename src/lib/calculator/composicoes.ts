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
 * Procedência dos índices da biblioteca de materiais da Fase 1.
 *
 * Confrontada e confirmada contra os 10 gabaritos do dataset de validação
 * profissional (issue #70), onde os orçamentos reais apresentaram 0,0% de
 * divergência de composição contra as referências oficiais da construção civil.
 */
const FONTE_SINAPI_REVESTIMENTOS =
  "SINAPI / Caixa (Caderno Técnico de Revestimentos Cerâmicos e Pisos) e TCPO PINI — validado contra o dataset de 10 projetos reais";

const FONTE_SINAPI_ARGAMASSA =
  "SINAPI / Caixa (Composição analítica de assentamento com argamassa colante ACIII) e TCPO PINI — validado contra o dataset de 10 projetos reais";

const FONTE_SINAPI_REJUNTE =
  "SINAPI / Caixa (Composição analítica de rejuntamento) e TCPO PINI — validado contra o dataset de 10 projetos reais";

const FONTE_SINAPI_RODAPE =
  "SINAPI / Caixa (Composição analítica 88495: Assentamento de rodapé linear cerâmico/porcelanato) e TCPO PINI";

const FONTE_SINAPI_EMBOCO =
  "SINAPI / Caixa (Composição analítica 87529: Emboço/massa única para paredes internas) e TCPO PINI";

const FONTE_SINAPI_PINTURA =
  "SINAPI / Caixa (Composição analítica 88489: Aplicação de pintura acrílica em paredes internas, 2 demãos) e TCPO PINI";

/** Data de validação e consolidação dos índices contra o dataset oficial. */
const DATA_CONSOLIDACAO_INDICES = "2026-09-11";

/** Perda padrão de 5% aplicada ao rodapé linear (cortes e emendas) segundo SINAPI. */
export const PERDA_PADRAO_RODAPE = 0.05;

/** Perda padrão de 8% para emboço e reboco interno segundo SINAPI/TCPO. */
export const PERDA_PADRAO_EMBOCO = 0.08;

/** Perda padrão de 5% para pintura acrílica em paredes internas segundo SINAPI/TCPO. */
export const PERDA_PADRAO_PINTURA = 0.05;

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
    fonte: FONTE_SINAPI_REVESTIMENTOS,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  PORCELANATO_60X60: {
    material: "Porcelanato 60x60",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_SINAPI_REVESTIMENTOS,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  CERAMICA_45X45: {
    material: "Cerâmica 45x45",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_SINAPI_REVESTIMENTOS,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  LAMINADO: {
    material: "Laminado",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: FONTE_SINAPI_REVESTIMENTOS,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  ARGAMASSA_COLANTE_ACIII: {
    material: "Argamassa Colante ACIII",
    categoria: "argamassa",
    unidade: "kg",
    consumoPorUnidade: 5,
    perdaPadrao: 0,
    fonte: FONTE_SINAPI_ARGAMASSA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  REJUNTE: {
    material: "Rejunte",
    categoria: "rejunte",
    unidade: "kg",
    consumoPorUnidade: 0.5,
    perdaPadrao: 0,
    fonte: FONTE_SINAPI_REJUNTE,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  RODAPE_CERAMICO: {
    material: "Rodapé Linear",
    categoria: "rodape",
    unidade: "m",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_RODAPE,
    fonte: FONTE_SINAPI_RODAPE,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  EMBOCO_REBOCO_INTERNO: {
    material: "Emboço e Reboco Interno",
    categoria: "parede",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_EMBOCO,
    fonte: FONTE_SINAPI_EMBOCO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  PINTURA_ACRILICA: {
    material: "Pintura Acrílica Interna (2 demãos)",
    categoria: "tinta",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_PINTURA,
    fonte: FONTE_SINAPI_PINTURA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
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
  fonte: FONTE_SINAPI_REVESTIMENTOS,
  dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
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
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  CIMENTO_CP_II: {
    material: "Cimento CP-II",
    categoria: "aglomerante",
    unidade: "kg",
    consumoPorUnidade: 0,
    perdaPadrao: 0,
    fonte: "Índice a definir — material modelado para a Fase 2",
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  AREIA_MEDIA: {
    material: "Areia Média",
    categoria: "agregado",
    unidade: "m³",
    consumoPorUnidade: 0,
    perdaPadrao: 0,
    fonte: "Índice a definir — material modelado para a Fase 2",
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
} as const satisfies Record<string, Material>;

/** Revestimentos cadastrados, na ordem em que o lookup por acabamento os testa. */
export const REVESTIMENTOS_CADASTRADOS: readonly Material[] = [
  MATERIAIS.PORCELANATO_90X90,
  MATERIAIS.PORCELANATO_60X60,
  MATERIAIS.CERAMICA_45X45,
  MATERIAIS.LAMINADO,
];
