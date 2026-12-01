import { useId, type RefObject } from "react";
import { motion, type MotionStyle } from "motion/react";
import OrbitLabel from "./OrbitLabel";
import { orbitLabelTracks, type LabelEls } from "../utils/orbitLabel";
import {
  ORBIT_BOX, RING_DEPTH, RING_FADE, RING_NEAR_SHADOW, RING_NEAR_WIDTH, RING_NEAR_WIDTH_UNTIL, RING_PATHS,
  RING_TRACKS, SATELLITE_RADIUS, SATELLITES, type RingId,
} from "../data/hero";

type OrbitLayerProps = {
  ring: RingId;
  part: "back" | "front";          // back: the ring's far half + dots there; front: its near half + dots there
  transform: MotionStyle;          // the ring's own; shared by its two parts so line and dots never separate
  dots: RefObject<(SVGCircleElement | null)[]>;
  tracks?: RefObject<Partial<Record<RingId, SVGPathElement | null>>>;   // back part: the path the dots ride on
  label?: { els: RefObject<LabelEls>; parts: readonly string[]; fontSize: number };   // the orbit name label (ring B)
};

const HALF_PLANE = 4000;   // px; far larger than the ring box, so the clip is a true half-plane

// The side of the ring's depth-0 line (perpendicular to its depth axis, through c) that this part draws.
function halfPlane(ring: RingId, part: OrbitLayerProps["part"]): string {
  const { cx, cy, ux, uy } = RING_DEPTH[ring];
  const [t0, t1] = part === "back" ? [0, HALF_PLANE] : [-HALF_PLANE, 0];
  const corners = [[t0, -HALF_PLANE], [t1, -HALF_PLANE], [t1, HALF_PLANE], [t0, HALF_PLANE]];
  // t runs along u (depth), s along the perpendicular (−uy, ux)
  return corners.map(([t, s]) => `${(cx + ux * t - uy * s).toFixed(1)},${(cy + uy * t + ux * s).toFixed(1)}`).join(" ");
}

// Gradient endpoints along the ring's depth axis: offset 0 = depth −1 (nearest), 1 = depth +1 (farthest);
// `middle` is the offset of depth 0 (the halves differ in length, so it is not always 0.5).
function depthAxis(ring: RingId) {
  const { cx, cy, ux, uy, near, far } = RING_DEPTH[ring];
  return {
    middle: near / (near + far),
    attrs: {
      gradientUnits: "userSpaceOnUse" as const,
      x1: cx - ux * near, y1: cy - uy * near,
      x2: cx + ux * far, y2: cy + uy * far,
    },
  };
}

// One Figma "ORBIT LINE" ring, split at its depth-0 line: the back part draws the far half (behind the light
// spirit and the lockup), the front part the near half (over both), so the ring passes around them. Along
// the depth axis the line fades out toward the back and thickens toward the front. Satellites are positioned
// by useSatellites, using the same RING_DEPTH axis.
export default function OrbitLayer({ ring, part, transform, dots, tracks, label }: OrbitLayerProps) {
  const uid = `orbit-${ring}-${part}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { middle, attrs } = depthAxis(ring);
  const labelTracks = label ? orbitLabelTracks() : null;

  return (
    <motion.svg
      aria-hidden
      className="pointer-events-none absolute overflow-visible will-change-transform"
      style={{ ...ORBIT_BOX, ...transform }}
      width={ORBIT_BOX.width}
      height={ORBIT_BOX.height}
      viewBox={`0 0 ${ORBIT_BOX.width} ${ORBIT_BOX.height}`}
      fill="none"
    >
      <defs>
        {labelTracks && (
          <>
            <path id={`${uid}-label-fwd`} d={labelTracks.forward.d} />
            <path id={`${uid}-label-rev`} d={labelTracks.reverse.d} />
          </>
        )}
        <clipPath id={`${uid}-half`}>
          <polygon points={halfPlane(ring, part)} />
        </clipPath>
        <linearGradient id={`${uid}-fade`} {...attrs}>
          <stop offset={0} stopColor="white" stopOpacity={RING_FADE.near} />
          <stop offset={middle} stopColor="white" stopOpacity={RING_FADE.middle} />
          <stop offset={1} stopColor="white" stopOpacity={RING_FADE.far} />
        </linearGradient>
        {part === "front" && (
          <>
            <linearGradient id={`${uid}-thick`} {...attrs}>
              <stop offset={0} stopColor="white" stopOpacity={RING_FADE.near} />
              <stop offset={middle + RING_NEAR_WIDTH_UNTIL * (1 - middle)} stopColor="white" stopOpacity={0} />
            </linearGradient>
            <filter id={`${uid}-shadow`} x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow
                dx={0}
                dy={RING_NEAR_SHADOW.dy}
                stdDeviation={RING_NEAR_SHADOW.blur}
                floodColor="black"
                floodOpacity={RING_NEAR_SHADOW.opacity}
              />
            </filter>
          </>
        )}
      </defs>

      <g filter={part === "front" ? `url(#${uid}-shadow)` : undefined}>
        <g clipPath={`url(#${uid}-half)`}>
          {/* ring A is a stroked centerline, ring B a filled outline (see RING_PATHS) */}
          {ring === "a" ? (
            <path d={RING_PATHS.a} stroke={`url(#${uid}-fade)`} strokeWidth={1.55} />
          ) : (
            <path d={RING_PATHS.b} fill={`url(#${uid}-fade)`} />
          )}
          {part === "front" && (
            <path d={RING_TRACKS[ring]} stroke={`url(#${uid}-thick)`} strokeWidth={RING_NEAR_WIDTH} />
          )}
          {label && labelTracks && (
            <OrbitLabel part={part} uid={uid} parts={label.parts} fontSize={label.fontSize} els={label.els} />
          )}
        </g>
      </g>

      {/* the track the dots ride on: invisible, only measured */}
      {part === "back" && (
        <path
          ref={(el) => {
            if (tracks) tracks.current[ring] = el;
          }}
          d={RING_TRACKS[ring]}
        />
      )}

      {SATELLITES.map((sat, i) =>
        sat.ring === ring ? (
          <circle
            key={i}
            ref={(el) => {
              dots.current[i] = el;
            }}
            r={SATELLITE_RADIUS}
            fill="white"
            opacity={0}
          />
        ) : null,
      )}
    </motion.svg>
  );
}
