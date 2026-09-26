import { cn } from "@/lib/utils";

type DataValueProps = {
  value: number;
  unit: string;
  className?: string;
};

const NUMBER_FORMAT = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 2,
});

/** Formats a measured quantity while keeping digits aligned and its unit visible. */
export function DataValue({ value, unit, className }: DataValueProps) {
  return (
    <span className={cn("data-value", className)}>
      {NUMBER_FORMAT.format(value)}
      <span className="data-unit">&nbsp;{unit}</span>
    </span>
  );
}
