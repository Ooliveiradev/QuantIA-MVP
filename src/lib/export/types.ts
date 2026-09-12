import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { Ambiente } from "@/types/extraction";
import type { PremissasObra } from "@/components/dashboard/project-parameters-bar";

export interface DadosExportacao {
  fileName: string;
  dataProcessamento?: string;
  modeloIa?: string;
  versaoPrompt?: string;
  premissas: PremissasObra;
  resultado: ResultadoCalculo;
  ambientes: Ambiente[];
  inconsistencias: Inconsistencia[];
}
