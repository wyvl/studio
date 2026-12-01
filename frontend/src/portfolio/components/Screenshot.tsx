import type { CSSProperties, ReactElement } from "react";
import { cx } from "../../shared/site/utils/cx";
import Image, { type SiteImageSrc } from "../../shared/site/components/Image";
import { revealAttrs, type Reveal } from "../../shared/site/utils/reveal";
import { BROWSER_ICONS, type BrowserIconName } from "../data/browserIcons";
import { IPHONE_FRAME, WEB_FRAME } from "../data/frames";
import useHeroSettled from "../hooks/useHeroSettled";

// A case-study screenshot in its frame (docs/designs/2026-11-29-portfolio-case-study-frames-day-colours-folder-size.md).
// The outer box IS the screenshot's visible rect — callers place it exactly as they placed the bare <img> before —
// and every piece of chrome (iPhone bezel, browser window) hangs outside it, aria-hidden. The shadow is drawn here,
// never baked into the image.

// float: a transparent product photo (the watches) with no frame and a drop shadow that follows its outline
// (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
export type ScreenshotFrame = "phone" | "web-light" | "web-dark" | "plain" | "float";

export type ScreenshotCrop = { x: number; y: number; w: number; h: number };

export type ScreenshotProps = {
  frame: ScreenshotFrame;
  src: SiteImageSrc;
  alt: string;
  width: number;               // intrinsic px of the file
  height: number;
  crop?: ScreenshotCrop;       // legacy PNGs only: the screenshot inside its baked margin, in file px
  url?: string;                // web: address-bar text; unset → an empty pill (lock only)
  fill?: string;               // phone: screen colour below a capture shorter than the screen (default white)
  shadow?: boolean;            // default true; the folder passes false (it draws its own Figma shadow)
  tilt?: number;               // CSS deg; framed shots tilt with their chrome, float tilts inside its shadow
  className?: string;          // layout only
  style?: CSSProperties;
  reveal?: Reveal;
  loading?: "eager" | "lazy";
  decoding?: "sync" | "async" | "auto";
};

type Tone = "light" | "dark";

// Literal class strings so Tailwind's scanner sees every token.
const TONES = {
  light: {
    window: "bg-linear-to-r from-browser-light-from to-browser-light-to ring-browser-light-stroke",
    icon: "text-browser-light-icon",
    dot: "bg-browser-light-dot",
    pill: "bg-browser-light-pill",
    url: "text-browser-light-url",
  },
  dark: {
    window: "bg-linear-to-r from-browser-dark-from to-browser-dark-to ring-browser-dark-stroke",
    icon: "text-browser-dark-icon",
    dot: "bg-browser-dark-dot",
    pill: "bg-browser-dark-pill",
    url: "text-browser-dark-url",
  },
} as const satisfies Record<Tone, Record<string, string>>;

// One Figma px of the browser frame at the rendered size (the box is a size container; 1424 = the screen width).
const wu = (n: number) => `calc(var(--wu) * ${n})`;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export default function Screenshot(screenshot: ScreenshotProps) {
  // A lazy shot requests nothing until the hero is on screen (utils/heroSettled.ts): the case studies are far below
  // it, but within the browser's lazy-load distance while the hero is still loading, so they'd compete with its first
  // screen on a slow phone (PageSpeed: LCP). The width/height attributes hold the layout meanwhile.
  const settled = useHeroSettled();
  const props: ShotProps = { ...screenshot, held: screenshot.loading === "lazy" && !settled };
  const { frame, className, style, reveal, tilt } = props;
  const r = revealAttrs(reveal, "rv-shot");
  // the box anchors its chrome; callers usually place it absolutely, otherwise it is relative
  const positioned = /(^|\s)(absolute|fixed|relative|sticky)(\s|$)/.test(className ?? "");
  const box = cx(!positioned && "relative", "isolate @container", r.className, className);
  // `rotate` (not transform) so the tilt composes with the reveal's transform
  const boxStyle = { ...r.style, ...(tilt && frame !== "float" ? { rotate: `${tilt}deg` } : null), ...style };

  if (frame === "float") {
    // the tilt sits inside the filter, so the shadow always falls straight down
    return (
      <div className={cx(box, props.shadow !== false && "float-shadow")} style={boxStyle} data-reveal={r["data-reveal"]}>
        <div style={tilt ? { rotate: `${tilt}deg` } : undefined}>
          <Shot {...props} />
        </div>
      </div>
    );
  }
  if (frame === "phone") return <PhoneShot {...props} box={box} boxStyle={boxStyle} dataReveal={r["data-reveal"]} />;
  if (frame === "plain") {
    return (
      <div
        className={cx(box, "overflow-hidden rounded-[6px] max-desk:rounded-[4px]", props.shadow !== false && "shot-shadow")}
        style={boxStyle}
        data-reveal={r["data-reveal"]}
      >
        <Shot {...props} />
      </div>
    );
  }
  return <WebShot {...props} tone={frame === "web-dark" ? "dark" : "light"} box={box} boxStyle={boxStyle} dataReveal={r["data-reveal"]} />;
}

type Placed = { box: string; boxStyle: CSSProperties; dataReveal: "item" | "self" | undefined };
// held: don't request the images yet (see Screenshot)
type ShotProps = ScreenshotProps & { held: boolean };

// The screenshot itself: width-fitted, natural height. A legacy crop shows only the screenshot inside its old margin.
function Shot({ src: file, held, alt, width, height, crop, loading, decoding }: ShotProps) {
  const src = held ? undefined : file;
  if (!crop) {
    return <Image variant="shot" src={src} alt={alt} width={width} height={height} loading={loading} decoding={decoding} className="relative w-full" />;
  }
  return (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: `${crop.w} / ${crop.h}` }}>
      <Image
        variant="shot"
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding={decoding}
        className="absolute"
        style={{ left: pct(-crop.x, crop.w), top: pct(-crop.y, crop.h), width: pct(width, crop.w), height: pct(height, crop.h) }}
      />
    </div>
  );
}

// iPhone 14: the box is the phone's screen; the screenshot is width-fitted and top-anchored, any bottom overflow is
// clipped, and a short capture leaves its `fill` below. The bezel (and its shadow) hang outside the box.
function PhoneShot(p: ShotProps & Placed) {
  const f = IPHONE_FRAME;
  const bezel = {
    left: pct(-f.screen.x, f.screen.w),
    top: pct(-f.screen.y, f.screen.h),
    width: pct(f.w, f.screen.w),
    height: pct(f.h, f.screen.h),
  } as const;
  return (
    <div className={p.box} style={{ ...p.boxStyle, aspectRatio: `${f.screen.w} / ${f.screen.h}` }} data-reveal={p.dataReveal}>
      {p.shadow !== false && (
        <div aria-hidden className="shot-shadow absolute -z-1" style={{ ...bezel, borderRadius: f.outerRadius }} />
      )}
      <div className="absolute inset-0 overflow-hidden" style={{ borderRadius: f.screenRadius, background: p.fill ?? "#fff" }}>
        <Shot {...p} />
      </div>
      <img
        aria-hidden
        alt=""
        src={p.held ? undefined : f.src}
        width={f.w}
        height={f.h}
        loading={p.loading}
        decoding="async"
        className="pointer-events-none absolute block max-w-none select-none"
        style={bezel}
      />
    </div>
  );
}

// Safari-style window (Figma "web browser light" / "dark"): the screenshot is never cropped; the window is sized to it.
function WebShot(p: ShotProps & Placed & { tone: Tone }) {
  const t = TONES[p.tone];
  const W = WEB_FRAME;
  const edge = { top: wu(-W.toolbar), left: wu(-W.inset), right: wu(-W.inset) } as const;
  return (
    <div className={p.box} style={{ ...p.boxStyle, "--wu": `calc(100cqw / ${W.screenW})` } as CSSProperties} data-reveal={p.dataReveal}>
      <div
        aria-hidden
        className={cx("absolute -z-1 ring-1 ring-inset", t.window, p.shadow !== false && "shot-shadow")}
        style={{ ...edge, bottom: wu(-W.inset), borderRadius: wu(W.radius) }}
      />
      <div
        aria-hidden
        className={cx("absolute flex items-center", t.icon)}
        style={{ ...edge, height: wu(W.toolbar), paddingInline: wu(W.dots.inset), gap: wu(W.iconGap) }}
      >
        <span className="flex shrink-0" style={{ gap: wu(W.dots.gap) }}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={cx("block rounded-full", t.dot)} style={{ width: wu(W.dots.size), height: wu(W.dots.size) }} />
          ))}
        </span>
        <ToolbarIcon name="sidebar" />
        <ToolbarIcon name="arrowLeft" />
        <ToolbarIcon name="arrowRight" className="opacity-40" />
        <ToolbarIcon name="rotateCw" />
        <span
          className={cx("absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center", t.pill)}
          style={{
            width: `${W.address.share * 100}%`,
            height: `max(${wu(W.address.h)}, 9px)`,
            borderRadius: wu(W.address.radius),
            paddingInline: wu(12),
            gap: wu(8),
          }}
        >
          <ToolbarIcon name="lock" />
          <span
            className={cx("min-w-0 flex-1 truncate text-center leading-none @max-[300px]:hidden", t.url)}
            style={{ fontSize: `max(${wu(W.address.text)}, 7px)` }}
          >
            {p.url}
          </span>
          <ToolbarIcon name="link" className={p.url ? undefined : "ml-auto"} />
        </span>
        <ToolbarIcon name="downloadCircle" className="ml-auto" />
        <ToolbarIcon name="plus" />
      </div>
      <div
        className="relative overflow-hidden bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06)]"   /* APPROX: Figma "Screen shadow" */
        style={{ borderRadius: wu(W.screenRadius) }}
      >
        <Shot {...p} />
      </div>
    </div>
  );
}

function ToolbarIcon({ name, className }: { name: BrowserIconName; className?: string }): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx("block shrink-0 @max-[300px]:hidden", className)}
      style={{ width: wu(WEB_FRAME.icon), height: wu(WEB_FRAME.icon) }}
    >
      {BROWSER_ICONS[name]}
    </svg>
  );
}
