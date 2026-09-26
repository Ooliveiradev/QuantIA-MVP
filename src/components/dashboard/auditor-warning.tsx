import { Icon } from "@/components/ui/icon";
import type { Inconsistencia } from "@/types/auditor";

type AuditorWarningProps = {
  inconsistencias: Inconsistencia[];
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
function AuditorWarning({ inconsistencias }: AuditorWarningProps) {
  if (inconsistencias.length === 0) return null;

  const titulo =
    inconsistencias.length === 1
      ? "1 ponto precisa de atenção"
      : `${inconsistencias.length} pontos precisam de atenção`;

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm dark:border-amber-400/30"
    >
      <div className="flex items-center gap-2 font-medium text-amber-800 dark:text-amber-400">
        <Icon name="warning" size={18} className="shrink-0" />
        {titulo}
      </div>
      <ul className="list-disc space-y-1.5 pl-6 text-amber-900/80 dark:text-amber-300/90">
        {inconsistencias.map((inconsistencia) => (
          <li
            key={`${inconsistencia.tipo}:${inconsistencia.ambiente}:${inconsistencia.mensagem}`}
          >
            {getBadgeSeveridade(inconsistencia.severidade)}
            <span>{inconsistencia.mensagem}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { AuditorWarning };
