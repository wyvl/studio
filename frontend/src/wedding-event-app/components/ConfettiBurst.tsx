import { useMemo } from "react";
import { motion } from "motion/react";

const COLORS = ["#38bdf8", "#f472b6", "#facc15", "#4ade80", "#a78bfa", "#fb923c"];

interface ConfettiBurstProps {
  /** Number of particles in the blast. */
  count?: number;
  /** Fired once, when the burst has finished animating. */
  onDone?: () => void;
}

// A one-shot confetti blast that radiates from its own centre. Render it inside a
// `position: relative` parent (remount with a fresh `key` to replay).
const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ count = 24, onDone }) => {
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.7;
        const distance = 44 + Math.random() * 52;
        return {
          id: i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          rotate: (Math.random() - 0.5) * 540,
          color: COLORS[i % COLORS.length],
          delay: Math.random() * 0.05,
        };
      }),
    [count]
  );

  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2 z-20 block h-0 w-0">
      {particles.map((p, idx) => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y + 28, opacity: 0, scale: 0.5, rotate: p.rotate }}
          transition={{ duration: 2, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
          onAnimationComplete={idx === 0 ? onDone : undefined}
          style={{ backgroundColor: p.color }}
          className="absolute block h-2.5 w-2.5 rounded-[2px]"
        />
      ))}
    </span>
  );
};

export default ConfettiBurst;
