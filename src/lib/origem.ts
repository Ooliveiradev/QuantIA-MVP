/** Páginas de origem únicas e ordenadas para a memória de cálculo. */
export function extrairPaginasAmbientes(
  ambientes: readonly { pagina_origem?: number | null }[],
): number[] {
  const paginas = Array.from(
    new Set(
      ambientes
        .map((ambiente) => ambiente.pagina_origem)
        .filter(
          (pagina): pagina is number =>
            typeof pagina === "number" && Number.isFinite(pagina),
        ),
    ),
  ).sort((a, b) => a - b);
  return paginas.length > 0 ? paginas : [1];
}
