import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { Ambiente } from "@/types/extraction";
import type { PremissasObra } from "@/components/dashboard/project-parameters-bar";

export type PerfilExportacao = "comercial" | "tecnico" | "auditoria";

export type TemaExportacao = "navy" | "emerald" | "graphite";

export interface ConfiguracaoExportacao {
  nomeProjeto: string;
  nomeCliente?: string;
  responsavelTecnico?: string;
  perfil: PerfilExportacao;
  tema: TemaExportacao;
  incluirParecerExecutivo: boolean;
  parecerPersonalizado?: string;
  incluirAbaMemoria: boolean;
  incluirAbaAmbientes: boolean;
  incluirAbaInconsistencias: boolean;
  observacoes?: string;
}

export interface DadosExportacao {
  fileName: string;
  dataProcessamento?: string;
  modeloIa?: string;
  versaoPrompt?: string;
  premissas: PremissasObra;
  margemGlobalAtiva?: boolean;
  resultado: ResultadoCalculo;
  ambientes: Ambiente[];
  inconsistencias: Inconsistencia[];
  configuracao?: ConfiguracaoExportacao;
}
