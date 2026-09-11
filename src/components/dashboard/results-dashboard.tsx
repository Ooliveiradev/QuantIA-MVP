import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { AuditorWarning } from "@/components/dashboard/auditor-warning";
import { MaterialsTable } from "@/components/dashboard/materials-table";
import { OverviewCard } from "@/components/dashboard/overview-card";
import { ReportIssueButton } from "@/components/reporte/report-issue-button";
import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { ContextoTecnicoReporte } from "@/types/reporte";

type ResultsDashboardProps = {
  fileName: string;
  resultado: ResultadoCalculo;
  inconsistencias: Inconsistencia[];
  contextoTecnico?: Partial<ContextoTecnicoReporte>;
  onReset: () => void;
};

/**
 * Layout do dashboard de resultados: visão geral, tabela quantitativa e
 * memória de cálculo (Epic #5, issue #32).
 */
function ResultsDashboard({
  fileName,
  resultado,
  inconsistencias,
  contextoTecnico,
  onReset,
}: ResultsDashboardProps) {
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <Icon name="task_alt" size={18} className="shrink-0 text-foreground" />
          <span className="truncate text-foreground">{fileName}</span>
          <span className="shrink-0">processado com sucesso</span>
        </div>
        <div className="flex items-center gap-2">
          <ReportIssueButton
            variant="prominent"
            contextoTecnico={contextoTecnico}
          />
          <Button variant="outline" size="sm" onClick={onReset}>
            Enviar outro arquivo
          </Button>
        </div>
      </div>

      <AuditorWarning inconsistencias={inconsistencias} />

      <div className="flex flex-col gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-sm text-foreground">
          <Icon name="help_center" size={20} className="shrink-0 text-amber-500" />
          <span>
            Identificou áreas divergentes, ambientes faltando ou incoerência nos materiais?
          </span>
        </div>
        <ReportIssueButton
          variant="prominent"
          contextoTecnico={contextoTecnico}
        />
      </div>

      <OverviewCard areaTotalM2={resultado.areaTotalM2} />

      <Card>
        <CardHeader>
          <CardTitle>Quantitativo de materiais</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <MaterialsTable itens={resultado.itens} />
        </CardContent>
      </Card>
    </div>
  );
}

export { ResultsDashboard };
