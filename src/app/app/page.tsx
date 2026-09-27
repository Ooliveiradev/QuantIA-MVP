import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand/brand-logo";
import { UploadCard } from "@/components/upload/upload-card";

export const metadata: Metadata = {
  title: "Levantamento | QuantIA",
  robots: { index: false, follow: false },
};

export default function WorkspacePage() {
  return (
    <>
      <a href="#workspace" className="sr-only focus:not-sr-only focus:p-3">
        Ir para o levantamento
      </a>
      <header className="border-b bg-card print:hidden">
        <div className="page-container flex items-center justify-between gap-4 py-4">
          <BrandLogo />
          <span className="text-xs text-muted-foreground">
            Beta • Levantamento de materiais
          </span>
        </div>
      </header>
      <main
        id="workspace"
        className="page-container min-w-0 flex-1 py-8 pb-24 print:py-0"
      >
        <UploadCard />
      </main>
    </>
  );
}
