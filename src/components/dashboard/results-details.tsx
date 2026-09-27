import { Icon } from "@/components/ui/icon";
import { AmbientesTable } from "@/components/dashboard/ambientes-table";
import { MaterialsTable } from "@/components/dashboard/materials-table";
import type { Ambiente } from "@/types/extraction";
import type { ResultadoCalculo } from "@/types/calculo";

export type ViewMode = "todos" | "ambientes" | "materiais";

export function ResultsDetails({
  ambientes,
  resultado,
  modoVisualizacao,
  ambientesEditados,
  onViewChange,
  onAmbientesChange,
}: {
  ambientes: Ambiente[];
  resultado: ResultadoCalculo;
  modoVisualizacao: ViewMode;
  ambientesEditados: boolean;
  onViewChange: (modo: ViewMode) => void;
  onAmbientesChange: (ambientes: Ambiente[]) => void;
}) {
  return (
    <>
      <dl className="grid gap-3 border-y py-4 text-xs sm:grid-cols-3">
        <div>
          <dt className="font-semibold">Lido</dt>
          <dd className="mt-1 text-muted-foreground">
            Informação explícita no documento, sujeita à conferência da
            transcrição.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Derivado</dt>
          <dd className="mt-1 text-muted-foreground">
            Grandeza calculada a partir de medidas ou hipóteses geométricas.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Parametrizado</dt>
          <dd className="mt-1 text-muted-foreground">
            Consumos, perdas e premissas aplicados ao cálculo. Não são leitura
            da prancha.
          </dd>
        </div>
      </dl>
      {ambientesEditados && (
        <p role="status" className="text-sm text-muted-foreground">
          Bases revisadas pelo usuário. Os materiais e as exportações usam os
          dados atuais; a origem documental indica a leitura anterior à revisão.
        </p>
      )}

      {/* Seletor de Modo de Exibição (oculto na impressão) */}
      <div className="flex items-center justify-between border-b border-border/80 pb-2 print:hidden">
        <div
          role="group"
          aria-label="Visualização dos resultados"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-muted/60 p-1"
        >
          <button
            type="button"
            onClick={() => onViewChange("todos")}
            aria-pressed={modoVisualizacao === "todos"}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modoVisualizacao === "todos"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon name="view_agenda" size={16} />
            Visão Completa
          </button>
          <button
            type="button"
            onClick={() => onViewChange("ambientes")}
            aria-pressed={modoVisualizacao === "ambientes"}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modoVisualizacao === "ambientes"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon name="room_preferences" size={16} />
            Ambientes ({ambientes.length})
          </button>
          <button
            type="button"
            onClick={() => onViewChange("materiais")}
            aria-pressed={modoVisualizacao === "materiais"}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modoVisualizacao === "materiais"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon name="inventory_2" size={16} />
            Materiais ({resultado.itens.length})
          </button>
        </div>
      </div>

      {/* Seção 1: Ambientes Extraídos & Edição Inline */}
      <section
        id="revisao-ambientes"
        tabIndex={-1}
        aria-labelledby="titulo-ambientes"
        className={`min-w-0 scroll-mt-4 space-y-4 ${modoVisualizacao === "materiais" ? "hidden print:block" : ""}`}
      >
        <div className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <h2
                id="titulo-ambientes"
                className="text-base font-semibold flex items-center gap-2"
              >
                <Icon
                  name="room_preferences"
                  size={20}
                  className="text-primary"
                />
                Ambientes para revisão
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Nomes, áreas e acabamentos disponíveis para conferência.
              </p>
            </div>
          </div>
        </div>
        <AmbientesTable ambientes={ambientes} onChange={onAmbientesChange} />
      </section>

      {/* Seção 2: Quantitativo de Materiais com Confiança */}
      <section
        id="revisao-materiais"
        tabIndex={-1}
        aria-labelledby="titulo-materiais"
        className={`min-w-0 space-y-4 ${modoVisualizacao === "ambientes" ? "hidden print:block" : ""}`}
      >
        <h2
          id="titulo-materiais"
          className="text-base font-semibold flex items-center gap-2"
        >
          <Icon name="inventory_2" size={20} className="text-primary" />
          <span>Quantitativo de materiais</span>
        </h2>
        <p className="text-xs text-muted-foreground">
          Projeto: quantidade líquida. Compra: quantidade com acréscimo
          comercial, na unidade indicada; não representa embalagens fechadas.
        </p>
        <MaterialsTable itens={resultado.itens} />
      </section>
    </>
  );
}
