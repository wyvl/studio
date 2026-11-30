import { motion } from "motion/react";
import type { PortfolioSequence } from "../hooks/usePortfolioSequence";
import { DIVIDER } from "../data/scroll";

type DividerLineProps = { divider: PortfolioSequence["divider"]; reduced: boolean; shown: boolean };

// Figma `Rectangle 43` + its end dot: grows from the viewport's left edge to 40·s short of the description, at the
// height of its first line (K0 → K1). Under reduced motion it is full length and fades in with the description.
export default function DividerLine({ divider, reduced, shown }: DividerLineProps) {
  const ink = "#FFFFFF";   // white in both themes (owner, 2026-11-29)
  const { w, h } = DIVIDER.dot;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-10 transition-opacity duration-700"
      style={{ y: divider.lineY, visibility: divider.visibility, opacity: reduced && !shown ? 0 : 1 }}
    >
      <motion.div
        className="absolute left-0"
        style={{
          top: -DIVIDER.thickness / 2,
          height: DIVIDER.thickness,
          width: divider.L,
          borderRadius: DIVIDER.radius,
          background: ink,
          scaleX: divider.lineScale,
          originX: 0,
        }}
      />
      <motion.svg
        className="absolute"
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{ left: -w / 2, top: -h / 2, x: divider.dotX, opacity: divider.dotOpacity }}
      >
        <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={ink} />
      </motion.svg>
    </motion.div>
  );
}
