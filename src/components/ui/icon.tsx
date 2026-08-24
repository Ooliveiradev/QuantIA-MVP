import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

type IconProps = {
  /** Nome do ícone no Material Symbols (ex: "home", "check_circle"). Lista completa em https://fonts.google.com/icons */
  name: string;
  /** Tamanho em px. Default: 24 (tamanho nativo da fonte). */
  size?: number;
  /** Preenchido (equivalente ao eixo FILL do Material Symbols). Default: false. */
  fill?: boolean;
  /** Espessura do traço (eixo wght). Default: 400. */
  weight?: 100 | 200 | 300 | 400 | 500 | 600 | 700;
  className?: string;
};

function Icon({
  name,
  size = 24,
  fill = false,
  weight = 400,
  className,
}: IconProps) {
  const style: CSSProperties = {
    fontSize: size,
    fontVariationSettings: `'FILL' ${fill ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' ${size}`,
  };

  return (
    <span
      aria-hidden="true"
      data-slot="icon"
      className={cn("material-symbols-outlined select-none", className)}
      style={style}
    >
      {name}
    </span>
  );
}

export { Icon };
