import type { ExtractionResult } from "./extraction";

/**
 * Disciplinas suportadas no pipeline de Ingestão Multi-Documento (Issue #87 e docs/COBERTURA-MATERIAIS.md).
 */
export type DisciplinaDocumento =
  | "arquitetura"
  | "estrutural"
  | "eletrico"
  | "hidrossanitario";

export interface ItemElementoEstrutural {
  elemento: string;
  volumeM3: number;
  armaduraKg?: number;
  areaFormasM2?: number;
  pagina?: number;
}

export interface ExtracaoEstrutural {
  projeto?: string | null;
  volumeConcretoTotalM3: number | null;
  taxaAcoKgM3: number | null;
  massaTotalAcoKg: number | null;
  areaFormasM2: number | null;
  classeConcretoFck: string | null;
  elementos: ItemElementoEstrutural[];
}

export interface PontoEletricoAmbiente {
  ambiente: string;
  pontos: number;
  areaDeclaradaM2?: number | null;
  pagina?: number;
}

export interface ExtracaoEletrico {
  projeto?: string | null;
  totalPontosTomadaIluminacao: number;
  comprimentoEletrodutosM: number;
  comprimentoCabosFiosM: number;
  totalQuadrosDistribuicao: number;
  pontosPorAmbiente: PontoEletricoAmbiente[];
}

export interface TubulacaoHidrossanitariaAmbiente {
  ambiente: string;
  tipo: "agua_fria" | "esgoto";
  comprimentoM: number;
  areaDeclaradaM2?: number | null;
  pagina?: number;
}

export interface ExtracaoHidrossanitario {
  projeto?: string | null;
  comprimentoTubulacaoAguaFriaM: number;
  comprimentoTubulacaoEsgotoM: number;
  totalPontosConsumo: number;
  totalPecasConexoes: number;
  tubulacoesPorAmbiente: TubulacaoHidrossanitariaAmbiente[];
}

export interface DivergenciaAmbienteDisciplina {
  ambiente: string;
  areaArquiteturaM2: number;
  areaDisciplinaM2: number;
  disciplina: DisciplinaDocumento;
  diferencaM2: number;
  percentualDivergencia: number;
}

export interface DocumentoProcessadoInfo {
  nome: string;
  disciplina: DisciplinaDocumento;
  tamanhoBytes: number;
}

export interface ExtracaoMultiDocumento {
  projeto?: string | null;
  arquitetura?: ExtractionResult;
  estrutural?: ExtracaoEstrutural;
  eletrico?: ExtracaoEletrico;
  hidrossanitario?: ExtracaoHidrossanitario;
  documentosProcessados: DocumentoProcessadoInfo[];
  divergencias: DivergenciaAmbienteDisciplina[];
}
