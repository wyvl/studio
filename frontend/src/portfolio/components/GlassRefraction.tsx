import { Fragment, useMemo } from "react";
import { DOCK_GLASS } from "../data/dock";

// Figma's Glass bends what is behind it near the rim (refraction, depth) and splits the colours there
// (dispersion). On the web that needs an SVG filter in backdrop-filter, which only Chromium supports; WebKit
// (every iPhone browser, desktop Safari) and Gecko ignore it, so Dock.tsx draws an approximation for them.

const REFRACT_ID = "dock-refract";   // site.css: .dock-glass[data-refract]

// Displacement map, drawn per pixel: red/green carry the x/y shift (128 = none). Within `edge` of the capsule's
// outline, content is pulled inward along the outline's normal, strongest at the rim and easing to nothing, so
// the middle of the glass is untouched, like the edge of a thick lens. Scales with the dock height.
function refractionMap(w: number, h: number): string {
  const k = h / DOCK_GLASS.height;
  const r = Math.min(h / 2, DOCK_GLASS.radius * k);
  const e = DOCK_GLASS.edge * k;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(w, h);
  const ix = w / 2 - r;   // half-size of the capsule's straight inner box
  const iy = h / 2 - r;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - ix;
      const qy = Math.abs(py) - iy;
      // signed distance to the outline (negative inside) and the outward normal
      let dist: number, nx: number, ny: number;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy);
        dist = len - r;
        nx = (qx / len) * Math.sign(px);
        ny = (qy / len) * Math.sign(py);
      } else if (qx > qy) {
        dist = qx - r;
        nx = Math.sign(px);
        ny = 0;
      } else {
        dist = qy - r;
        nx = 0;
        ny = Math.sign(py);
      }
      const depth = Math.min(1, Math.max(0, 1 + dist / e));   // 1 at the rim, 0 once `edge` inside
      const f = depth * depth;
      const i = (y * w + x) * 4;
      img.data[i] = Math.round(128 - 127 * nx * f);
      img.data[i + 1] = Math.round(128 - 127 * ny * f);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

// feColorMatrix rows for R, G, B, A: only channel c passes; alpha forced to 1 (the backdrop is opaque).
const keep = (c: 0 | 1 | 2) =>
  [0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((col) => (row === c && col === c ? 1 : 0)).join(" ")).join(" ") + " 0 0 0 0 1";
const CHANNELS = [
  { name: "r", bend: 1 + DOCK_GLASS.dispersion, matrix: keep(0) },
  { name: "g", bend: 1, matrix: keep(1) },
  { name: "b", bend: 1 - DOCK_GLASS.dispersion, matrix: keep(2) },
] as const;

// The lens, as an SVG filter for backdrop-filter: url(#dock-refract). Each colour channel bends by a slightly
// different amount (red most, blue least), which fringes edges crossing the rim the way Figma's dispersion does.
export default function RefractionFilter({ w, h }: { w: number; h: number }) {
  const map = useMemo(() => refractionMap(w, h), [w, h]);
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id={REFRACT_ID} x="0" y="0" width={w} height={h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={map} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="map" />
        {CHANNELS.map(({ name, bend, matrix }) => (
          <Fragment key={name}>
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={(DOCK_GLASS.refraction * bend * h) / DOCK_GLASS.height}
              xChannelSelector="R"
              yChannelSelector="G"
              result={`bent-${name}`}
            />
            <feColorMatrix in={`bent-${name}`} type="matrix" values={matrix} result={name} />
          </Fragment>
        ))}
        <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
        <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" />
      </filter>
    </svg>
  );
}
