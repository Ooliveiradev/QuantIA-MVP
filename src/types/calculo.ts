/**
 * Formato de saída do Motor de Cálculo (`lib/calculator`), consumido pelo
 * Dashboard de resultados (Epic #5).
 */
export interface ItemCalculo {
  material: string;
  unidade: string;
  quantidade: number;
  /** Texto explicativo de como a quantidade foi obtida (memória de cálculo). */
  memoria: string;
}

export interface ResultadoCalculo {
  areaTotalM2: number;
  areaComPerdaM2: number;
  itens: ItemCalculo[];
}
