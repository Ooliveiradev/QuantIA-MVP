import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandLogoProps = {
  inverse?: boolean;
  className?: string;
};

/** Wordmark and symbol for product surfaces. Use inverse on Blueprint panels. */
export function BrandLogo({ inverse = false, className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-heading text-xl font-semibold tracking-tight",
        inverse ? "text-[#f8fafc]" : "text-foreground",
        className,
      )}
    >
      {inverse ? (
        <Image
          src="/quantia-mark-on-dark.svg"
          alt=""
          aria-hidden="true"
          width={32}
          height={32}
          loading="eager"
          className="size-8 shrink-0"
        />
      ) : (
        <>
          <Image
            src="/quantia-mark.svg"
            alt=""
            aria-hidden="true"
            width={32}
            height={32}
            loading="eager"
            className="size-8 shrink-0 dark:hidden"
          />
          <Image
            src="/quantia-mark-on-dark.svg"
            alt=""
            aria-hidden="true"
            width={32}
            height={32}
            loading="eager"
            className="hidden size-8 shrink-0 dark:block"
          />
        </>
      )}
      <span aria-hidden="true">
        Quant
        <span className={inverse ? "text-[#6ee7b7]" : "text-success"}>IA</span>
      </span>
      <span className="sr-only">QuantIA</span>
    </span>
  );
}
