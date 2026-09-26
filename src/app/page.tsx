import { BrandLogo } from "@/components/brand/brand-logo";
import { UploadCard } from "@/components/upload/upload-card";

export default function Home() {
  return (
    <main className="page-container flex flex-1 flex-col items-center justify-center gap-8 py-12 sm:py-16">
      <div className="flex max-w-lg flex-col items-center gap-3 text-center">
        <h1>
          <BrandLogo />
        </h1>
        <p className="text-sm text-muted-foreground">
          Envie a planta baixa em PDF do seu projeto para gerar o levantamento
          quantitativo de materiais.
        </p>
      </div>
      <div className="w-full max-w-4xl">
        <UploadCard />
      </div>
    </main>
  );
}
