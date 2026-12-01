import { useEffect, type RefObject } from "react";
import { playSound } from "../utils/sound";

// a case study's screenshots (.sec .rv-shot) revealing: go-in.mp3 once, timed to the earliest one's --d delay
function playCaseImage(shots: HTMLElement[]) {
  if (!shots.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const delayMs = Math.min(...shots.map((el) => parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0));
  playSound("caseImage", { delaySec: delayMs / 1000 });
}

// Reveal each section as it scrolls into view (ports the old portfolio's reveal script).
// Targets data-reveal attributes: "hero" / "sec" (whole blocks), "self" (own observer), "item" (inside a section).
export default function useReveal(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    // Phones/tablets: each project element waits until it is actually on screen (see below)
    const secs = root.querySelectorAll<HTMLElement>(mobile ? '[data-reveal="hero"]' : '[data-reveal="hero"], [data-reveal="sec"]');
    const selfs = root.querySelectorAll<HTMLElement>('[data-reveal="self"]');

    if (!("IntersectionObserver" in window)) {
      root.querySelectorAll<HTMLElement>('[data-reveal="hero"], [data-reveal="sec"], [data-reveal="self"]').forEach((el) => el.classList.add("in"));
      return;
    }

    const observers: IntersectionObserver[] = [];
    const observe = (els: NodeListOf<HTMLElement>, rootMargin: string, onShow: (entries: IntersectionObserverEntry[], io: IntersectionObserver) => void) => {
      const io = new IntersectionObserver((entries) => onShow(entries, io), { rootMargin, threshold: 0 });
      els.forEach((el) => io.observe(el));
      observers.push(io);
    };
    const showEach = (entries: IntersectionObserverEntry[], io: IntersectionObserver) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          if (e.target.classList.contains("sec")) playCaseImage([...e.target.querySelectorAll<HTMLElement>(".rv-shot")]);
          io.unobserve(e.target);
        }
      });
    };

    observe(secs, "0px 0px -15% 0px", showEach);
    // The belief statements reveal themselves one at a time, only once each has scrolled well into view
    observe(selfs, "0px 0px -30% 0px", showEach);

    // Mobile: reveal each tag row, text block, screenshot and label on its own, once it is a third of the
    // way up the screen, with a short pause first. Items that arrive together are staggered top to bottom.
    if (mobile) {
      const items = root.querySelectorAll<HTMLElement>('[data-reveal="sec"] [data-reveal="item"]');
      observe(items, "0px 0px -33% 0px", (entries, io) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          .forEach((e, i) => {
            (e.target as HTMLElement).style.setProperty("--d", `${400 + i * 180}ms`);
            e.target.classList.add("in");
            if (e.target.classList.contains("rv-shot")) playCaseImage([e.target as HTMLElement]);
            io.unobserve(e.target);
          });
      });
    }

    return () => observers.forEach((io) => io.disconnect());
  }, [rootRef]);
}
