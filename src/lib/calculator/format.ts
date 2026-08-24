/** Formata um número no padrão pt-BR (vírgula decimal), usado na memória de cálculo. */
export function formatarNumeroPtBr(valor: number, casasDecimais = 2): string {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  });
}
