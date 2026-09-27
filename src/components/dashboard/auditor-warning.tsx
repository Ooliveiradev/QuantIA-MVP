import { Icon } from "@/components/ui/icon";
import type { Inconsistencia } from "@/types/auditor";

type AuditorWarningProps = {
  inconsistencias: Inconsistencia[];
  onReview?: (inconsistencia: Inconsistencia) => void;
};

function getBadgeSeveridade(severidade?: Inconsistencia["severidade"]) {
  switch (severidade) {
    case "alta":
      return (
        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-red-500/20 text-red-700 dark:bg-red-500/30 dark:text-red-300 mr-1.5 shrink-0">
          Alta
        </span>
      );
    case "media":
      return (
        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:bg-amber-500/30 dark:text-amber-300 mr-1.5 shrink-0">
          Média
        </span>
      );
    case "baixa":
      return (
        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-sky-500/20 text-sky-800 dark:bg-sky-500/30 dark:text-sky-300 mr-1.5 shrink-0">
          Aviso
        </span>
      );
    default:
      return null;
  }
}

/**
 * Alerta não bloqueante do Agente Auditor: lista as inconsistências
 * detectadas para conferência do orçamentista (Epic #6, Issues #37 e #88).
 */
function AuditorWarning({ inconsistencias, onReview }: AuditorWarningProps) {
  if (inconsistencias.length === 0) return null;

  const titulo =
    inconsistencias.length === 1
      ? "1 ponto precisa de atenção"
      : `${inconsistencias.length} pontos precisam de atenção`;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-lg border border-audit/40 bg-audit-surface px-4 py-4 text-sm text-audit"
    >
      <div className="flex items-center gap-2 font-medium">
        <Icon name="warning" size={18} className="shrink-0" />
        {titulo}
      </div>
      <ul className="max-h-80 space-y-4 overflow-y-auto pr-2 print:max-h-none print:overflow-visible">
        {inconsistencias.map((inconsistencia) => (
          <li
            key={`${inconsistencia.tipo}:${inconsistencia.ambiente}:${inconsistencia.mensagem}`}
          >
            <p className="mb-1 font-semibold">
              {inconsistencia.ambiente}
              {inconsistencia.pagina ? ` • Pág. ${inconsistencia.pagina}` : ""}
            </p>
            {getBadgeSeveridade(inconsistencia.severidade)}
            <span>{inconsistencia.mensagem}</span>
            <p className="mt-1 text-xs">
              {inconsistencia.acaoSugerida ??
                (inconsistencia.tipo === "AREA_AUSENTE"
                  ? "Sem área, este ambiente não contribui para os materiais calculados por área. Confira a medida na prancha e preencha o ambiente."
                  : "Confira este dado no documento de origem; ele pode afetar as quantidades ou a especificação dos materiais.")}
            </p>
            {onReview && (
              <button
                type="button"
                className="mt-2 inline-flex min-h-9 items-center gap-1 text-xs font-semibold underline underline-offset-4 print:hidden"
                onClick={() => onReview(inconsistencia)}
                aria-label={`Revisar ${inconsistencia.ambiente}`}
              >
                <Icon name="arrow_forward" size={16} />
                {inconsistencia.tipo === "MEDICAO_AUSENTE"
                  ? "Revisar premissas"
                  : inconsistencia.tipo === "CONFIANCA_BAIXA"
                    ? "Revisar material"
                    : "Revisar ambiente"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export { AuditorWarning };
