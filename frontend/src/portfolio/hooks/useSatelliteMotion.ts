import { useEffect, useState, type RefObject } from "react";
import { SAT_PARALLAX, SAT_REVEAL } from "../data/satellites";

const REDUCED = "(prefers-reduced-motion: reduce)";
const fitScale = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--s")) || 1;

// A case-study satellite's reveal and depth (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §5).
// Plain DOM, no motion library: satellites live in the always-loaded portfolio bundle, motion only in the hero's lazy chunk.
// - shown: true once the element's centre has reached the viewport's middle (it stays revealed).
// - parallax: writes `translate: 0 <y>px` to the element, y = (viewport centre − its laid-out centre) × factor × depth,
//   clamped to ±max canvas px (screen px ÷ the canvas zoom --s). 0 when centred, i.e. where it reveals. The centre is
//   measured without the offset, again whenever the page resizes. Reduced motion: no parallax.
export default function useSatelliteMotion(ref: RefObject<HTMLElement | null>, depth: number): boolean {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: SAT_REVEAL.margin, threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia(REDUCED).matches) return;
    let centre = 0;
    let scale = 1;
    let offset = 0;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const raw = ((window.scrollY + window.innerHeight / 2 - centre) * SAT_PARALLAX.factor * depth) / scale;
      offset = Math.max(-SAT_PARALLAX.max, Math.min(SAT_PARALLAX.max, raw));
      el.style.translate = `0 ${offset.toFixed(2)}px`;
    };
    const measure = () => {
      scale = fitScale();
      const r = el.getBoundingClientRect();
      centre = r.top + window.scrollY + r.height / 2 - offset * scale;
      apply();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.documentElement);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      el.style.translate = "";
    };
  }, [ref, depth]);

  return shown;
}
