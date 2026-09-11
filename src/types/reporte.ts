export const TIPOS_PROBLEMA = [
  "area_incorreta",
  "ambiente_faltando",
  "acabamento_errado",
  "erro_calculo",
  "falha_tecnica",
  "outro",
] as const;

export type TipoProblema = (typeof TIPOS_PROBLEMA)[number];

export const LABELS_TIPO_PROBLEMA: Record<TipoProblema, string> = {
  area_incorreta: "Área incorreta",
  ambiente_faltando: "Ambiente faltando",
  acabamento_errado: "Acabamento errado",
  erro_calculo: "Erro de cálculo",
  falha_tecnica: "Falha técnica",
  outro: "Outro",
};

export interface ContextoTecnicoReporte {
  projetoId?: string | null;
  promptVersion?: string | null;
  geminiModel?: string | null;
  extracaoJson?: Record<string, unknown> | null;
  resultadoCalculo?: Record<string, unknown> | null;
  inconsistencias?: unknown[] | null;
  userAgent?: string | null;
  url?: string | null;
  timestamp: string;
}

export interface ReporteInput {
  tipoProblema: TipoProblema;
  descricao: string;
  incluiPlanta?: boolean;
  consentimentoPlanta?: boolean;
  contextoTecnico?: ContextoTecnicoReporte;
}

export type StatusReporte = "aberto" | "em_analise" | "resolvido" | "descartado";

export interface ReporteRegistro {
  id: string;
  userId: string | null;
  tipoProblema: TipoProblema;
  descricao: string;
  incluiPlanta: boolean;
  plantaUrl?: string | null;
  plantaNome?: string | null;
  consentimentoPlanta: boolean;
  contextoTecnico: ContextoTecnicoReporte | null;
  status: StatusReporte;
  createdAt: string;
}

export type ReporteApiResponse =
  | {
      status: "ok";
      message: string;
      reporteId: string;
    }
  | {
      status: "error";
      message: string;
      fieldErrors?: Record<string, string[]>;
    };
