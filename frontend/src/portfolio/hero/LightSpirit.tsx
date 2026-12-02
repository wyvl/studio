import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import {
  ASLEEP_GAZE_DY, EYE_GRAIN, EYES, GAZE_REACH, GAZE_SPRING, LAYER_DELTA,
  LAYER_Z, ORB, ORB_IMG, ORB_SOURCES, PERSPECTIVE, SPIRIT_BOX, WANDER,
} from "../data/hero";
import { HOLD_CURSOR_LABEL } from "../data/cursor";
import type { CompanionDrag } from "../hooks/useCompanionDrag";
import type { LightSpiritMood } from "../hooks/useLightSpiritMood";
import type { SpiritScroll } from "../hooks/useScrollChoreography";
import { useCoarsePointer } from "../hooks/useStagePointer";
import { EYES_CENTER, gazeOffset, maxTravel } from "../utils/spiritGaze";

type LightSpiritProps = {
  nx: MotionValue<number>;
  ny: MotionValue<number>;
  spirit: LightSpiritMood;
  scroll?: SpiritScroll;                  // the scroll choreography (portfolio); omitted, the spirit stays at rest
  placement?: "stage" | "overlay";        // overlay: at (0, 0) in screen px, moved entirely by `scroll`
  drag?: CompanionDrag;                   // overlay only: hold & drag (useCompanionDrag)
};

const { spirit: delta } = LAYER_DELTA;

// The body squash (asleep) is anchored at the orb's bottom centre; a reaction's sway and tilt turn about its centre.
const BODY_ORIGIN = `${ORB.cx}px ${ORB.cy + ORB.ry}px`;
const POSE_ORIGIN = `${ORB.cx}px ${ORB.cy}px`;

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

  const { notePointer, expression, gaze: reactGaze } = spirit;

  useEffect(() => {
    gazeTargetX.set(0);
    gazeTargetY.set(0);
    if (reduced) return;

    // Held: look straight ahead; asleep: eyes a little low and still; reacting: where the reaction looks. None of
    // them follows the pointer or wanders.
    const fixedGaze = () => {
      const e = expression.get();
      if (e === "held") return { x: 0, y: 0 };
      if (e === "reacting") return gazeOffset(reactGaze.x.get(), reactGaze.y.get());
      if (e === "asleep") return { x: 0, y: ASLEEP_GAZE_DY * ORB.ry };
      return null;
    };
    let timer = 0;
    let holdUntil = 0;
    let prevExpr = expression.get();
    const unsubExpr = expression.on("change", (e) => {
      const woke = (prevExpr === "asleep" || prevExpr === "reacting") && e !== prevExpr;
      prevExpr = e;
      const f = fixedGaze();
      if (f) {
        gazeTargetX.set(f.x);
        gazeTargetY.set(f.y);
      } else if (woke) {
        // just woke up / finished a reaction: look around straight away (wander keeps glancing until the pointer moves)
        window.clearTimeout(timer);
        wander();
      }
    });
    // a reaction's gaze is keyframed: follow it while reacting
    const followReaction = () => {
      if (expression.get() !== "reacting") return;
      const g = gazeOffset(reactGaze.x.get(), reactGaze.y.get());
      gazeTargetX.set(g.x);
      gazeTargetY.set(g.y);
    };
    const unsubGaze = [reactGaze.x.on("change", followReaction), reactGaze.y.on("change", followReaction)];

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
        unsubGaze.forEach((u) => u());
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
      unsubGaze.forEach((u) => u());
      window.clearTimeout(timer);
      window.removeEventListener("touchstart", onTap);
      window.removeEventListener("touchmove", onDrag);
      window.removeEventListener("touchend", onLift);
      window.removeEventListener("touchcancel", onLift);
    };
  }, [reduced, coarse, notePointer, expression, reactGaze, scroll, gazeTargetX, gazeTargetY]);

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
      {/* the reaction pose (sway, hop, tilt) about the orb's centre; the hit area stays outside it, so a hop never
          moves the target from under the finger */}
      <motion.div
        className="absolute inset-0"
        style={{ x: spirit.body.x, y: spirit.body.y, rotate: spirit.body.rotate, transformOrigin: POSE_ORIGIN }}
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
      </motion.div>
      {drag && (
        // the companion's hold & drag / tap hit area: the orb's ellipse. Out of the tab order; the click bob moves nothing.
        <div
          ref={drag.bind}
          data-cursor-label={HOLD_CURSOR_LABEL}
          data-no-click-glow
          // touch-action none: a press on the companion is always the companion's (drag or tap), never a page scroll
          className="pointer-events-auto absolute cursor-grab rounded-[50%] select-none [-webkit-touch-callout:none] active:cursor-grabbing"
          style={{
            left: ORB.cx - ORB.rx,
            top: ORB.cy - ORB.ry,
            width: ORB.rx * 2,
            height: ORB.ry * 2,
            touchAction: "none",
          }}
        >
          <span data-bob />
        </div>
      )}
    </motion.div>
  );
}
