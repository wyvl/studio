import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ANALYTICS_NOTICE, BYLINE, CONTACT_LINKS, CREDIT_ID, CREDITS, type FooterLink } from "../data/footer";
import { CC_BADGES, GAME, GAME_ICONS } from "../data/game";
import type { HeroTheme } from "../hooks/useHeroTheme";
import useOrbitGame from "../hooks/useOrbitGame";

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
const DOCK_GAP = 24;   // px between the last line of text and the fixed dock
const CREDITS_GAP = 14;   // game px between the licence line and the credits under it

type Layout = { s: number; k: number; xMin: number; xMax: number; pad: number; vw: number };

function measure(): Layout {
  const vw = document.documentElement.clientWidth;
  const s = Math.min(GAME.fit.max, Math.max(GAME.fit.min, vw / frame.w));
  const visW = vw / s;
  const xMin = Math.max(0, (frame.w - visW) / 2);
  const k = s < GAME.grow.at ? Math.min(GAME.grow.max, GAME.grow.at / s) : 1;
  // room under the last line of text for the fixed dock (site.css --dock-bottom / --dock-h), so it never covers text
  const dockClear = vw >= DESK_MIN ? (8 * vw) / 1440 + Math.min((84 * vw) / 1440, 87) : 16 + 64;
  const pad = dockClear + DOCK_GAP;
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

// The footer on the portfolio: the "vivian" mark, the copyright, the orbit line around the dock, the CC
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
  // the arc shows down to the footer's bottom (the dock rests inside it), so the game's "in sight" area reaches there too
  const footer = useRef<HTMLElement>(null);
  const [footerH, setFooterH] = useState(0);
  useEffect(() => {
    const el = footer.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFooterH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // ...but only the top half of the orbit is drawn, so the icons show (and run at visible speed) only above its middle
  const yMax = Math.min(E.cy, Math.max(frame.h, Math.round(footerH / s - GAME.lead)));
  const { phase, announce, labelBoxes } = useOrbitGame(els, { xMin, xMax, yMax, k, fontKey: fontPx(12, 10, s) }, reduced);

  // the licence line wraps on narrow screens, so the credits start under its measured bottom (game px)
  const licence = useRef<HTMLSpanElement>(null);
  const [licenceBottom, setLicenceBottom] = useState<number>(GAME.licenceY + 20);
  useEffect(() => {
    const el = licence.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLicenceBottom(el.offsetTop + el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stageHeight = (GAME.lead + frame.h) * s;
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
  const contactFont = fontPx(12, 10, s);
  const contactGap = Math.max(GAME.contactGap, 16 / s);   // game px, ≥ 16 screen px
  const contactH = contactFont * 1.25;
  // The links sit contactGap under the finished labels that overlap the centre column (links, badges, licence,
  // credits), reserved before the labels appear; the rest of the column follows. Desktop: the column is narrow, so only
  // the labels near the apex count and everything moves up close to the line (the outer labels run down the arc beside
  // it). Phones: the column is the whole width and the labels fan down in steps, so everything moves down to clear them.
  // Until the labels are measured: the Figma spot.
  const columnW = Math.min(560, (xMax - xMin) * 0.85);   // game px, the licence / credits width
  const inColumn = labelBoxes.filter((b) => b.right > frame.w / 2 - columnW / 2 && b.left < frame.w / 2 + columnW / 2);
  const labelsBottom = inColumn.length ? Math.max(...inColumn.map((b) => b.bottom)) : 0;
  const designTop = GAME.badges.y - (badge - GAME.badges.size) - contactGap - contactH;   // the badges grow upward on phones
  const shift = labelsBottom > 0 ? labelsBottom + contactGap - designTop : 0;
  const contactTop = designTop + shift;
  const badgeTop = contactTop + contactH + contactGap;   // game px: the links' line box ends contactGap above the badges

  return (
    <footer
      ref={footer}
      aria-label="Footer"
      className="relative overflow-hidden"
      style={{ background, minHeight: stageHeight, paddingTop: (GAME.lead + licenceBottom + CREDITS_GAP) * s, paddingBottom: pad }}
    >
      {/* the game fills the footer, so the arc and aura run down behind the credits and the docked dock */}
      <div className="absolute inset-0 overflow-hidden select-none">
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
          {/* the top half of the orbit only: from the ellipse's left end, over the apex, to its right end */}
          <path
            d={`M ${E.cx - E.rx} ${E.cy} A ${E.rx} ${E.ry} 0 0 1 ${E.cx + E.rx} ${E.cy}`}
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
        <span className="flex text-white" style={{ ...textBlock(badgeTop, badge), gap: GAME.badges.gap }}>
          {CC_BADGES.map((b) => (
            <img key={b.id} src={b.src} alt="" draggable={false} width={badge} height={badge} />
          ))}
        </span>
        <span
          ref={licence}
          className="text-pretty text-white"
          style={{ ...textBlock(GAME.licenceY + shift, fontPx(10, 9, s)), width: columnW, opacity: 0.85 }}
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
      </div>
      {/* contact links inside the arc, above the CC badges; outside the aria-hidden stage so they stay reachable, and
          clicking them doesn't jump (the game listens on the stage) */}
      <nav
        aria-label="Contact"
        className="absolute left-1/2 flex -translate-x-1/2 gap-5 whitespace-nowrap text-white"
        style={{ top: (GAME.lead + contactTop) * s, fontSize: contactFont * s, lineHeight: 1.25 }}
      >
        {CONTACT_LINKS.map((link) => (
          <FooterAnchor key={link.label} link={link} />
        ))}
      </nav>
      {/* credits inside the arc, under the licence line, with the dock's room below (footer paddingBottom) */}
      <FooterText s={s} width={columnW * s} />
    </footer>
  );
}

const linkClass =
  "underline decoration-white/40 underline-offset-2 transition-colors hover:decoration-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function FooterAnchor({ link }: { link: FooterLink }) {
  const external = link.href.startsWith("https:");
  return (
    <a href={link.href} className={linkClass} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
      {link.label}
    </a>
  );
}

// Inside the arc, under the licence line: credits (/#credit) and the analytics notice, in the licence line's small type. White on the day
// gradient's end grey (≈ 6.35:1) or the night page.
function FooterText({ s, width }: { s: number; width: number }) {
  const fontSize = fontPx(10, 9, s) * s;   // the licence line's on-screen size
  return (
    <div className="relative mx-auto text-center text-pretty text-white opacity-85" style={{ width, fontSize, lineHeight: 1.4 }}>
      <section id={CREDIT_ID} aria-labelledby={`${CREDIT_ID}-title`} className="scroll-mt-10">
        <h2 id={`${CREDIT_ID}-title`} className="mb-1.5 font-semibold tracking-[0.12em] uppercase" style={{ fontSize }}>
          Credits
        </h2>
        <ul className="m-0 list-none space-y-0.5 p-0">
          {CREDITS.map((credit) => (
            <li key={credit.title}>
              <b className="font-semibold">{credit.title}:</b>{" "}
              {credit.parts.map((part, i) =>
                typeof part === "string" ? part : <FooterAnchor key={i} link={part} />,
              )}
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-3 mb-0">{BYLINE}</p>
      <p className="mt-1 mb-0">{ANALYTICS_NOTICE}</p>
    </div>
  );
}
