import { useEffect, useRef } from "react";
import { playSound } from "../utils/sound";
import Screenshot from "./Screenshot";
import { satellitePlacement } from "../utils/satelliteGeometry";
import { cx } from "../../shared/site/utils/cx";
import useSatelliteMotion from "../hooks/useSatelliteMotion";
import type { Satellite } from "../data/projects";

// Decorative, tilted images in the margins beside a case study, /new desktop only
// (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md). Each reveals on its own, once its
// centre reaches the viewport's middle, sliding in from its side, and scrolls at its own depth
// (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §5).
export default function Satellites({ items }: { items: readonly Satellite[] }) {
  return (
    <div aria-hidden className="contents">
      {items.map((sat) => (
        <SatelliteItem key={sat.src} sat={sat} />
      ))}
    </div>
  );
}

// Three transforms, one element each so none overwrites another: parallax (outer, `translate`), slide (middle, CSS),
// tilt (Screenshot). The slide starts outward, away from the content column, so it never crosses SATELLITE_SAFE.
function SatelliteItem({ sat }: { sat: Satellite }) {
  const ref = useRef<HTMLDivElement>(null);
  const { left, top, height } = satellitePlacement(sat);
  const shown = useSatelliteMotion(ref, sat.depth ?? 1);
  // the slide-in whoosh, quieter, panned to the side it slides in from
  useEffect(() => {
    if (shown && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      playSound("imageSlide", { pan: sat.side === "left" ? -0.6 : 0.6 });
    }
  }, [shown, sat.side]);
  return (
    <div ref={ref} className="absolute z-1" style={{ left, top, width: sat.w, height }}>
      <div className={cx("sat-reveal", shown && "in")} data-side={sat.side}>
        <Screenshot
          frame={sat.frame}
          src={sat.src}
          alt=""
          width={sat.width}
          height={sat.height}
          crop={sat.crop}
          url={"url" in sat ? sat.url : undefined}
          fill={"fill" in sat ? sat.fill : undefined}
          tilt={sat.rotate}
          loading="lazy"
          decoding="async"
          className="w-full"
        />
      </div>
    </div>
  );
}
