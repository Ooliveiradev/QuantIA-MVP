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
    <section aria-label="Projetos de demonstração">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon name="auto_awesome" size={14} />
        </span>
        <h2 className="text-base font-semibold text-foreground">
          Sem prancha no momento?
        </h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Demonstração com dados fictícios. Nenhum PDF é analisado ao abrir uma
        amostra.
      </p>

      <div className="grid grid-cols-1 gap-3">
        {PROJETOS_AMOSTRA.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelectSample(sample)}
            className="group flex flex-col items-start rounded-lg border border-border/70 bg-background/60 p-2.5 text-left hover:border-primary/60 hover:bg-muted/40 transition-colors"
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">
                {sample.titulo}
              </span>
              <span className="tabular-nums text-xs rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                {sample.areaAproximadaM2}m²
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground leading-tight">
              {sample.descricao}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
