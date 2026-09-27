import type { PremissasObra } from "@/components/dashboard/project-parameters-bar";

export function ProjectMeasurementsFields({
  premissas,
  onChange,
}: {
  premissas: PremissasObra;
  onChange: (premissas: PremissasObra) => void;
}) {
  return (
    <fieldset className="rounded-md border border-border/70 p-3">
      <legend className="px-1 text-xs font-semibold">
        Medições e acabamentos confirmados
      </legend>
      <p className="mb-3 text-xs text-muted-foreground">
        Preencha apenas áreas líquidas medidas e sistemas de material
        confirmados. Ao informar uma área, você confirma o acabamento descrito
        no campo. Deixe em branco quando faltar medida ou especificação.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            [
              "areaAlvenariaLiquidaM2",
              "Bloco cerâmico 9×19×19 e argamassa 1:2:8 (m² líquidos)",
            ],
            [
              "areaFachadaLiquidaM2",
              "Fachada chapisco, emboço hidrófugo e pintura acrílica (m² líquidos)",
            ],
            [
              "areaRevestimentoParedeM2",
              "Azulejo de parede em áreas molhadas (m² líquidos)",
            ],
          ] as const
        ).map(([chave, rotulo]) => (
          <label key={chave} className="text-xs font-medium">
            <span className="mb-1 block">{rotulo}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={premissas[chave] ?? ""}
              onChange={(event) => {
                const valor =
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value);
                if (
                  valor === undefined ||
                  (Number.isFinite(valor) && valor > 0)
                ) {
                  onChange({ ...premissas, [chave]: valor });
                }
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm tabular-nums"
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={premissas.incluirSoleirasGranito ?? false}
            onChange={(event) =>
              onChange({
                ...premissas,
                incluirSoleirasGranito: event.target.checked,
              })
            }
          />
          Soleiras de granito especificadas
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={premissas.incluirPeitorisGranito ?? false}
            onChange={(event) =>
              onChange({
                ...premissas,
                incluirPeitorisGranito: event.target.checked,
              })
            }
          />
          Peitoris de granito especificados
        </label>
      </div>
    </fieldset>
  );
}
