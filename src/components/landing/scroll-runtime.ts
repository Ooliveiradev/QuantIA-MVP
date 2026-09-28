import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/** One scoped timeline and ticker; reverted on route exit or viewport change. */
export function mountScrollStory(root: HTMLElement): () => void {
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  try {
    media.add(
      "(min-width: 1000px) and (min-height: 700px) and (pointer: fine)",
      () => {
        const story = root.querySelector<HTMLElement>("[data-story]");
        const chapters = root.querySelector<HTMLElement>(
          "[data-story-chapters]",
        );
        if (!story || !chapters) return;
        const select = gsap.utils.selector(story);
        let lenis: Lenis | undefined;
        let detachScroll: (() => void) | undefined;
        const tick = (seconds: number) => lenis?.raf(seconds * 1000);
        const syncVisibility = () => {
          gsap.ticker.remove(tick);
          if (!document.hidden) gsap.ticker.add(tick);
        };
        const dispose = () => {
          detachScroll?.();
          gsap.ticker.remove(tick);
          document.removeEventListener("visibilitychange", syncVisibility);
          // Reset scroll state before destroy: a pending native-scroll timeout in
          // Lenis 1.3 can otherwise restore its HTML class after route teardown.
          lenis?.stop();
          lenis?.destroy();
          story.removeAttribute("data-story-enhanced");
        };
        try {
          // Preserve native touch, keyboard, find-in-page and hash-link behavior.
          lenis = new Lenis({
            autoRaf: false,
            smoothWheel: true,
            syncTouch: false,
            // This landing intentionally keeps motion on, independent of OS settings.
            respectReducedMotion: false,
            lerp: 0.12,
            anchors: false,
          });
          detachScroll = lenis.on("scroll", ScrollTrigger.update);
          syncVisibility();
          document.addEventListener("visibilitychange", syncVisibility);
          story.setAttribute("data-story-enhanced", "");
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: chapters,
              start: "top center",
              end: "bottom center",
              scrub: 0.35,
              invalidateOnRefresh: true,
            },
          });
          timeline
            .fromTo(
              select("[data-story-progress]"),
              { scaleX: 0 },
              { scaleX: 1, duration: 1 },
              0,
            )
            .fromTo(
              select("[data-story-scan]"),
              { opacity: 0, y: 0 },
              { opacity: 0.8, y: 160, duration: 0.2 },
              0,
            )
            .to(
              select("[data-story-plan]"),
              { autoAlpha: 0, scale: 0.92, y: -16, duration: 0.14 },
              0.23,
            )
            .fromTo(
              select("[data-story-review]"),
              { autoAlpha: 0, y: 24 },
              { autoAlpha: 1, y: 0, duration: 0.14 },
              0.27,
            )
            .to(
              select("[data-story-review]"),
              { autoAlpha: 0, y: -24, duration: 0.14 },
              0.56,
            )
            .fromTo(
              select("[data-story-result]"),
              { autoAlpha: 0, y: 24 },
              { autoAlpha: 1, y: 0, duration: 0.14 },
              0.6,
            )
            .fromTo(
              select("[data-story-bar]"),
              { scaleX: 0 },
              { scaleX: 1, duration: 0.2 },
              0.68,
            );
          ScrollTrigger.refresh();
        } catch (error) {
          dispose();
          throw error;
        }
        return dispose;
      },
      root,
    );
  } catch (error) {
    media.revert();
    throw error;
  }
  return () => media.revert();
}
