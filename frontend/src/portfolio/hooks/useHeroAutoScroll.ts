import { useEffect, type RefObject } from "react";
import { animate, type AnimationPlaybackControls } from "motion/react";
import { AUTO_SCROLL } from "../data/scroll";
import { autoScrollTarget, isExternalScroll, keyIntent, runwayShare, wheelIntent } from "../utils/heroAutoScroll";

type Refs = { section: RefObject<HTMLElement | null>; headline: RefObject<HTMLElement | null> };
type Opts = {
  enabled: boolean;
  reduced: boolean;
  ppAt: (scrollY: number) => number;          // the intro → portfolio progress; > 0 once the intro scene is pinned
  spillRange: () => { yOpen: number; y1: number } | null;   // the folder opening → every card landed
};
type Mode = "idle" | "playing" | "guard";
type Leg = { target: number; durationMs: number; runwayEnd: number | null };

const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

// Hero auto-scroll (docs/designs/2026-12-02-portfolio-hero-auto-scroll.md). Two legs, each played by one downward wheel
// or scroll key: from the top of the hero runway to where the introduction headline starts typing (the dock travels, the
// companion arcs to its corner); and, once the folder has opened (the word and the folder rising scroll natively), from
// there until every card has fallen into "I believe". It only drives window.scrollY; the
// choreography follows scroll as it always has. Touch scrolls natively. A pointer press, an upward input, a resize or
// any scroll it didn't write cancels it; elsewhere on the page, scrolling is untouched.
export default function useHeroAutoScroll(refs: Refs, opts: Opts): void {
  const { enabled, reduced, ppAt, spillRange } = opts;
  const { section, headline } = refs;

  useEffect(() => {
    if (!enabled) return;
    let mode: Mode = "idle";
    let anim: AnimationPlaybackControls | null = null;
    let lastWritten = 0;
    let idleTimer = 0;
    let maxTimer = 0;

    const clearGuard = () => {
      clearTimeout(idleTimer);
      clearTimeout(maxTimer);
    };
    const toIdle = () => {
      clearGuard();
      mode = "idle";
    };
    const cancel = () => {
      anim?.stop();
      anim = null;
      toIdle();
    };

    // after landing: swallow the rest of the gesture (trackpad momentum, a wheel still spinning) until it goes quiet,
    // so it neither runs past the stop nor chains straight into the next one
    const startGuard = () => {
      mode = "guard";
      idleTimer = window.setTimeout(toIdle, AUTO_SCROLL.momentumIdleMs);
      maxTimer = window.setTimeout(toIdle, AUTO_SCROLL.momentumMaxMs);
    };
    const extendGuard = () => {
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(toIdle, AUTO_SCROLL.momentumIdleMs);
    };

    // The leg that starts here, or null (the input then scrolls natively).
    const legFrom = (y: number): Leg | null => {
      const vh = window.innerHeight;
      const maxScroll = document.documentElement.scrollHeight - vh;
      if (y <= AUTO_SCROLL.armPx) {
        const sec = section.current;
        const hl = headline.current;
        // the headline's document top is constant only while the intro scene is unpinned (pp = 0)
        if (!sec || !hl || ppAt(y) > 0) return null;
        const runwayEnd = sec.getBoundingClientRect().top + y + sec.offsetHeight - vh;
        const target = autoScrollTarget(hl.getBoundingClientRect().top + y, vh, maxScroll);
        return { target, durationMs: AUTO_SCROLL.durationMs, runwayEnd };
      }
      const spill = spillRange();
      if (spill && y >= spill.yOpen - AUTO_SCROLL.spillCatchPx && y < spill.y1 - AUTO_SCROLL.spillEndTolPx) {
        return { target: Math.min(maxScroll, spill.y1), durationMs: AUTO_SCROLL.spillDurationMs, runwayEnd: null };
      }
      return null;
    };

    // Returns false when there's nowhere to go (the event then scrolls natively).
    const play = (): boolean => {
      const start = window.scrollY;
      const leg = legFrom(start);
      if (!leg || !(leg.target > start + AUTO_SCROLL.armPx)) return false;
      const { target, runwayEnd } = leg;
      if (reduced) {
        jump(target);
        startGuard();
        return true;
      }
      mode = "playing";
      lastWritten = start;
      const onUpdate = (y: number) => {
        if (mode !== "playing") return;
        if (isExternalScroll(window.scrollY, lastWritten)) {
          cancel();
          return;
        }
        jump(y);
        lastWritten = window.scrollY;
      };
      const onComplete = () => {
        if (mode !== "playing") return;
        anim = null;
        startGuard();
      };
      const duration = leg.durationMs / 1000;
      anim = runwayEnd != null && runwayEnd > start && runwayEnd < target
        ? animate(start, [start, runwayEnd, target], {
          duration, times: [0, runwayShare(start, runwayEnd, target), 1], ease: ["easeIn", "easeOut"], onUpdate, onComplete,
        })
        : animate(start, target, { duration, ease: "easeInOut", onUpdate, onComplete });
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented) return;
      const intent = wheelIntent(e);
      if (intent === "up") {
        if (mode === "playing") cancel();
        else if (mode === "guard") toIdle();
        return;
      }
      if (intent !== "down") return;
      if (mode === "idle") {
        if (play()) e.preventDefault();
      } else {
        e.preventDefault();
        if (mode === "guard") extendGuard();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const intent = keyIntent(e);
      if (intent === "up") {
        if (mode === "playing") cancel();
        else if (mode === "guard") toIdle();
        return;
      }
      if (intent !== "down") return;
      if (mode === "idle") {
        if (!e.repeat && play()) e.preventDefault();
      } else if (mode === "playing" || e.repeat) {
        e.preventDefault();   // a held key's repeats don't carry the page past the stop
      }
    };

    const onPointerDown = () => {
      if (mode === "playing") cancel();
    };
    const onResize = () => {
      if (mode === "playing") cancel();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      anim?.stop();
      clearGuard();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("resize", onResize);
    };
  }, [enabled, reduced, section, headline, ppAt, spillRange]);
}
