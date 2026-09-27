import { formatarNumeroPtBr } from "@/lib/calculator/format";

type OverviewCardProps = {
  areaTotalM2: number;
  ambientesCount?: number;
  materiaisCount?: number;
  alertasCount?: number;
};

/** Card de resumo com a área total extraída da planta (Epic #5, issue #33). */
function OverviewCard({
  areaTotalM2,
  ambientesCount = 0,
  materiaisCount = 0,
  alertasCount = 0,
}: OverviewCardProps) {
  return (
    <dl className="grid grid-cols-2 gap-5 border-y py-5 sm:grid-cols-4">
      <div>
        <dt className="text-xs text-muted-foreground">Área dos ambientes</dt>
        <dd className="mt-2 text-2xl font-semibold tabular-nums">
          <span>{formatarNumeroPtBr(areaTotalM2)}</span>
          <span className="ml-1 text-sm font-normal">m²</span>
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Ambientes</dt>
        <dd className="mt-2 text-2xl font-semibold tabular-nums">
          {ambientesCount}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Materiais</dt>
        <dd className="mt-2 text-2xl font-semibold tabular-nums">
          {materiaisCount}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Pontos de atenção</dt>
        <dd className="mt-2 text-2xl font-semibold tabular-nums">
          {alertasCount}
        </dd>
      </div>
    </dl>
  );
}

export { OverviewCard };
