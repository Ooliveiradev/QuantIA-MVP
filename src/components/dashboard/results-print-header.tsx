import type { PremissasObra } from "@/components/dashboard/project-parameters-bar";
import type { ResultadoCalculo } from "@/types/calculo";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

type ResultsPrintHeaderProps = {
  fileName: string;
  timestamp?: string;
  resultado: ResultadoCalculo;
  premissas: PremissasObra;
  margemGlobalAtiva: boolean;
};
function formatarDataSegura(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "—";
  const dia = String(d.getUTCDate()).padStart(2, "0");
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const ano = d.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

export function ResultsPrintHeader({
  fileName,
  timestamp,
  resultado,
  premissas,
  margemGlobalAtiva,
}: ResultsPrintHeaderProps) {
  return (
    <div className="hidden print:block border-b-2 border-primary pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            QUANTIA — Relatório Executivo de Quantitativos
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Extração arquitetônica e quantificação determinística de materiais
          </p>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">
            Prancha: {fileName.replace(/\.pdf$/i, "")}
          </p>
          <p>Emissão: {formatarDataSegura(timestamp)}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 text-xs tabular-nums border-t border-border pt-2 text-muted-foreground">
        <div>
          <span className="font-semibold text-foreground">Área Bruta:</span>{" "}
          {formatarNumeroPtBr(resultado.areaTotalM2)} m²
        </div>
        <div>
          <span className="font-semibold text-foreground">Área c/ Perda:</span>{" "}
          {formatarNumeroPtBr(resultado.areaComPerdaM2)} m²
        </div>
        <div>
          <span className="font-semibold text-foreground">Perdas:</span>{" "}
          {margemGlobalAtiva
            ? `Global ${premissas.margemPerdaPercentual}%`
            : "Padrão por material"}
        </div>
        <div>
          <span className="font-semibold text-foreground">Pé-direito:</span>{" "}
          {formatarNumeroPtBr(premissas.peDireitoM)} m
        </div>
      </div>
    </div>
  );
}
