"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getFirebaseApp } from "@/lib/firebase/client";

const CONSENT_KEY = "quantia:analytics-consent";
type Consent = "accepted" | "declined";

function readConsent(): Consent | null {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    return saved === "accepted" || saved === "declined" ? saved : null;
  } catch {
    return null;
  }
}

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("quantia:consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("quantia:consent-change", callback);
  };
}

export function AnalyticsConsent() {
  const savedChoice = useSyncExternalStore(
    subscribeConsent,
    readConsent,
    () => undefined,
  );
  const [temporaryChoice, setTemporaryChoice] = useState<Consent | null>(null);
  const choice = temporaryChoice ?? savedChoice;
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (choice !== "accepted") return;
    let cancelled = false;
    void (async () => {
      const app = getFirebaseApp();
      if (!app) return;
      const { getAnalytics, isSupported, setConsent } =
        await import("firebase/analytics");
      if (cancelled || !(await isSupported())) return;
      setConsent({ analytics_storage: "granted" });
      getAnalytics(app);
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [choice]);

  const choose = (next: Consent) => {
    try {
      localStorage.setItem(CONSENT_KEY, next);
      window.dispatchEvent(new Event("quantia:consent-change"));
    } catch {
      setTemporaryChoice(next);
    }
    if (next === "declined" && choice === "accepted") {
      void import("firebase/analytics")
        .then(({ getAnalytics, setAnalyticsCollectionEnabled, setConsent }) => {
          const app = getFirebaseApp();
          if (!app) return;
          setConsent({ analytics_storage: "denied" });
          setAnalyticsCollectionEnabled(getAnalytics(app), false);
        })
        .catch(() => undefined);
    }
    setEditing(false);
  };

  if (choice === undefined) return null;
  if (choice !== null && !editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="fixed bottom-3 left-3 z-50 rounded-full border bg-background/95 px-3 py-2 text-xs text-muted-foreground shadow-sm backdrop-blur hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Privacidade
      </button>
    );
  }

  return (
    <section
      aria-label="Preferências de privacidade"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl border bg-background/95 p-4 text-foreground shadow-xl backdrop-blur sm:p-5"
    >
      <p className="font-semibold">Dados de navegação</p>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Podemos usar o Google Analytics para entender o uso do QuantIA. Não
        enviamos plantas, resultados, nomes ou e-mails como eventos. Você pode
        mudar esta escolha depois em Privacidade.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => choose("accepted")}
          className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Aceitar análise
        </button>
        <button
          type="button"
          onClick={() => choose("declined")}
          className="min-h-11 rounded-md border px-4 text-sm font-medium"
        >
          Recusar
        </button>
      </div>
    </section>
  );
}
