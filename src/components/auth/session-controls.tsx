"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import {
  clearLocalProjectData,
  LOGOUT_EVENT_KEY,
  notifyOtherTabs,
} from "@/lib/auth/local-data";

function leaveWorkspace(reason: string) {
  const cleared = clearLocalProjectData();
  window.location.replace(
    cleared ? `/login?reason=${reason}` : "/login?reason=storage",
  );
}

export function SessionControls() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let checking = false;
    let recheckRequested = false;
    const checkSession = async () => {
      if (document.visibilityState === "hidden" || controller.signal.aborted)
        return;
      if (checking) {
        // A focus/pageshow event may arrive while an older cookie is being
        // verified. Coalesce it into one fresh check instead of dropping it.
        recheckRequested = true;
        return;
      }
      checking = true;
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403)
          leaveWorkspace("expired");
      } catch {
        /* A network failure is not a revoked session. */
      } finally {
        checking = false;
        if (recheckRequested && !controller.signal.aborted) {
          recheckRequested = false;
          void checkSession();
        }
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOGOUT_EVENT_KEY && event.newValue)
        leaveWorkspace("logout");
    };
    const interval = window.setInterval(checkSession, 60_000);
    window.addEventListener("focus", checkSession);
    window.addEventListener("pageshow", checkSession);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", checkSession);
    void checkSession();
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", checkSession);
      window.removeEventListener("pageshow", checkSession);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", checkSession);
    };
  }, []);

  const logout = async () => {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("logout");
      notifyOtherTabs();
      leaveWorkspace("logout");
    } catch {
      setError("Não foi possível sair. Verifique a conexão e tente novamente.");
      setPending(false);
    }
  };

  return (
    <div className="border-b bg-card print:hidden">
      <div className="page-container flex flex-wrap items-center justify-between gap-3 py-3">
        <p className="max-w-xl text-xs leading-5 text-muted-foreground">
          Ao sair ou expirar a sessão, o histórico e os escopos salvos neste
          navegador serão apagados. Exporte antes o que precisar guardar.
        </p>
        <button
          type="button"
          onClick={logout}
          disabled={pending}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-medium disabled:opacity-60"
        >
          <Icon name="logout" size={18} />
          {pending ? "Saindo…" : "Sair e limpar dados locais"}
        </button>
        {error && (
          <p role="alert" className="w-full text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
