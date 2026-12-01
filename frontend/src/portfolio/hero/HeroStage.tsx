import { useEffect, useMemo, useRef, type RefObject } from "react";
import { motion, useInView, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import AuraLayer from "./AuraLayer";
import LightSpirit from "./LightSpirit";
import Lockup from "./Lockup";
import OrbitLayer from "./OrbitLayer";
import type { HeroTheme } from "../hooks/useHeroTheme";
import type { LightSpiritMood } from "../hooks/useLightSpiritMood";
import type { SpiritScroll } from "../hooks/useScrollChoreography";
import useParallaxSound from "../hooks/useParallaxSound";
import usePhone from "../hooks/usePhone";
import useSatellites from "../hooks/useSatellites";
import useStagePointer from "../hooks/useStagePointer";
import { emptyLabelEls, orbitLabelParts, type LabelEls } from "../utils/orbitLabel";
import type { PortfolioVariant } from "../../shared/site/routes";
import {
  HERO_MIN_H, LAYER_DELTA, ORBIT_LABEL, ORBIT_TILT, PERSPECTIVE, RING_PARALLAX, STAGE, STAGE_FIT, type RingId,
} from "../data/hero";
import { RUNWAY_VH } from "../data/scroll";

type HeroStageProps = {
  id: string;
  variant: PortfolioVariant;                      // picks the orbit label's title
  theme: HeroTheme;
  spirit: LightSpiritMood;
  sectionRef: RefObject<HTMLElement | null>;      // the runway (scroll progress)
  pinnedRef: RefObject<HTMLDivElement | null>;    // the sticky, viewport-high box
  stageRef: RefObject<HTMLDivElement | null>;     // the scaled stage (measured by the choreography)
  scaleHost: RefObject<HTMLDivElement | null>;    // receives --hero-s, so the introduction can use it too
  spiritScroll: SpiritScroll;
  hintOpacity: MotionValue<number>;
};

// Runway: the viewport (at least the hero's min height) plus RUNWAY_VH viewports of scroll while pinned.
const RUNWAY_HEIGHT = `calc(max(100dvh, 360px) + ${RUNWAY_VH * 100}svh)`;

const { orbit } = LAYER_DELTA;

// One ring's tilt and parallax. Both rings tilt alike; their travel, zoom and z differ (RING_PARALLAX).
// z is offset by scale (PERSPECTIVE − z) / PERSPECTIVE, so the rest state stays as drawn in Figma.
function useRingTransform(ring: RingId, nx: MotionValue<number>, ny: MotionValue<number>) {
  const { move, z } = RING_PARALLAX[ring];
  const rest = (PERSPECTIVE - z) / PERSPECTIVE;
  return {
    x: useTransform(nx, (v) => -v * orbit.x * move),
    y: useTransform(ny, (v) => v * orbit.y * move),
    z,
    rotateX: useTransform(ny, (v) => v * ORBIT_TILT.rotateX),
    rotateY: useTransform(nx, (v) => -v * ORBIT_TILT.rotateY),
    rotateZ: useTransform(nx, (v) => -v * ORBIT_TILT.rotateZ),
    skewX: useTransform(nx, (v) => v * ORBIT_TILT.skewX),
    scale: useTransform([nx, ny], ([a, b]: number[]) => rest * (1 + orbit.scale * move * Math.max(Math.abs(a), Math.abs(b)))),
  };
}

// Portfolio hero (Figma redesign: "night mode" / "day mode" at rest, "moved state" at pointer (−1, +1)).
// A 1009×668 stage (Figma "main content") scaled to fit, with layers stacked in DOM order:
// aura → echo → far half of each ring + back dots → light spirit → sharp lockup → near half + front dots.
// Each ring has its own depth (RING_PARALLAX), so the two slide against each other.
// Each layer has its own perspective tilt; no preserve-3d, so DOM order alone decides what covers what.
// The section is a runway: its sticky inner box holds the hero still while the dock and the spirit move
// (useScrollChoreography). No overflow-hidden on the section, or the box wouldn't stick.
export default function HeroStage({
  id, variant, theme, spirit, sectionRef, pinnedRef, stageRef, scaleHost, spiritScroll, hintOpacity,
}: HeroStageProps) {
  const tracks = useRef<Partial<Record<RingId, SVGPathElement | null>>>({});
  const backDots = useRef<(SVGCircleElement | null)[]>([]);
  const frontDots = useRef<(SVGCircleElement | null)[]>([]);
  const labelEls = useRef<LabelEls>(emptyLabelEls());
  const phone = usePhone();
  // the orbit name label (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §1)
  const label = useMemo(
    () => ({
      els: labelEls,
      parts: orbitLabelParts(variant, phone),
      fontSize: phone ? ORBIT_LABEL.phone.fontSize : ORBIT_LABEL.fontSize,
    }),
    [variant, phone],
  );
  const reduced = useReducedMotion() ?? false;
  const inView = useInView(sectionRef);
  const { nx, ny, hover: parallax } = useStagePointer(pinnedRef);

  useSatellites(tracks, backDots, frontDots, inView, reduced, { els: labelEls, key: `${variant}:${phone}` });
  useParallaxSound(nx, ny, inView);

  // Fit the stage: 55% of the window above phone width, else to the pinned hero (the viewport, or its min height);
  // a CSS variable on the shared wrapper, so resizing never re-renders.
  useEffect(() => {
    const pinned = pinnedRef.current;
    const host = scaleHost.current;
    if (!pinned || !host) return;
    const fit = () => {
      if (window.innerWidth > STAGE_FIT.phoneMax) {
        host.style.setProperty("--hero-s", String((window.innerWidth * STAGE_FIT.desktopWidth) / STAGE.width));
        return;
      }
      const s = Math.min(
        parallax
          ? (window.innerWidth - STAGE_FIT.gutter) / STAGE_FIT.fitWidth
          : (window.innerWidth - STAGE_FIT.stillGutter) / STAGE_FIT.stillFitWidth,
        (pinned.clientHeight - STAGE_FIT.dockSpace) / STAGE_FIT.fitHeight,
      );
      host.style.setProperty("--hero-s", String(Math.max(STAGE_FIT.min, Math.min(1, s))));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [parallax, pinnedRef, scaleHost]);

  const ringA = useRingTransform("a", nx, ny);
  const ringB = useRingTransform("b", nx, ny);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-label="Introduction"
      data-theme={theme}
      // no text selection / callout on a long press: on touch, holding is how the stage is grabbed
      // z-[1] lets the overflowing aura gradient bleed into the introduction below rather than being covered;
      // the solid end-colour background prevents a 1px white subpixel seam against #intro on mobile
      className={`relative z-[1] select-none [-webkit-touch-callout:none] transition-colors duration-600 motion-reduce:transition-none ${
        theme === "night" ? "bg-hero-night-to" : "bg-hero-day-to"
      }`}
      style={{ height: RUNWAY_HEIGHT }}
    >
      {/* the orbit label is drawn aria-hidden; this is its text for screen readers (always the full line) */}
      <p className="sr-only">{`${ORBIT_LABEL.name}, ${ORBIT_LABEL.title[variant]}, Brisbane / Remote`}</p>
      <div ref={pinnedRef} className={`sticky top-0 h-dvh ${HERO_MIN_H}`}>
        {/* gradients can't transition, so the two backgrounds crossfade */}
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-b from-hero-night-from to-hero-night-to transition-opacity duration-600 motion-reduce:transition-none"
          style={{ opacity: theme === "night" ? 1 : 0 }}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-b from-hero-day-from to-hero-day-to transition-opacity duration-600 motion-reduce:transition-none"
          style={{ opacity: theme === "day" ? 1 : 0 }}
        />
        <div
          ref={stageRef}
          className="absolute top-[calc(50%+16px)] left-1/2 [transform:scale(var(--hero-s,1))]"
          style={{ ...STAGE, marginLeft: -STAGE.width / 2, marginTop: -STAGE.height / 2, perspective: PERSPECTIVE }}
        >
          <AuraLayer nx={nx} ny={ny} />
          <Lockup kind="echo" nx={nx} ny={ny} />
          <OrbitLayer ring="a" part="back" transform={ringA} dots={backDots} tracks={tracks} />
          <OrbitLayer ring="b" part="back" transform={ringB} dots={backDots} tracks={tracks} label={label} />
          <LightSpirit nx={nx} ny={ny} spirit={spirit} scroll={spiritScroll} />
          <Lockup kind="sharp" nx={nx} ny={ny} />
          <OrbitLayer ring="a" part="front" transform={ringA} dots={frontDots} />
          <OrbitLayer ring="b" part="front" transform={ringB} dots={frontDots} label={label} />
        </div>
        {/* touch only: hover parallax needs no hint, and reduced motion has no parallax to find; it fades out
            before the descending dock reaches it */}
        <motion.p
          className={`pointer-events-none absolute inset-x-0 bottom-[calc(20px+env(safe-area-inset-bottom))] m-0 hidden text-center text-[12px] tracking-[0.04em] transition-colors duration-600 pointer-coarse:block motion-reduce:hidden ${
            theme === "night" ? "text-white/60" : "text-[#060E69]/60"
          }`}
          style={{ opacity: hintOpacity }}
        >
          Tap, hold &amp; drag to explore
        </motion.p>
      </div>
    </section>
  );
}
