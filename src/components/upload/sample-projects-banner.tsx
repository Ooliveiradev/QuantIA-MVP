"use client";

import { Icon } from "@/components/ui/icon";
import { PROJETOS_AMOSTRA, type ProjetoAmostra } from "@/lib/samples/projects";

interface SampleProjectsBannerProps {
  onSelectSample: (sample: ProjetoAmostra) => void;
}

export function SampleProjectsBanner({
  onSelectSample,
}: SampleProjectsBannerProps) {
  return (
    <div className="mt-4 rounded-xl border border-dashed border-border bg-card/50 p-3.5">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon name="auto_awesome" size={14} />
        </span>
        <span className="text-xs font-semibold text-foreground">
          Sem prancha no momento?
        </span>
        <span className="text-[11px] text-muted-foreground">
          Experimente o fluxo completo em 1 clique:
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {PROJETOS_AMOSTRA.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelectSample(sample)}
            className="group flex flex-col items-start rounded-lg border border-border/70 bg-background/60 p-2.5 text-left hover:border-primary/60 hover:bg-muted/40 transition-colors"
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">
                {sample.titulo}
              </span>
              <span className="text-[10px] rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                {sample.areaAproximadaM2}m²
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground leading-tight">
              {sample.descricao}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
