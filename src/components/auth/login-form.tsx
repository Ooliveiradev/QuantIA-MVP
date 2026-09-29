"use client";

import { useState, type SubmitEvent } from "react";
import {
  connectAuthEmulator,
  getAuth,
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { Icon } from "@/components/ui/icon";
import { clearLocalProjectData } from "@/lib/auth/local-data";
import { getFirebaseApp } from "@/lib/firebase/client";

export function LoginForm({ unavailable = false }: { unavailable?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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
    const app = getFirebaseApp();
    if (!app) {
      setError("O acesso à beta está temporariamente indisponível.");
      setPending(false);
      return;
    }

    const auth = getAuth(app);
    const emulatorHost = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST;
    if (
      process.env.NODE_ENV !== "production" &&
      emulatorHost &&
      !auth.emulatorConfig
    ) {
      connectAuthEmulator(auth, `http://${emulatorHost}`, {
        disableWarnings: true,
      });
    }
    let authenticated = false;
    try {
      await setPersistence(auth, inMemoryPersistence);
      const credential = await signInWithEmailAndPassword(
        auth,
        String(form.get("email") ?? ""),
        String(form.get("password") ?? ""),
      );
      const idToken = await credential.user.getIdToken();
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(
          body?.message ??
            "Não foi possível entrar. Confira os dados e seu acesso à beta.",
        );
      } else {
        authenticated = true;
      }
    } catch {
      setError("Não foi possível entrar. Confira os dados e sua conexão.");
    } finally {
      // The server owns the session; never persist an SDK identity in the browser.
      await signOut(auth).catch(() => undefined);
      setPending(false);
    }
    if (authenticated) window.location.replace("/app");
  };

  return (
    <form
      method="post"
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
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={1024}
            disabled={unavailable || pending}
            className="min-h-12 w-full rounded-md border bg-background py-2 pl-3 pr-12"
          />
          <button
            type="button"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            disabled={unavailable || pending}
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            <Icon
              name={showPassword ? "visibility_off" : "visibility"}
              size={20}
            />
          </button>
        </div>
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
