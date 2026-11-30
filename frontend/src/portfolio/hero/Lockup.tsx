import { motion, useTransform, type MotionValue } from "motion/react";
import {
  DESIGN_SHADOW, ECHO_OFFSET, ENGINEERING_INNER_SHADOW, LAYER_DELTA, LAYER_Z, LOCKUP_BOX, LOCKUP_LINES, LOCKUP_TILT, PERSPECTIVE,
} from "../data/hero";

type LockupProps = { kind: "sharp" | "echo"; nx: MotionValue<number>; ny: MotionValue<number> };

const { lockup } = LAYER_DELTA;

const INNER_SHADOW_ID = "hero-engineering-inner-shadow";

// CSS has no inner shadow for text: invert the glyphs' alpha, blur and offset it, keep it only inside the glyphs.
function InnerShadowFilter() {
  const { dx, dy, blur, opacity } = ENGINEERING_INNER_SHADOW;
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id={INNER_SHADOW_ID} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
        <feComponentTransfer in="SourceAlpha" result="inverse">
          <feFuncA type="table" tableValues="1 0" />
        </feComponentTransfer>
        <feGaussianBlur in="inverse" stdDeviation={blur} />
        <feOffset dx={dx} dy={dy} result="offset" />
        <feFlood floodColor="#000" floodOpacity={opacity} />
        <feComposite in2="offset" operator="in" />
        <feComposite in2="SourceAlpha" operator="in" result="shadow" />
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="shadow" />
        </feMerge>
      </filter>
    </svg>
  );
}

// Figma "DESIGN +ENGINEERING": 96px Inter Bold with Figma's per-pair tracking. Live text, never outlines.
// shadow: DESIGN's drop shadow and +ENGINEERING's inner shadow (the sharp lockup only; the echo has none).
function Lines({ shadow }: { shadow: boolean }) {
  return (
    <>
      <span
        className="absolute whitespace-nowrap"
        style={{ ...LOCKUP_LINES.design, textShadow: shadow ? DESIGN_SHADOW : undefined }}
      >
        <span className="tracking-[2.88px]">DE</span>
        <span className="tracking-[1.76px]">SIGN</span>
      </span>
      <span
        className="absolute whitespace-nowrap"
        style={{ ...LOCKUP_LINES.engineering, filter: shadow ? `url(#${INNER_SHADOW_ID})` : undefined }}
      >
        <span className="tracking-[1.76px]">+EN</span>
        <span className="tracking-[0.48px]">GINEERING</span>
      </span>
    </>
  );
}

// The sharp lockup (front) and its blurred echo (behind the orbits) share one transform, so they tilt
// as a pair; the echo adds its own offset, which swings from up-right (rest) to below-right (moved).
export default function Lockup({ kind, nx, ny }: LockupProps) {
  const z = kind === "sharp" ? LAYER_Z.lockup : LAYER_Z.echo;
  const x = useTransform(nx, (v) => -v * lockup.x);
  const y = useTransform(ny, (v) => v * lockup.y);
  const rotateY = useTransform(nx, (v) => -v * LOCKUP_TILT.rotateY);
  const rotateX = useTransform(ny, (v) => v * LOCKUP_TILT.rotateX);
  const rotateZ = useTransform(nx, (v) => -v * LOCKUP_TILT.rotateZ);
  const echoX = useTransform(nx, (v) => ECHO_OFFSET.rest.x + (ECHO_OFFSET.moved.x - ECHO_OFFSET.rest.x) * -v);
  const echoY = useTransform(ny, (v) => ECHO_OFFSET.rest.y + (ECHO_OFFSET.moved.y - ECHO_OFFSET.rest.y) * v);

  const text = "font-sans text-[96px] leading-[116px] font-bold text-white";
  const style = { ...LOCKUP_BOX, x, y, z, scale: (PERSPECTIVE - z) / PERSPECTIVE, rotateX, rotateY, rotateZ };

  if (kind === "echo") {
    return (
      <motion.div aria-hidden className={`pointer-events-none absolute will-change-transform ${text}`} style={style}>
        <motion.div className="absolute inset-0 blur-[9.45px]" style={{ x: echoX, y: echoY }}>
          <Lines shadow={false} />
        </motion.div>
      </motion.div>
    );
  }
  return (
    <motion.p className={`pointer-events-none absolute m-0 will-change-transform ${text}`} style={style}>
      <InnerShadowFilter />
      <span className="sr-only">Design + Engineering</span>
      <span aria-hidden>
        <Lines shadow />
      </span>
    </motion.p>
  );
}
