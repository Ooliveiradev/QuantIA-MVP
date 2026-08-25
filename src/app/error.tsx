"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Error boundary da rota raiz (App Router). Evita tela branca quando algum
 * componente da árvore lança uma exceção não tratada durante a renderização.
 */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <Icon name="error" className="text-destructive" size={32} />
      <div className="flex max-w-md flex-col gap-1">
        <h1 className="text-lg font-semibold text-foreground">
          Algo deu errado
        </h1>
        <p className="text-sm text-muted-foreground">
          Ocorreu um erro inesperado ao carregar esta página. Tente novamente.
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={reset}>
        <Icon name="refresh" />
        Tentar novamente
      </Button>
    </main>
  );
}
