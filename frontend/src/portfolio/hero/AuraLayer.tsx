import { motion, useTransform, type MotionValue } from "motion/react";
import { AURA_BOX, LAYER_DELTA, LAYER_Z, PERSPECTIVE } from "../data/hero";

type AuraLayerProps = { nx: MotionValue<number>; ny: MotionValue<number> };

const { aura } = LAYER_DELTA;

// Back layer: the purple/blue gradient (Figma "BG GRADIENT"). Drifts and stretches a little toward the
// "moved state" shape; the blur is baked in, so only its transform changes. A WebP rendered from aura.svg (at 340 px: it is all blur, so it upscales cleanly) (its
// 100px feGaussianBlur): iOS Safari clips or drops a filter that large inside this scaled, perspective stage.
export default function AuraLayer({ nx, ny }: AuraLayerProps) {
  const x = useTransform(nx, (v) => -v * aura.x);
  const y = useTransform(ny, (v) => v * aura.y);
  const scaleY = useTransform([nx, ny], ([a, b]: number[]) => 1 + aura.stretchY * Math.max(Math.abs(a), Math.abs(b)));

  return (
    <motion.img
      src="/portfolio/hero/aura.webp"
      alt=""
      aria-hidden
      draggable={false}
      fetchPriority="high"
      className="pointer-events-none absolute max-w-none will-change-transform"
      style={{
        ...AURA_BOX,
        x,
        y,
        z: LAYER_Z.aura,
        scale: (PERSPECTIVE - LAYER_Z.aura) / PERSPECTIVE,
        scaleY,
        transformOrigin: "50% 0%",
      }}
    />
  );
}
