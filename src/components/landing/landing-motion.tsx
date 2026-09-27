"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Progressive enhancement: server-rendered content is always visible.
 * Only animate a section once it enters the viewport; no scroll listeners,
 * hidden initial states, autoplay, or dependency on animation to read the page.
 */
export function LandingMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window)) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (preference.matches || !("animate" in entry.target)) continue;

          const animation = entry.target.animate(
            [
              { opacity: 0.35, transform: "translateY(20px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 650, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
          animations.add(animation);
          animation.finished.then(
            () => animations.delete(animation),
            () => animations.delete(animation),
          );
        }
      },
      { threshold: 0.08 },
    );

    element
      .querySelectorAll("[data-reveal]")
      .forEach((section) => observer.observe(section));

    const cancelMotion = () => {
      if (preference.matches)
        animations.forEach((animation) => animation.cancel());
    };
    preference.addEventListener("change", cancelMotion);

    return () => {
      observer.disconnect();
      preference.removeEventListener("change", cancelMotion);
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
