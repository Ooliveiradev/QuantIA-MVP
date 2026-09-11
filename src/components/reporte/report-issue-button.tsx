"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ReportIssueModal } from "@/components/reporte/report-issue-modal";
import type { ContextoTecnicoReporte } from "@/types/reporte";

interface ReportIssueButtonProps {
  variant?: "prominent" | "outline" | "ghost" | "floating";
  className?: string;
  contextoTecnico?: Partial<ContextoTecnicoReporte>;
}

export function ReportIssueButton({
  variant = "outline",
  className,
  contextoTecnico,
}: ReportIssueButtonProps) {
  if (variant === "floating") {
    return (
      <ReportIssueModal contextoTecnico={contextoTecnico}>
        <Button
          variant="outline"
          size="sm"
          aria-label="Reportar problema"
          className={`fixed bottom-4 right-4 z-40 flex items-center gap-1.5 rounded-full border border-border/80 bg-background/90 px-3.5 py-2 shadow-lg backdrop-blur-xs hover:bg-muted ${className ?? ""}`}
        >
          <Icon name="report_problem" size={18} className="text-amber-500" />
          <span className="text-xs font-medium">Reportar problema</span>
        </Button>
      </ReportIssueModal>
    );
  }

  if (variant === "prominent") {
    return (
      <ReportIssueModal contextoTecnico={contextoTecnico}>
        <Button
          variant="outline"
          size="sm"
          className={`border-amber-500/40 bg-amber-500/10 text-foreground hover:bg-amber-500/20 dark:border-amber-500/30 ${className ?? ""}`}
        >
          <Icon name="report_problem" size={16} className="text-amber-500" />
          Reportar problema
        </Button>
      </ReportIssueModal>
    );
  }

  return (
    <ReportIssueModal contextoTecnico={contextoTecnico}>
      <Button variant={variant} size="sm" className={className}>
        <Icon name="report_problem" size={16} className="text-amber-500" />
        Reportar problema
      </Button>
    </ReportIssueModal>
  );
}
