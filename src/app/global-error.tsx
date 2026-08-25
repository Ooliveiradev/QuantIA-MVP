"use client";

import { useEffect } from "react";

type GlobalErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Error boundary da raiz do App Router: só entra em ação quando o próprio
 * RootLayout lança uma exceção. Por substituir o layout inteiro, precisa
 * renderizar <html>/<body> e evita depender de estilos/fontes externas para
 * garantir que sempre exiba algo legível em vez de tela branca.
 */
export default function GlobalErrorPage({
  error,
  reset,
}: GlobalErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{
          display: "flex",
          minHeight: "100vh",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          padding: "2rem",
          textAlign: "center",
          fontFamily:
            "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        }}
      >
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: "1.125rem", fontWeight: 600 }}>
            Algo deu errado
          </h1>
          <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>
            Ocorreu um erro inesperado ao carregar o QuantIA. Tente novamente
            em instantes.
          </p>
        </div>
        <button
          onClick={reset}
          style={{
            border: "1px solid #d1d5db",
            borderRadius: "0.5rem",
            padding: "0.375rem 0.75rem",
            fontSize: "0.8rem",
            fontWeight: 500,
            background: "transparent",
            cursor: "pointer",
          }}
        >
          Tentar novamente
        </button>
      </body>
    </html>
  );
}
