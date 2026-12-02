import { useEffect, useState } from "react";
import type { HeroTheme } from "../hooks/useHeroTheme";
import { LOADER_FADE_MS, LOADER_MIN_MS } from "../data/preload";
import { markHeroSettled } from "../utils/heroSettled";

type PageLoaderProps = { theme: HeroTheme; done?: boolean };

// The orbit path, tilted like the hero's rings: an ellipse around (40, 40), rx 32, ry 12.
const ORBIT = "M8 40a32 12 0 1 0 64 0a32 12 0 1 0 -64 0";
const TILT = "rotate(-18 40 40)";

// Full-screen loader for the portfolio: the Suspense fallback while the hero's code loads, then PortfolioTop's cover while
// its images load (useImagesReady). Both are opaque from their first frame, so the hand-off doesn't flicker.
// site.html paints a static copy of this markup before any JavaScript runs: keep its classes and SVG in sync.
// When `done` (and it has been up for LOADER_MIN_MS), it fades out and unmounts. Plain CSS/SVG only: it renders before the motion library has loaded.
// When the loader first appeared, shared across the Suspense fallback → PortfolioTop hand-off so the minimum
// counts from the first paint; cleared once a loader has lifted, so the next visit starts a fresh clock.
let shownAt: number | null = null;

export default function PageLoader({ theme, done = false }: PageLoaderProps) {
  useState(() => (shownAt ??= performance.now()));
  const [lifted, setLifted] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const wait = Math.max(0, LOADER_MIN_MS - (performance.now() - (shownAt ?? 0)));
    const t = window.setTimeout(() => setLifted(true), wait);
    return () => window.clearTimeout(t);
  }, [done]);
  useEffect(() => {
    if (!lifted) return;
    shownAt = null;
    const t = window.setTimeout(() => {
      setGone(true);
      markHeroSettled();   // the hero is on screen: deferred loads may start (utils/heroSettled.ts)
    }, LOADER_FADE_MS);
    return () => window.clearTimeout(t);
  }, [lifted]);
  if (gone) return null;

  const night = theme === "night";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[100] grid place-items-center bg-linear-to-b transition-opacity ease-out motion-reduce:transition-none ${
        night ? "from-hero-night-from to-hero-night-to" : "from-hero-day-from to-hero-day-to"
      } text-white ${lifted ? "pointer-events-none opacity-0" : "opacity-100"}`}
      style={{ transitionDuration: `${LOADER_FADE_MS}ms` }}
    >
      <svg aria-hidden width="80" height="80" viewBox="0 0 80 80" className="overflow-visible">
        {/* white outlines only: the ring, then the core, then the satellite (it reads as orbiting in front) */}
        <path d={ORBIT} transform={TILT} fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.25" />
        <circle cx="40" cy="40" r="11" fill="none" stroke="currentColor" strokeWidth="1.5" className="loader-core" />
        <g transform={TILT} className="motion-reduce:hidden">
          <circle r="3.25" fill="none" stroke="currentColor" strokeWidth="1.5">
            <animateMotion dur="1.4s" repeatCount="indefinite" path={ORBIT} />
          </circle>
        </g>
      </svg>
      <span className="sr-only">{lifted ? "Loaded" : "Loading"}</span>
    </div>
  );
}
