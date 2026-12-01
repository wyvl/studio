// The light spirit's eye geometry (hero/LightSpirit.tsx): where the gaze is measured from, and how far the eyes may
// travel before they leave the orb. Pure, so the reaction keyframes can be checked against it
// (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §2c.2).
import { EXPRESSIONS, EYES, GAZE_BOTTOM_INSET, GAZE_EYE_ROOM, GAZE_OVERFLOW, ORB } from "../data/hero";

type Scale = { sx: number; sy: number };

// Where the gaze is measured from: midway between the eyes, in SPIRIT_BOX px.
export const EYES_CENTER = {
  x: (EYES[0].x + EYES[1].x + EYES[1].w) / 2,
  y: EYES[0].y + EYES[0].h / 2,
};

// The four corners of each eye at the given scales (index 0 = left, 1 = right), in SPIRIT_BOX px.
function eyeCorners(scales: readonly [Scale, Scale]): (readonly [number, number])[] {
  return EYES.flatMap((eye, i) => {
    const halfH = (eye.h * scales[i].sy) / 2;
    const halfW = (eye.w * scales[i].sx) / 2;
    const cx = eye.x + eye.w / 2;
    const cy = eye.y + eye.h / 2;
    return [
      [cx - halfW, cy - halfH], [cx + halfW, cy - halfH], [cx - halfW, cy + halfH], [cx + halfW, cy + halfH],
    ] as const;
  });
}

// Corners of both eyes at their largest while the gaze can move (GAZE_EYE_ROOM, asleep's wide dashes), in
// SPIRIT_BOX px: these must stay inside the orb. Held eyes don't move (the gaze is centred), so they don't count.
// Reactions check their own, larger eyes with eyesFit.
const largest = (id: "l" | "r"): Scale => ({
  sx: Math.max(GAZE_EYE_ROOM.sx, EXPRESSIONS.asleep[id].sx),
  sy: Math.max(GAZE_EYE_ROOM.sy, EXPRESSIONS.asleep[id].sy),
});
const EYE_CORNERS = eyeCorners([largest("l"), largest("r")]);

// Is (x, y) inside the orb, grown by GAZE_OVERFLOW (the lower half pulled in by GAZE_BOTTOM_INSET)?
function insideOrb(x: number, y: number): boolean {
  const rx = ORB.rx * (1 + GAZE_OVERFLOW);
  const ryTop = ORB.ry * (1 + GAZE_OVERFLOW);
  const ryBottom = ORB.ry * (1 + GAZE_OVERFLOW - GAZE_BOTTOM_INSET);
  const dy = y - ORB.cy;
  return ((x - ORB.cx) / rx) ** 2 + (dy / (dy > 0 ? ryBottom : ryTop)) ** 2 <= 1;
}

// How far the eyes can travel in direction (ux, uy) before a corner leaves the orb.
export function maxTravel(ux: number, uy: number): number {
  const inside = (t: number) => EYE_CORNERS.every(([x, y]) => insideOrb(x + ux * t, y + uy * t));
  let lo = 0;
  let hi = Math.max(ORB.rx, ORB.ry) * 2 * (1 + GAZE_OVERFLOW);
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

// A gaze in units of maximum travel ((0, 0) centred, |g| ≤ 1) as an offset in SPIRIT_BOX px.
export function gazeOffset(gx: number, gy: number): { x: number; y: number } {
  const len = Math.hypot(gx, gy);
  if (!len) return { x: 0, y: 0 };
  const ux = gx / len;
  const uy = gy / len;
  const travel = maxTravel(ux, uy) * Math.min(1, len);
  return { x: ux * travel, y: uy * travel };
}

// Do eyes at these scales, moved by `gaze` SPIRIT_BOX px, stay inside the orb?
export function eyesFit(l: Scale, r: Scale, gaze: { x: number; y: number }): boolean {
  return eyeCorners([l, r]).every(([x, y]) => insideOrb(x + gaze.x, y + gaze.y));
}
