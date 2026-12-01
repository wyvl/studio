import { Fragment, useEffect, useState } from "react";
import { DOCK_GLASS } from "../data/dock";
import { whenIdle } from "../utils/idle";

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
  const data = new Uint8ClampedArray(w * h * 4);   // RGBA, as ImageData would hold it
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
      data[i] = Math.round(128 - 127 * nx * f);
      data[i + 1] = Math.round(128 - 127 * ny * f);
      data[i + 3] = 255;
    }
  }
  return bmpDataUrl(data, w, h);
}

// The map as a 24-bit BMP data URL, written by hand: no <canvas>. Creating the first canvas and PNG-encoding it
// cost a few hundred ms of main thread on a cold phone start (PageSpeed: Total Blocking Time); a BMP is a header
// plus the raw pixels, bottom-up, BGR, rows padded to 4 bytes.
function bmpDataUrl(rgba: Uint8ClampedArray, w: number, h: number): string {
  const row = (w * 3 + 3) & ~3;
  const size = 54 + row * h;
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  bytes[0] = 0x42;   // "BM"
  bytes[1] = 0x4d;
  view.setUint32(2, size, true);
  view.setUint32(10, 54, true);        // pixel data offset
  view.setUint32(14, 40, true);        // BITMAPINFOHEADER
  view.setInt32(18, w, true);
  view.setInt32(22, h, true);          // positive: bottom-up rows
  view.setUint16(26, 1, true);         // planes
  view.setUint16(28, 24, true);        // bits per pixel
  view.setUint32(34, row * h, true);   // image size
  for (let y = 0; y < h; y++) {
    const out = 54 + (h - 1 - y) * row;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const o = out + x * 3;
      bytes[o] = rgba[i + 2];
      bytes[o + 1] = rgba[i + 1];
      bytes[o + 2] = rgba[i];
    }
  }
  let bin = "";
  for (let i = 0; i < size; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/bmp;base64,${btoa(bin)}`;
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
// The map is drawn per pixel, which is not free on a phone, so it is built when the browser is idle:
// until then the filter passes the backdrop through unchanged (no bend), then the lens switches on.
export default function RefractionFilter({ w, h }: { w: number; h: number }) {
  const [built, setBuilt] = useState<{ w: number; h: number; map: string } | null>(null);
  useEffect(() => whenIdle(() => setBuilt({ w, h, map: refractionMap(w, h) })), [w, h]);
  const map = built && built.w === w && built.h === h ? built.map : null;
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id={REFRACT_ID} x="0" y="0" width={w} height={h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        {map === null ? <feOffset in="SourceGraphic" dx="0" dy="0" /> : <Lens w={w} h={h} map={map} />}
      </filter>
    </svg>
  );
}

function Lens({ w, h, map }: { w: number; h: number; map: string }) {
  return (
    <>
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
    </>
  );
}
