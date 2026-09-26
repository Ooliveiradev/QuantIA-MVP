import type { ItemCalculo } from "@/types/calculo";

/** Quantidades independentes do regime ativo, para exibição e exportação. */
export function obterQuantidadesItem(item: ItemCalculo): {
  projeto: number;
  compra: number;
  perdaComercial: number;
} {
  const projeto =
    item.quantidadeProjeto ??
    item.memoriaEstruturada?.quantidadeProjeto ??
    item.memoriaEstruturada?.grandezaBase ??
    item.quantidade;
  const compra =
    item.quantidadeCompra ??
    item.memoriaEstruturada?.quantidadeCompra ??
    item.quantidade;

  return {
    projeto,
    compra,
    perdaComercial: projeto > 0 ? compra / projeto - 1 : 0,
  };
}
