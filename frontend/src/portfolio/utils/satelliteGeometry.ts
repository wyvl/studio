// Where a case-study satellite sits (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
// Pure: canvas px within the section. The tilted image's outer bounding box (chrome included) touches the safe line
// on its side, so a satellite never crosses content at any desktop width; the window edge clips the rest.
import { IPHONE_FRAME, WEB_FRAME } from "../data/frames";
import { SATELLITE_SAFE } from "../data/satellites";
import type { Satellite } from "../data/projects";

// The visible rect's height for a width-fitted shot.
export function satelliteHeight(sat: Satellite): number {
  if (sat.frame === "phone") return (sat.w * IPHONE_FRAME.screen.h) / IPHONE_FRAME.screen.w;
  if (sat.crop) return (sat.w * sat.crop.h) / sat.crop.w;
  return (sat.w * sat.height) / sat.width;
}

// The outer box (chrome included) relative to the visible rect's centre: [left, top, right, bottom].
function outerBox(sat: Satellite, h: number): [number, number, number, number] {
  const hw = sat.w / 2;
  const hh = h / 2;
  if (sat.frame === "phone") {
    const f = IPHONE_FRAME;
    const ox = (hw * f.w) / f.screen.w;
    const oy = (hh * f.h) / f.screen.h;
    return [-ox, -oy, ox, oy];
  }
  if (sat.frame === "float") return [-hw, -hh, hw, hh];
  const wu = sat.w / WEB_FRAME.screenW;
  return [-hw - WEB_FRAME.inset * wu, -hh - WEB_FRAME.toolbar * wu, hw + WEB_FRAME.inset * wu, hh + WEB_FRAME.inset * wu];
}

export function satellitePlacement(sat: Satellite): { left: number; top: number; height: number } {
  const h = satelliteHeight(sat);
  const [l, t, r, b] = outerBox(sat, h);
  const rad = (sat.rotate * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const xs = [
    [l, t],
    [r, t],
    [r, b],
    [l, b],
  ].map(([x, y]) => x * cos - y * sin);
  const push = sat.push ?? 0;
  const cx = sat.side === "right" ? SATELLITE_SAFE.right + push - Math.min(...xs) : SATELLITE_SAFE.left - push - Math.max(...xs);
  return { left: cx - sat.w / 2, top: sat.cy - h / 2, height: h };
}
