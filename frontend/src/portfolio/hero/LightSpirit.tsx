import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import {
  ASLEEP_GAZE_DY, EXPRESSIONS, EYE_GRAIN, LOOKING, EYES, GAZE_BOTTOM_INSET, GAZE_OVERFLOW, GAZE_REACH, GAZE_SPRING, LAYER_DELTA,
  LAYER_Z, ORB, ORB_IMG, ORB_SOURCES, PERSPECTIVE, SPIRIT_BOX, WANDER,
} from "../data/hero";
import { HOLD_CURSOR_LABEL } from "../data/cursor";
import type { CompanionDrag } from "../hooks/useCompanionDrag";
import type { LightSpiritMood } from "../hooks/useLightSpiritMood";
import type { SpiritScroll } from "../hooks/useScrollChoreography";
import { useCoarsePointer } from "../hooks/useStagePointer";

type LightSpiritProps = {
  nx: MotionValue<number>;
  ny: MotionValue<number>;
  spirit: LightSpiritMood;
  scroll?: SpiritScroll;                  // the scroll choreography (/new); omitted, the spirit stays at rest
  placement?: "stage" | "overlay";        // overlay: at (0, 0) in screen px, moved entirely by `scroll`
  drag?: CompanionDrag;                   // overlay only: hold & drag (useCompanionDrag)
};

const { spirit: delta } = LAYER_DELTA;

// Where the gaze is measured from: midway between the eyes, in SPIRIT_BOX px.
const EYES_CENTER = {
  x: (EYES[0].x + EYES[1].x + EYES[1].w) / 2,
  y: EYES[0].y + EYES[0].h / 2,
};

// Corners of both eyes at their largest while the gaze can move (looking's lead eye, asleep's wide dashes), in
// SPIRIT_BOX px: these must stay inside the orb. Held eyes don't move (the gaze is centred), so they don't count.
const EYE_CORNERS = EYES.flatMap((eye) => {
  const halfH = (eye.h * Math.max(LOOKING.lead.sy, EXPRESSIONS.asleep[eye.id].sy)) / 2;
  const halfW = (eye.w * Math.max(LOOKING.lead.sx, EXPRESSIONS.asleep[eye.id].sx)) / 2;
  const cx = eye.x + eye.w / 2;
  const cy = eye.y + eye.h / 2;
  return [
    [cx - halfW, cy - halfH], [cx + halfW, cy - halfH], [cx - halfW, cy + halfH], [cx + halfW, cy + halfH],
  ] as const;
});

// The body squash (asleep) is anchored at the orb's bottom centre.
const BODY_ORIGIN = `${ORB.cx}px ${ORB.cy + ORB.ry}px`;

// How far the eyes can travel in direction (ux, uy) before a corner leaves the orb (grown by GAZE_OVERFLOW;
// the lower half pulled in by GAZE_BOTTOM_INSET).
function maxTravel(ux: number, uy: number): number {
  const rx = ORB.rx * (1 + GAZE_OVERFLOW);
  const ryTop = ORB.ry * (1 + GAZE_OVERFLOW);
  const ryBottom = ORB.ry * (1 + GAZE_OVERFLOW - GAZE_BOTTOM_INSET);
  const inside = (t: number) =>
    EYE_CORNERS.every(([x, y]) => {
      const dy = y + uy * t - ORB.cy;
      return ((x + ux * t - ORB.cx) / rx) ** 2 + (dy / (dy > 0 ? ryBottom : ryTop)) ** 2 <= 1;
    });
  let lo = 0;
  let hi = Math.max(rx, ryTop) * 2;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

// Figma "0 0": the cyan orb and its eyes on one layer, so the eyes can never drift out of the orb.
// Parallax moves the whole layer; gaze moves only the eyes, anywhere inside the orb.
// With `scroll`, the scroll choreography adds its shift (stage px, about the box centre), multiplies in its box
// scale, and fades out the parallax and the depth (z and its compensation) as the spirit shrinks.
export default function LightSpirit({ nx, ny, spirit, scroll, placement = "stage", drag }: LightSpiritProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const coarse = useCoarsePointer();

  const zero = useMotionValue(0);
  const one = useMotionValue(1);
  const shiftX = scroll?.shift.x ?? zero;
  const shiftY = scroll?.shift.y ?? zero;
  const boxScale = scroll?.boxScale ?? one;
  const parallaxWeight = scroll?.parallaxWeight ?? one;
  const depthWeight = scroll?.depthWeight ?? one;

  // dragged / dropped (overlay): blend from the pin (the spirit's centre in viewport px) to the choreography
  const pinX = drag?.pinX ?? zero;
  const pinY = drag?.pinY ?? zero;
  const blend = drag?.blend ?? one;
  const fade = drag?.fade ?? one;
  const scrollOpacity = scroll?.opacity ?? one;
  // every value is read on every run: motion subscribes a computed transform only to the values it reads
  const x = useTransform(() => {
    const base = -nx.get() * delta.x * parallaxWeight.get() + shiftX.get();
    const b = blend.get();
    const pin = pinX.get() - SPIRIT_BOX.width / 2;
    return base * b + pin * (1 - b);
  });
  const y = useTransform(() => {
    const base = ny.get() * delta.y * parallaxWeight.get() + shiftY.get();
    const b = blend.get();
    const pin = pinY.get() - SPIRIT_BOX.height / 2;
    return base * b + pin * (1 - b);
  });
  const opacity = useTransform(() => scrollOpacity.get() * fade.get());
  const z = useTransform(() => LAYER_Z.spirit * depthWeight.get());
  const scale = useTransform(() => ((PERSPECTIVE - LAYER_Z.spirit * depthWeight.get()) / PERSPECTIVE) * boxScale.get());
  const gazeTargetX = useMotionValue(0);
  const gazeTargetY = useMotionValue(0);
  const gazeX = useSpring(gazeTargetX, GAZE_SPRING);
  const gazeY = useSpring(gazeTargetY, GAZE_SPRING);

  const { notePointer, noteGaze, expression } = spirit;

  useEffect(() => {
    gazeTargetX.set(0);
    gazeTargetY.set(0);
    if (reduced) return;

    // Held: look straight ahead; asleep: eyes a little low and still. Neither follows the pointer nor wanders.
    const fixedGaze = () => {
      const e = expression.get();
      if (e === "held") return { x: 0, y: 0 };
      if (e === "asleep") return { x: 0, y: ASLEEP_GAZE_DY * ORB.ry };
      return null;
    };
    let timer = 0;
    let holdUntil = 0;
    let prevExpr = expression.get();
    const unsubExpr = expression.on("change", (e) => {
      const woke = prevExpr === "asleep" && e !== "asleep";
      prevExpr = e;
      const f = fixedGaze();
      if (f) {
        gazeTargetX.set(f.x);
        gazeTargetY.set(f.y);
      } else if (woke) {
        // just woke up: look around straight away (wander keeps glancing until the pointer moves)
        window.clearTimeout(timer);
        wander();
      }
    });
    const shown = () => scroll?.visibility?.get() !== "hidden";

    // Points the eyes at a screen position; returns the distance from the spirit in px.
    const lookAt = (clientX: number, clientY: number) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return Infinity;
      if (fixedGaze()) return Infinity;
      const k = box.width / SPIRIT_BOX.width;   // stage scale on this viewport
      const dx = clientX - (box.left + EYES_CENTER.x * k);
      const dy = clientY - (box.top + EYES_CENTER.y * k);
      const dist = Math.hypot(dx, dy);
      const ux = dist ? dx / dist : 0;
      const uy = dist ? dy / dist : 0;
      const travel = maxTravel(ux, uy) * Math.min(1, dist / (GAZE_REACH * k));
      gazeTargetX.set(ux * travel);
      gazeTargetY.set(uy * travel);
      // the eye on the gaze side grows (only the visible spirit — stage or companion — reports)
      if (shown()) noteGaze(ux);
      return dist;
    };

    // Glance somewhere random inside the orb, then again every WANDER.minMs … maxMs.
    const wander = () => {
      if (performance.now() > holdUntil && !fixedGaze()) {
        const angle = Math.random() * Math.PI * 2;
        const travel = maxTravel(Math.cos(angle), Math.sin(angle)) * Math.random();
        gazeTargetX.set(Math.cos(angle) * travel);
        gazeTargetY.set(Math.sin(angle) * travel);
      }
      timer = window.setTimeout(wander, WANDER.minMs + Math.random() * (WANDER.maxMs - WANDER.minMs));
    };

    if (!coarse) {
      // Mouse: follow the cursor; once it has been still for WANDER.idleMs, wander until it moves again.
      const restartIdle = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(wander, WANDER.idleMs);
      };
      let last: { x: number; y: number; t: number } | null = null;
      const onMove = (e: PointerEvent) => {
        const dist = lookAt(e.clientX, e.clientY);
        const dt = last ? (e.timeStamp - last.t) / 1000 : 0;
        const speed = last && dt > 0 ? Math.hypot(e.clientX - last.x, e.clientY - last.y) / dt : 0;
        last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        notePointer(speed, dist);
        restartIdle();
      };
      restartIdle();
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => {
        unsubExpr();
        window.clearTimeout(timer);
        window.removeEventListener("pointermove", onMove);
      };
    }

    // Touch: wander slowly; a tap (or a hold & drag) holds the gaze on the finger, and for a moment after.
    let pressed: number | null = null;
    // touch events, not pointer events: a touch pointer is cancelled once the browser takes the gesture
    const onTap = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      pressed = t.identifier;
      holdUntil = performance.now() + WANDER.tapHoldMs;
      notePointer(0, lookAt(t.clientX, t.clientY));
    };
    const onDrag = (e: TouchEvent) => {
      const t = Array.from(e.changedTouches).find((c) => c.identifier === pressed);
      if (!t) return;
      holdUntil = performance.now() + WANDER.tapHoldMs;
      notePointer(0, lookAt(t.clientX, t.clientY));
    };
    const onLift = (e: TouchEvent) => {
      if (Array.from(e.changedTouches).some((c) => c.identifier === pressed)) pressed = null;
    };
    wander();
    window.addEventListener("touchstart", onTap, { passive: true });
    window.addEventListener("touchmove", onDrag, { passive: true });
    window.addEventListener("touchend", onLift, { passive: true });
    window.addEventListener("touchcancel", onLift, { passive: true });
    return () => {
      unsubExpr();
      window.clearTimeout(timer);
      window.removeEventListener("touchstart", onTap);
      window.removeEventListener("touchmove", onDrag);
      window.removeEventListener("touchend", onLift);
      window.removeEventListener("touchcancel", onLift);
    };
  }, [reduced, coarse, notePointer, noteGaze, expression, scroll, gazeTargetX, gazeTargetY]);

  return (
    <motion.div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute will-change-transform"
      style={{
        ...(placement === "stage" ? SPIRIT_BOX : { left: 0, top: 0, width: SPIRIT_BOX.width, height: SPIRIT_BOX.height }),
        x,
        y,
        z,
        scale,
        visibility: scroll?.visibility,
        opacity,
      }}
    >
      {/* the body: orb + eyes, squashed together (asleep) about the orb's bottom centre */}
      <motion.div
        className="absolute inset-0"
        style={{ scaleX: spirit.body.sx, scaleY: spirit.body.sy, transformOrigin: BODY_ORIGIN }}
      >
      <img {...ORB_SOURCES} alt="" draggable={false} fetchPriority="high" className="absolute max-w-none" style={ORB_IMG} />
      <svg
        className="absolute inset-0 overflow-visible"
        width={SPIRIT_BOX.width}
        height={SPIRIT_BOX.height}
        viewBox={`0 0 ${SPIRIT_BOX.width} ${SPIRIT_BOX.height}`}
      >
        <defs>
          {EYES.map((eye) => (
            <filter key={eye.id} id={`hero-eye-grain-${placement}-${eye.id}`} x="-40%" y="-25%" width="180%" height="150%">
              <feTurbulence type="fractalNoise" {...EYE_GRAIN} />
              <feDisplacementMap in="SourceGraphic" scale={eye.displace} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </defs>
        {EYES.map((eye, i) => (
          // gaze outside the filter, so the grain travels with the eye instead of boiling
          <motion.g key={eye.id} style={{ x: gazeX, y: gazeY }}>
            <g filter={`url(#hero-eye-grain-${placement}-${eye.id})`}>
              {/* expression × blink, both from the eye's own center: the 48 / 43 height difference always holds */}
              <motion.g
                style={{
                  x: spirit.eyes[i].dx,
                  scaleX: spirit.eyes[i].sx,
                  scaleY: spirit.eyes[i].sy,
                  transformBox: "fill-box",
                  transformOrigin: "50% 50%",
                }}
              >
                <motion.rect
                  x={eye.x}
                  y={eye.y}
                  width={eye.w}
                  height={eye.h}
                  rx={eye.w / 2}
                  fill="white"
                  style={{ scaleY: spirit.blink, transformBox: "fill-box", transformOrigin: "50% 50%" }}
                />
              </motion.g>
            </g>
          </motion.g>
        ))}
      </svg>
      </motion.div>
      {drag && (
        // the companion's hold & drag hit area: the orb's ellipse. Out of the tab order; the click bob moves nothing.
        <div
          ref={drag.bind}
          data-cursor-label={HOLD_CURSOR_LABEL}
          data-no-click-glow
          className="pointer-events-auto absolute cursor-grab rounded-[50%] active:cursor-grabbing"
          style={{
            left: ORB.cx - ORB.rx,
            top: ORB.cy - ORB.ry,
            width: ORB.rx * 2,
            height: ORB.ry * 2,
            touchAction: "pan-y pinch-zoom",
          }}
        >
          <span data-bob />
        </div>
      )}
    </motion.div>
  );
}
