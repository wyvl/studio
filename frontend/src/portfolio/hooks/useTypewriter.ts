import { useEffect, useState, type RefObject } from "react";
import { COMPANION, TYPING } from "../data/scroll";

// Types `length` characters once `target`'s top rises past TYPING.triggerLine of the viewport (the middle; on phones
// TYPING.phoneTriggerLine, 30% up from the bottom): a deliberate time-based exception to
// the scroll-scrubbed choreography (scrubbed typing stutters with uneven scroll speed). Resets only once `section`
// is entirely below the viewport, so scrolling down past it and back keeps the text. `finish` (the visitor scrolled
// into the intro → portfolio runway) completes typing at once, so the scrubbed scene never shows a half-typed line.
export default function useTypewriter(
  length: number,
  target: RefObject<HTMLElement | null>,
  section: RefObject<HTMLElement | null>,
  ready = true,
  finish = false,
) {
  const [typed, setTyped] = useState(0);
  const [inView, setInView] = useState(false);
  const [caretGone, setCaretGone] = useState(false);
  // phones don't wait for the companion (`ready`): typing starts at the trigger line on its own
  const [phone, setPhone] = useState(false);
  // finishing is a render-time adjustment (React's "storing information from previous renders" pattern)
  if (finish && typed < length) setTyped(length);
  const started = (inView && (ready || phone)) || finish;
  const done = typed >= length;

  // start when the headline comes into view; reset when the whole section has dropped below the viewport
  useEffect(() => {
    const el = target.current;
    const sec = section.current;
    if (!el || !sec) return;
    const isPhone = document.documentElement.clientWidth <= COMPANION.phoneMax;
    setPhone(isPhone);
    const line = isPhone ? TYPING.phoneTriggerLine : TYPING.triggerLine;
    const trigger = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      // the root shrinks to the viewport's top triggerLine share, so the headline intersects once it crosses that line
      { rootMargin: `0px 0px -${(1 - line) * 100}% 0px`, threshold: 0 },
    );
    const reset = new IntersectionObserver(([entry]) => {
      const bottom = entry.rootBounds?.bottom ?? window.innerHeight;
      if (!entry.isIntersecting && entry.boundingClientRect.top >= bottom) {
        setInView(false);
        setTyped(0);
        setCaretGone(false);
      }
    });
    trigger.observe(el);
    reset.observe(sec);
    return () => {
      trigger.disconnect();
      reset.disconnect();
    };
  }, [target, section]);

  // one character per tick; the first after the start delay
  useEffect(() => {
    if (!started || done) return;
    const timer = window.setTimeout(() => setTyped((n) => n + 1), typed === 0 ? TYPING.startDelayMs : TYPING.charMs);
    return () => window.clearTimeout(timer);
  }, [started, done, typed]);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setCaretGone(true), TYPING.caretFadeMs);
    return () => window.clearTimeout(timer);
  }, [done]);

  return { typed, done, caretVisible: started && !caretGone, descriptionVisible: done };
}
