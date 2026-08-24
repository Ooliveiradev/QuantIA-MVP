import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

type OverviewCardProps = {
  areaTotalM2: number;
};

/** Card de resumo com a área total extraída da planta (Epic #5, issue #33). */
function OverviewCard({ areaTotalM2 }: OverviewCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Icon name="square_foot" size={18} />
          Área total extraída
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-foreground">
          {formatarNumeroPtBr(areaTotalM2)}
          <span className="ml-1 text-lg font-normal text-muted-foreground">
            m²
          </span>
        </p>
      </CardContent>
    </Card>
  );
}

export { OverviewCard };
