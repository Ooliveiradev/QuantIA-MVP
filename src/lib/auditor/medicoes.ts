import { isAreaMolhadaInterna } from "@/lib/calculator/acabamento";
import type { OpcoesCalculo } from "@/lib/calculator/calculator";
import type { Inconsistencia } from "@/types/auditor";
import type { Ambiente } from "@/types/extraction";

/** Expõe serviços sem medição confirmada e limitações do revestimento parcial. */
export function auditarMedicoesConfirmadas(
  ambientes: readonly Ambiente[],
  opcoes: OpcoesCalculo,
): Inconsistencia[] {
  const inclui = (id: NonNullable<OpcoesCalculo["scopeItemIds"]>[number]) =>
    !opcoes.scopeItemIds || opcoes.scopeItemIds.includes(id);
  const areaValida = (area: number | undefined) =>
    area !== undefined && Number.isFinite(area) && area > 0;
  const pendencias = [
    {
      id: "alvenaria" as const,
      area: opcoes.areaAlvenariaLiquidaM2,
      nome: "alvenaria líquida de paredes únicas",
    },
    {
      id: "fachada" as const,
      area: opcoes.areaFachadaLiquidaM2,
      nome: "fachada externa líquida",
    },
    {
      id: "revestimento_parede" as const,
      area: opcoes.areaRevestimentoParedeM2,
      nome: "revestimento cerâmico de parede",
    },
  ].filter(({ id, area }) => inclui(id) && !areaValida(area));
  const inconsistencias: Inconsistencia[] = pendencias.map(({ nome }) => ({
    tipo: "MEDICAO_AUSENTE",
    ambiente: nome,
    mensagem: `Área de ${nome} não informada; quantitativo omitido para evitar estimativa sem geometria ou acabamento confirmado.`,
    severidade: "media",
    acaoSugerida:
      "Informe a área líquida medida nas premissas de obra ou remova este serviço do escopo.",
  }));
  if (
    areaValida(opcoes.areaRevestimentoParedeM2) &&
    inclui("revestimento_parede") &&
    inclui("pintura") &&
    ambientes.some((ambiente) => isAreaMolhadaInterna(ambiente.nome))
  ) {
    inconsistencias.push({
      tipo: "MEDICAO_AUSENTE",
      ambiente: "Pintura de áreas molhadas",
      mensagem:
        "Pintura nos cômodos com revestimento cerâmico foi omitida. Paredes parcialmente azulejadas exigem medição específica da pintura remanescente fora deste quantitativo.",
      severidade: "media",
    });
  }
  return inconsistencias;
}
