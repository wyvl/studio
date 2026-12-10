import { ORB_DRAWN, ORB_FULL, ORB_SM } from "../data/hero";

// The orb image the browser picks from ORB_SOURCES (srcset + sizes) at this viewport width and pixel ratio: the
// 400w file while it covers the drawn width in device px, else the 1102w one. The companion (orb-companion package)
// takes a single URL, so it draws the same file as before (docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md §5.3).
export function orbSource(vw: number, dpr: number): string {
  const drawn = vw <= ORB_DRAWN.phoneTabletMax ? ORB_DRAWN.small : ORB_DRAWN.large;
  return drawn * dpr <= ORB_SM.w ? ORB_SM.src : ORB_FULL.src;
}
