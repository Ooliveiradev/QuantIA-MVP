"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** SSR stays readable; the landing always enables motion once hydrated. */
export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    void import("@/components/landing/scroll-runtime")
      .then(({ mountScrollStory }) => {
        if (!disposed) cleanup = mountScrollStory(element);
      })
      .catch(() => {
        // Network/chunk failures retain the static document and native scrolling.
        if (!disposed) element.dataset.motion = "off";
      });
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={root} data-motion="on">
      {children}
    </div>
  );
}
