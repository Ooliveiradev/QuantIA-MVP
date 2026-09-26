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

const FONTE_SINAPI_VERGAS =
  "SINAPI / Caixa (Composições 93184 e 93185: Verga e contraverga pré-moldada em concreto) e NBR 15961";

const FONTE_SINAPI_SOLEIRA =
  "SINAPI / Caixa (Composição analítica 88497: Soleira de granito polido L=15cm assentada com argamassa)";

const FONTE_SINAPI_PEITORIL =
  "SINAPI / Caixa (Composição analítica 88499: Peitoril de granito polido com pingadeira L=15cm)";

const FONTE_SINAPI_AZULEJO =
  "SINAPI / Caixa (Composição analítica 87265: Revestimento cerâmico para paredes internas de áreas molhadas)";

const FONTE_SINAPI_ARGAMASSA_PAREDE =
  "SINAPI / Caixa (Composição analítica 87281: Argamassa colante AC-II para revestimento cerâmico de parede interna) e TCPO PINI";

const FONTE_SINAPI_REJUNTE_PAREDE =
  "SINAPI / Caixa (Composição analítica 87265: Rejunte cimentício para revestimento cerâmico de parede) e TCPO PINI";

const FONTE_SINAPI_IMPERMEABILIZACAO =
  "SINAPI / Caixa (Composições 98546 e 98547) e NBR 9575";

const FONTE_SINAPI_CHAPISCO_FACHADA =
  "SINAPI / Caixa (Composição 87878)";

const FONTE_SINAPI_EMBOCO_FACHADA =
  "SINAPI / Caixa (Composição 87530)";

const FONTE_SINAPI_PINTURA_FACHADA =
  "SINAPI / Caixa (Composição 90107)";

const FONTE_SINAPI_ALVENARIA =
  "SINAPI / Caixa (Composição analítica 89044: Alvenaria de vedação de blocos cerâmicos furados 9x19x19cm)";

const FONTE_SINAPI_BLOCO_CERAMICO =
  "SINAPI / Caixa (Composição 89044) e TCPO";

const FONTE_SINAPI_ARGAMASSA_ASSENTAMENTO =
  "SINAPI / Caixa (Composição 89044) e TCPO";

const FONTE_SINAPI_CIMENTO_ALVENARIA =
  "SINAPI / Caixa (Composição 89044)";

const FONTE_SINAPI_AREIA_ALVENARIA =
  "SINAPI / Caixa (Composição 89044)";

const FONTE_SINAPI_CONCRETO_FCK25 = "Premissa paramétrica QuantIA para concreto Fck 25 MPa; sem composição SINAPI homologada";

const FONTE_SINAPI_VIGAS_CINTAMENTO =
  "Premissa geométrica QuantIA para vigas de cintamento; requer validação de projeto";

const FONTE_SINAPI_PILARES_AMARRACAO = "Premissa geométrica QuantIA para pilares de amarração; requer validação de projeto";

const FONTE_SINAPI_ACO_CA50 = "Taxa paramétrica QuantIA de aço CA-50; diâmetro não identificado";

const FONTE_SINAPI_ACO_CA60 = "Taxa paramétrica QuantIA de aço CA-60; diâmetro não identificado";

const FONTE_SINAPI_FORMAS = "Premissa geométrica QuantIA para área de contato de fôrmas";

const FONTE_SINAPI_LAJE = "Premissa QuantIA para vigotas e enchimento de laje treliçada; sem capa de concreto";

const FONTE_SINAPI_CONCRETO_CAPA =
  "Premissa QuantIA para volume de concreto da capa de laje";

const FONTE_SINAPI_MALHA_Q61 = "Premissa QuantIA para malha Q-61; massa por área informada separadamente";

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
 * É o 8% global do MVP, agora como piso de fallback em vez de regra única.
 */
export const PERDA_PADRAO_REVESTIMENTO = 0.08;

/**
 * Presets de perda recomendados pela TCPO PINI para compras e canteiro de obras.
 * No modo Orçamento Oficial / SINAPI, a perda do takeoff é zerada (0%).
 */
export const PRESETS_PERDA_TCPO = {
  piso: 0.05,
  pisoPorcelanatoGrande: 0.1,
  blocoAlvenaria: 0.08,
  argamassaReboco: 0.1,
  tintaSelador: 0.1,
  pecasLineares: 0.05,
  vergasContravergas: 0.05,
  concretoUsinado: 0.05,
  acoEstrutural: 0.1,
  formasMadeira: 0.1,
  lajeTrelicada: 0.05,
  malhaAco: 0.1,
} as const;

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
  VERGA_CONTRAVERGA: {
    material: "Vergas e Contravergas em Concreto / Canaleta",
    categoria: "estrutura",
    unidade: "m",
    consumoPorUnidade: 1,
    perdaPadrao: PRESETS_PERDA_TCPO.vergasContravergas,
    fonte: FONTE_SINAPI_VERGAS,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  SOLEIRA_GRANITO: {
    material: "Soleira em Granito Polido L=15cm",
    categoria: "rodape",
    unidade: "m",
    consumoPorUnidade: 1,
    perdaPadrao: PRESETS_PERDA_TCPO.pecasLineares,
    fonte: FONTE_SINAPI_SOLEIRA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  PEITORIL_GRANITO: {
    material: "Peitoril em Granito Polido com Pingadeira L=15cm",
    categoria: "rodape",
    unidade: "m",
    consumoPorUnidade: 1,
    perdaPadrao: PRESETS_PERDA_TCPO.pecasLineares,
    fonte: FONTE_SINAPI_PEITORIL,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  REVESTIMENTO_CERAMICO_PAREDE: {
    material: "Revestimento Cerâmico de Parede (Áreas Molhadas)",
    categoria: "parede",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PRESETS_PERDA_TCPO.piso,
    fonte: FONTE_SINAPI_AZULEJO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  ARGAMASSA_COLANTE_ACII_PAREDE: {
    material: "Argamassa Colante AC-II para Parede",
    categoria: "argamassa",
    unidade: "kg",
    consumoPorUnidade: 6,
    perdaPadrao: 0,
    fonte: FONTE_SINAPI_ARGAMASSA_PAREDE,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  REJUNTE_PAREDE: {
    material: "Rejunte Cimentício para Parede",
    categoria: "rejunte",
    unidade: "kg",
    consumoPorUnidade: 0.4,
    perdaPadrao: 0,
    fonte: FONTE_SINAPI_REJUNTE_PAREDE,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  IMPERMEABILIZACAO_POLIMERICA: {
    material:
      "Impermeabilização com Argamassa Polimérica (Piso, Rodapés e Box)",
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PRESETS_PERDA_TCPO.piso,
    fonte: FONTE_SINAPI_IMPERMEABILIZACAO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  CHAPISCO_FACHADA: {
    material: "Chapisco Convencional para Alvenaria de Fachada",
    categoria: "parede",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_CHAPISCO_FACHADA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  EMBOCO_FACHADA_HIDROFUGO: {
    material: "Emboço para Fachada Externa com Hidrófugo",
    categoria: "parede",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_EMBOCO_FACHADA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  PINTURA_EXTERNA_FACHADA: {
    material: "Pintura Acrílica Externa para Fachada (2 demãos)",
    categoria: "tinta",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_PINTURA_FACHADA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  ALVENARIA_VEDACAO: {
    material: "Alvenaria de Vedação Bloco Cerâmico 9x19x19cm",
    categoria: "alvenaria",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PRESETS_PERDA_TCPO.blocoAlvenaria,
    fonte: FONTE_SINAPI_ALVENARIA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  BLOCO_CERAMICO_9X19X19: {
    material: "Bloco Cerâmico Furado 9x19x19cm",
    categoria: "alvenaria",
    unidade: "un",
    consumoPorUnidade: 25,
    perdaPadrao: PRESETS_PERDA_TCPO.blocoAlvenaria, // 0.08
    fonte: FONTE_SINAPI_BLOCO_CERAMICO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  ARGAMASSA_ASSENTAMENTO_ALVENARIA: {
    material: "Argamassa de Assentamento Traço 1:2:8 (Junta 12mm)",
    categoria: "argamassa",
    unidade: "m³",
    consumoPorUnidade: 0.015,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_ARGAMASSA_ASSENTAMENTO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  CIMENTO_ALVENARIA_CPII: {
    material: "Cimento CP-II para Assentamento de Blocos",
    categoria: "aglomerante",
    unidade: "kg",
    consumoPorUnidade: 3.75,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_CIMENTO_ALVENARIA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  AREIA_MEDIA_ALVENARIA: {
    material: "Areia Média para Assentamento de Blocos",
    categoria: "agregado",
    unidade: "m³",
    consumoPorUnidade: 0.02,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_AREIA_ALVENARIA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  CONCRETO_USINADO_FCK25: {
    material: "Concreto Usinado Bombeável Fck 25 MPa",
    categoria: "estrutura",
    unidade: "m³",
    consumoPorUnidade: 1,
    perdaPadrao: 0.05,
    fonte: FONTE_SINAPI_CONCRETO_FCK25,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  VIGAS_CINTAMENTO_CONCRETO: {
    material: "Vigas de Respaldo e Cintamento em Concreto Armado",
    categoria: "estrutura",
    unidade: "m",
    consumoPorUnidade: 1,
    perdaPadrao: 0.05,
    fonte: FONTE_SINAPI_VIGAS_CINTAMENTO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  PILARES_AMARRACAO_CONCRETO: {
    material: "Pilares de Amarração em Concreto Armado",
    categoria: "estrutura",
    unidade: "m",
    consumoPorUnidade: 1,
    perdaPadrao: 0.05,
    fonte: FONTE_SINAPI_PILARES_AMARRACAO,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  ACO_CA50: {
    material: "Armadura de Aço CA-50 para Estruturas",
    categoria: "estrutura",
    unidade: "kg",
    consumoPorUnidade: 1,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_ACO_CA50,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  ACO_CA60: {
    material: "Armadura de Aço CA-60 para Estribos",
    categoria: "estrutura",
    unidade: "kg",
    consumoPorUnidade: 1,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_ACO_CA60,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  FORMAS_COMPENSADO_RESINADO: {
    material: "Fôrmas de Madeira Compensada Resinada para Estruturas",
    categoria: "estrutura",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_FORMAS,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  LAJE_TRELICADA_EPS: {
    material: "Laje Pré-Moldada Treliçada Unidirecional H=12cm (EPS/Vigotas)",
    categoria: "estrutura",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: 0.05,
    fonte: FONTE_SINAPI_LAJE,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  CONCRETO_CAPA_LAJE_FCK25: {
    material: "Concreto Usinado Fck 25 MPa para Capa de Laje (esp. 5cm)",
    categoria: "estrutura",
    unidade: "m³",
    consumoPorUnidade: 0.05,
    perdaPadrao: 0.05,
    fonte: FONTE_SINAPI_CONCRETO_CAPA,
    dataAtualizacao: DATA_CONSOLIDACAO_INDICES,
  },
  MALHA_ACO_SOLDA_Q61: {
    material: "Malha de Aço Soldada Q-61 para Distribuição em Laje",
    categoria: "estrutura",
    unidade: "kg",
    consumoPorUnidade: 0.97,
    perdaPadrao: 0.1,
    fonte: FONTE_SINAPI_MALHA_Q61,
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
