import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { CC_BADGES, GAME, GAME_ICONS } from "../../data/game";
import type { HeroTheme } from "../../hooks/useHeroTheme";
import useOrbitGame from "../../hooks/useOrbitGame";

type OrbitGameProps = { theme: HeroTheme };

const REDUCED = "(prefers-reduced-motion: reduce)";
const COARSE = "(pointer: coarse)";
const media = (q: string) => ({
  subscribe: (cb: () => void) => {
    const m = window.matchMedia(q);
    m.addEventListener("change", cb);
    return () => m.removeEventListener("change", cb);
  },
  get: () => window.matchMedia(q).matches,
});
const reducedQ = media(REDUCED);
const coarseQ = media(COARSE);

const { frame, ellipse: E } = GAME;
const DESK_MIN = 1024;
const LICENCE_BOTTOM = GAME.licenceY + 20;   // game px: the lowest text, which must stay clear of the fixed dock

type Layout = { s: number; k: number; xMin: number; xMax: number; pad: number; vw: number };

function measure(): Layout {
  const vw = document.documentElement.clientWidth;
  const s = Math.min(GAME.fit.max, Math.max(GAME.fit.min, vw / frame.w));
  const visW = vw / s;
  const xMin = Math.max(0, (frame.w - visW) / 2);
  const k = s < GAME.grow.at ? Math.min(GAME.grow.max, GAME.grow.at / s) : 1;
  // room under the licence line for the fixed dock (site.css --dock-bottom / --dock-h)
  const dockClear = vw >= DESK_MIN ? (8 * vw) / 1440 + Math.min((84 * vw) / 1440, 87) + 16 : 16 + 64 + 16;
  const pad = Math.max(0, dockClear - (frame.h - LICENCE_BOTTOM) * s);   // below the frame
  return { s, k, xMin, xMax: frame.w - xMin, pad, vw };
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;

// Day: white → grey on a smoothstep curve (several stops, so there is no visible band), then on to the bottom grey.
function dayBackground(s: number): string {
  const { top, mid, end, steps } = GAME.dayGradient;
  const midAt = GAME.lead + GAME.dayGradient.midAt;
  const [a, b, c] = [hex(top), hex(mid), hex(end)];
  const stops: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    stops.push(`${mix(a, b, t * t * (3 - 2 * t))} ${(midAt * t * s).toFixed(1)}px`);
  }
  stops.push(`${mix(b, c, 1)} ${((GAME.lead + frame.h) * s).toFixed(1)}px`);
  return `linear-gradient(to bottom, ${stops.join(", ")})`;
}

// Text stays readable on phones: at least `screenPx` on screen, whatever the stage scale.
const fontPx = (gamePx: number, screenPx: number, s: number) => Math.max(gamePx, screenPx / s);

// The footer on the redesigned portfolio: the "vivian" mark, the copyright, the orbit line around the dock, the CC
// badges and licence line, and the orbit game (Figma "game 1"–"game4"). Lazy-loaded; doesn't import motion.
export default function OrbitGame({ theme }: OrbitGameProps) {
  const reduced = useSyncExternalStore(reducedQ.subscribe, reducedQ.get);
  const coarse = useSyncExternalStore(coarseQ.subscribe, coarseQ.get);
  const [layout, setLayout] = useState<Layout>(measure);
  const day = theme === "day";

  useEffect(() => {
    const onResize = () => setLayout(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const icons = useRef<(HTMLImageElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const [els] = useState(() => ({ stage, dots, icons, labels }));
  const { s, k, xMin, xMax, pad } = layout;
  const { phase, announce } = useOrbitGame(els, { xMin, xMax, k }, reduced);

  const height = (GAME.lead + frame.h) * s + pad;
  const background = day ? dayBackground(s) : undefined;
  const textBlock = (y: number, size: number, extra?: CSSProperties): CSSProperties => ({
    position: "absolute",
    left: frame.w / 2,
    top: y,
    transform: "translateX(-50%)",
    fontSize: size,
    lineHeight: 1.25,
    textAlign: "center",
    ...extra,
  });
  const dotSize = GAME.dot.r * 2 * k;
  const iconSize = GAME.icon.size * k;
  const badge = Math.max(GAME.badges.size, 18 / s);

  return (
    <footer aria-label="Footer" className="relative overflow-hidden select-none" style={{ height, background }}>
      <p className="sr-only">
        A small game: press Space or tap to make the dots jump and catch the seven icons orbiting the line: customer, explore,
        define, design, validate, engineer and measure.
      </p>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
      <div
        ref={stage}
        data-no-click-glow
        aria-hidden
        className="absolute left-1/2 origin-top cursor-pointer"
        style={{
          top: GAME.lead * s,
          width: frame.w,
          height: frame.h,
          transform: `translateX(-50%) scale(${s})`,
          touchAction: "manipulation",
        }}
      >
        {/* the aura, behind everything */}
        <img
          src={GAME.aura.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{
            left: E.cx - GAME.aura.w / 2,
            top: GAME.aura.top,
            width: GAME.aura.w,
            height: GAME.aura.h,
            opacity: GAME.aura.opacity[theme],
          }}
        />
        <svg className="absolute inset-0 overflow-visible" width={frame.w} height={frame.h} viewBox={`0 0 ${frame.w} ${frame.h}`}>
          <ellipse
            cx={E.cx}
            cy={E.cy}
            rx={E.rx}
            ry={E.ry}
            fill="none"
            stroke={day ? GAME.line.day : GAME.line.night}
            strokeWidth={GAME.line.width / Math.min(1, s)}
          />
        </svg>

        {/* the "vivian" wordmark (from the 180 × 180 favicon), white */}
        <span
          className="absolute"
          style={{
            left: frame.w / 2 - GAME.logo.w / 2,
            top: GAME.logo.y,
            width: GAME.logo.w,
            height: GAME.logo.h,
            backgroundColor: "#FFFFFF",   // white in both themes (owner, 2026-12-01)
            mask: `url(${GAME.logo.src}) center / contain no-repeat`,
            WebkitMask: `url(${GAME.logo.src}) center / contain no-repeat`,
          }}
        />
        <span className="whitespace-nowrap text-white" style={textBlock(GAME.copyrightY, fontPx(12, 10, s))}>
          {GAME.copyright}
        </span>

        <span
          className="whitespace-nowrap text-white transition-opacity duration-300 motion-reduce:transition-none"
          style={{ ...textBlock(GAME.hintY, fontPx(12, 11, s)), opacity: phase === "idle" ? 0.85 : 0 }}
        >
          {coarse ? GAME.hint.coarse : GAME.hint.fine}
        </span>

        {/* CC badges + licence line, inside the arc */}
        <span className="flex text-white" style={{ ...textBlock(GAME.badges.y - (badge - GAME.badges.size), badge), gap: GAME.badges.gap }}>
          {CC_BADGES.map((b) => (
            <img key={b.id} src={b.src} alt="" draggable={false} width={badge} height={badge} />
          ))}
        </span>
        <span
          className="text-white"
          style={{ ...textBlock(GAME.licenceY, fontPx(10, 9, s)), width: Math.min(560, (xMax - xMin) * 0.85), opacity: 0.85 }}
        >
          {GAME.licence}
        </span>

        {/* game pieces, placed every frame by useOrbitGame */}
        {GAME_ICONS.map((ic, i) => (
          <img
            key={ic.id}
            ref={(el) => {
              icons.current[i] = el;
            }}
            src={ic.src}
            alt=""
            draggable={false}
            className="absolute top-0 left-0 opacity-0 will-change-transform"
            style={{ width: iconSize, height: iconSize }}
          />
        ))}
        {GAME_ICONS.map((ic, i) => (
          <span
            key={ic.id}
            ref={(el) => {
              dots.current[i] = el;
            }}
            className="absolute top-0 left-0 rounded-full bg-white opacity-0 will-change-transform"
            style={{ width: dotSize, height: dotSize }}
          />
        ))}
        {GAME_ICONS.map((ic, i) => (
          <span
            key={ic.id}
            ref={(el) => {
              labels.current[i] = el;
            }}
            className="absolute top-0 left-0 whitespace-nowrap text-white opacity-0"
            style={{ fontSize: fontPx(12, 10, s) }}
          >
            {ic.label}
          </span>
        ))}
      </div>
    </footer>
  );
}
