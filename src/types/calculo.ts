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
  classeDado?: "lido" | "derivado" | "informado_usuario";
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
export type ModoCalculo = "sinapi_oficial" | "compra_canteiro";

/** Hipóteses estruturais confirmadas pelo usuário, independentes da leitura da prancha. */
export interface PremissasEstruturaisConfirmadas {
  estimativaEstrutura: boolean;
  /** Área da laje treliçada confirmada pelo usuário (m²). */
  areaLajeTrelicadaM2?: number;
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
  quantidadeProjeto?: number;
  quantidadeCompra?: number;
  modoCalculo?: ModoCalculo;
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
  /** Quantidade geométrica pura de projeto (sem perdas adicionadas), para alimentar o SINAPI oficial. */
  quantidadeProjeto?: number;
  /** Quantidade comercial recomendada para compras e canteiro (com perdas TCPO). */
  quantidadeCompra?: number;
  /** Modo de cálculo ativo (SINAPI Oficial ou Compra/Canteiro). */
  modoCalculo?: ModoCalculo;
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
  modoCalculo?: ModoCalculo;
  itens: ItemCalculo[];
}

/**
 * Procedência de uma grandeza física calculada ou lida (Issue #91).
 */
export type TipoProcedenciaGrandeza = "lido" | "derivado" | "informado_usuario";

/**
 * Representação de uma grandeza com valor, unidade, origem e nível de confiança (Issue #91).
 */
export interface GrandezaValor<T = number> {
  valor: T;
  unidade: string;
  origem: TipoProcedenciaGrandeza;
  confianca: NivelConfianca;
  ambientes?: string[];
  paginas?: number[];
  detalhes?: string;
}

/**
 * Área de piso agrupada por acabamento lido da planta (Issue #90).
 */
export interface GrandezaPisoPorAcabamento {
  acabamento: string | null;
  areaM2: number;
  ambientes: string[];
  paginas: number[];
  confianca: NivelConfianca;
}

/**
 * Detalhe de esquadria calculada para dedução de vãos e contagem (Issue #91).
 */
export interface ItemEsquadriaCalculada {
  tipo: "porta" | "janela";
  identificador?: string;
  larguraM: number;
  alturaM: number;
  quantidade: number;
  areaVaoTotalM2: number;
  ambiente?: string | null;
}

/**
 * Resumo físico de esquadrias (contagem e vãos) (Issue #91).
 */
export interface GrandezaEsquadrias {
  totalPortas: number;
  totalJanelas: number;
  totalUnidades: number;
  vaoPortasM2: number;
  vaoJanelasM2: number;
  areaTotalVaosM2: number;
  /** Área de dedução efetiva segundo o critério normativo SINAPI/TCPO (Regra dos 2,00 m²). */
  areaDescontoVaosNormativoM2: number;
  vaoPortasLinearM: number;
  /** Comprimento total de vergas lineares (m) considerando transpasse normativo de 20cm cada lado. */
  comprimentoVergasM?: number;
  /** Comprimento total de contravergas lineares (m) sob janelas com transpasse de 20cm cada lado. */
  comprimentoContravergasM?: number;
  /** Comprimento linear total de soleiras de granito sob portas (m). */
  comprimentoSoleirasM?: number;
  /** Comprimento linear total de peitoris de granito sob janelas (m). */
  comprimentoPeitorisM?: number;
  origemVaos: "quadro_esquadrias" | "parametrico";
  itens: ItemEsquadriaCalculada[];
}

/**
 * Detalhamento físico por ambiente (área, perímetro, vão e pé-direito) (Issue #91).
 */
export interface DetalheAmbienteFisico {
  nome: string;
  areaM2: number;
  tipoAcabamento: string | null;
  perimetroBrutoM: number;
  vaoPortaM: number;
  perimetroLiquidoM: number;
  peDireitoM: number;
  areaParedesBrutaM2: number;
  areaParedesLiquidaM2: number;
  volumeM3: number;
  paginaOrigem?: number | null;
  confianca: NivelConfianca;
}

/**
 * Contrato do Agente Quantificador (`src/lib/quantificador/`):
 * Grandezas físicas puras do edifício (m², m, m³, un), totalmente independentes
 * de composições, materiais, SINAPI ou perdas (Issue #90 e #91).
 */
export interface GrandezasFisicas {
  /** Áreas de piso em m² agrupadas pelo acabamento lido na prancha */
  pisosPorAcabamento: GrandezaPisoPorAcabamento[];
  /** Área total de piso (m²) somando todos os ambientes com área extraída */
  areaTotalPisoM2: GrandezaValor;
  /** Perímetro bruto total em metros lineares (m) */
  perimetroBrutoTotalM: GrandezaValor;
  /** Perímetro líquido total (m) deduzindo vãos de portas */
  perimetroLiquidoTotalM: GrandezaValor;
  /** Pé-direito adotado em metros (m) */
  peDireitoM: GrandezaValor;
  /** Área bruta total de paredes verticais (m²) = perímetro bruto × pé-direito */
  areaParedesBrutaM2: GrandezaValor;
  /** Área líquida total de paredes verticais (m²) = área bruta − vãos de esquadrias */
  areaParedesLiquidaM2: GrandezaValor;
  /** Contagem física de esquadrias e dimensionamento de vãos (un e m²) */
  esquadrias: GrandezaEsquadrias;
  /** Volume total geométrico interno (m³) = área de piso × pé-direito */
  volumeTotalM3: GrandezaValor;
  /** Detalhamento geométrico individual de cada ambiente extraído com área */
  ambientesDetalhados: DetalheAmbienteFisico[];
  /** Volume de concreto estrutural usinado (m³) (Issue #87) */
  volumeConcretoEstruturalM3?: GrandezaValor;
  /** Massa total de armadura de aço CA-50/60 (kg) (Issue #87) */
  massaAcoEstruturalKg?: GrandezaValor;
  /** Área de formas de madeira (m²) (Issue #87) */
  areaFormasEstruturalM2?: GrandezaValor;
  /** Total de pontos elétricos de tomada e iluminação (un) (Issue #87) */
  totalPontosEletricos?: GrandezaValor;
  /** Comprimento de eletrodutos flexíveis (m) (Issue #87) */
  comprimentoEletrodutosM?: GrandezaValor;
  /** Comprimento de cabos flexíveis de cobre (m) (Issue #87) */
  comprimentoCabosEletricosM?: GrandezaValor;
  /** Comprimento total de tubulação PVC esgoto (m) (Issue #87) */
  tubulacaoEsgotoM?: GrandezaValor;
  /** Comprimento total de tubulação PVC água fria (m) (Issue #87) */
  tubulacaoAguaFriaM?: GrandezaValor;
}

