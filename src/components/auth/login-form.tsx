"use client";

import { useState, type SubmitEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { clearLocalProjectData } from "@/lib/auth/local-data";

export function LoginForm({ unavailable = false }: { unavailable?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const login = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    if (!clearLocalProjectData()) {
      setError(
        "O navegador não permitiu limpar os dados da sessão anterior. Limpe os dados deste site antes de continuar.",
      );
      setPending(false);
      return;
    }
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(
          body?.message ?? "Não foi possível entrar agora. Tente novamente.",
        );
        setPending(false);
        return;
      }
      // Fixed destination: never trust a returnTo/next supplied in a URL.
      window.location.replace("/app");
    } catch {
      setError("Verifique sua conexão e tente novamente.");
      setPending(false);
    }
  };

  return (
    <form
      method="post"
      action="/api/auth/login"
      onSubmit={login}
      className="mt-8 space-y-5"
      aria-busy={pending}
    >
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          disabled={unavailable || pending}
          className="min-h-12 w-full rounded-md border bg-background px-3"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={1024}
          disabled={unavailable || pending}
          className="min-h-12 w-full rounded-md border bg-background px-3"
        />
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-md bg-error-surface p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || unavailable}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
      >
        {pending ? "Entrando…" : "Entrar"}{" "}
        <Icon
          name={pending ? "progress_activity" : "arrow_forward"}
          size={18}
        />
      </button>
      <noscript>
        <p>
          Habilite JavaScript no navegador para entrar no espaço de trabalho.
        </p>
      </noscript>
      <p className="text-xs leading-5 text-muted-foreground">
        Use a conta que recebeu o convite. Não há cadastro público. Ao entrar,
        os dados locais de sessões anteriores serão removidos.
      </p>
    </form>
  );
}
