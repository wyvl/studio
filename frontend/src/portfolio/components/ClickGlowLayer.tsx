import type { CSSProperties, Ref } from "react";
import type { HeroTheme } from "../hooks/useHeroTheme";
import { CLICK_GLOW } from "../data/cursor";

// The click glows' layer (useClickFeedback): above the page, below the dock (z-50), companion and YOU cursor (z-60).
// White in night, light blue in day (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §2).
export default function ClickGlowLayer({ ref, theme }: { ref: Ref<HTMLDivElement>; theme: HeroTheme }) {
  const vars = { "--glow-size": `${CLICK_GLOW.size}px`, "--glow-bg": CLICK_GLOW[theme] } as CSSProperties;
  return <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden" style={vars} />;
}
