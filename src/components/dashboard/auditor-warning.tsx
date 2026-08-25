import { Icon } from "@/components/ui/icon";
import type { Inconsistencia } from "@/types/auditor";

type AuditorWarningProps = {
  inconsistencias: Inconsistencia[];
};

/**
 * Alerta não bloqueante do Agente Auditor: lista os ambientes com falhas de
 * extração para o usuário conferir a planta original (Epic #6, issue #37).
 */
function AuditorWarning({ inconsistencias }: AuditorWarningProps) {
  if (inconsistencias.length === 0) return null;

  const titulo =
    inconsistencias.length === 1
      ? "1 ambiente precisa de atenção"
      : `${inconsistencias.length} ambientes precisam de atenção`;

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm dark:border-amber-400/30"
    >
      <div className="flex items-center gap-2 font-medium text-amber-800 dark:text-amber-400">
        <Icon name="warning" size={18} className="shrink-0" />
        {titulo}
      </div>
      <ul className="list-disc space-y-1 pl-6 text-amber-900/80 dark:text-amber-300/90">
        {inconsistencias.map((inconsistencia) => (
          <li key={inconsistencia.ambiente}>{inconsistencia.mensagem}</li>
        ))}
      </ul>
    </div>
  );
}

export { AuditorWarning };
