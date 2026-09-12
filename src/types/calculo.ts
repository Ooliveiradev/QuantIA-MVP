import type { NivelConfianca } from "@/types/extraction";

/**
 * Procedência e rastreabilidade da grandeza calculada (Issue #84).
 */
export interface OrigemDadoCalculo {
  /** Nomes dos ambientes que originaram o cálculo. */
  ambientes: string[];
  /** Pranchas ou páginas do PDF onde os dados foram lidos. */
  paginas: number[];
  /** Se o dado foi lido diretamente da prancha ou derivado. */
  classeDado?: "lido" | "derivado";
}

/**
 * Referência normativa e técnica da composição utilizada (SINAPI, TCPO, etc.) (Issue #85 e #84).
 */
export interface ReferenciaComposicao {
  fonte: string;
  codigo?: string;
  descricao?: string;
  consumoPorUnidade?: number;
  unidadeConsumo?: string;
  dataVigencia?: string;
}

/**
 * Memória de cálculo estruturada: auditável elo a elo (Issue #84).
 */
export interface MemoriaCalculoEstruturada {
  origem: OrigemDadoCalculo;
  grandezaBase: number;
  unidadeBase: string;
  perdaAplicadaPercentual: number;
  grandezaComPerda: number;
  composicao?: ReferenciaComposicao;
  textoFormatado: string;
}

/**
 * Formato de saída do Motor de Cálculo (`lib/calculator`), consumido pelo
 * Dashboard de resultados (Epic #5, Issue #83 e Issue #84).
 */
export interface ItemCalculo {
  material: string;
  unidade: string;
  quantidade: number;
  /** Texto explicativo de como a quantidade foi obtida (memória de cálculo). */
  memoria: string;
  /** Memória de cálculo estruturada e tipada para auditoria e exportação (Issue #84). */
  memoriaEstruturada?: MemoriaCalculoEstruturada;
  /** Nível de confiança propagado deterministicamente a partir dos ambientes que compõem o item. */
  confianca?: NivelConfianca;
}

export interface ResultadoCalculo {
  areaTotalM2: number;
  areaComPerdaM2: number;
  itens: ItemCalculo[];
}

