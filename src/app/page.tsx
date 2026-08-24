import { UploadCard } from "@/components/upload/upload-card";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16">
      <div className="flex max-w-lg flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-semibold text-foreground">QuantIA</h1>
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
