"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** SSR stays static; enhancement follows the live system motion preference. */
export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let disposed = false;
    let generation = 0;
    let cleanup: (() => void) | undefined;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      const current = ++generation;
      cleanup?.();
      cleanup = undefined;
      element.dataset.motion = preference.matches ? "off" : "on";
      if (preference.matches) return;
      void import("@/components/landing/scroll-runtime")
        .then(({ mountScrollStory }) => {
          if (!disposed && current === generation)
            cleanup = mountScrollStory(element);
        })
        .catch(() => {
          // Network/chunk failures retain the static document and native scrolling.
          if (!disposed && current === generation)
            element.dataset.motion = "off";
        });
    };
    preference.addEventListener("change", syncMotion);
    syncMotion();
    return () => {
      disposed = true;
      preference.removeEventListener("change", syncMotion);
      cleanup?.();
    };
  }, []);

  return (
    <div ref={root} data-motion="off">
      {children}
    </div>
  );
}
