/**
 * Dispara o download de um Blob no navegador sem vazamento de memória.
 */
export function baixarBlobNoNavegador(
  conteudo: string | Blob,
  nomeArquivo: string,
  tipoMime = "text/csv;charset=utf-8;",
): void {
  if (typeof window === "undefined") return;

  const blob =
    typeof conteudo === "string"
      ? new Blob([conteudo], { type: tipoMime })
      : conteudo;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", nomeArquivo);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
