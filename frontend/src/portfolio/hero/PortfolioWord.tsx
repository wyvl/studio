import type { RefObject } from "react";
import { motion } from "motion/react";
import type { PortfolioSequence } from "../hooks/usePortfolioSequence";
import { WORD, WORD_FONT } from "../data/scroll";

type PortfolioWordProps = { wordRef: RefObject<HTMLSpanElement | null>; word: PortfolioSequence["word"] };

const TYPE = {
  fontFamily: `${WORD_FONT.family}, Inter, system-ui, sans-serif`,
  fontWeight: WORD.weight,
  fontSynthesisWeight: "none",
  letterSpacing: WORD.tracking,
  color: WORD.color,
  fontSize: "var(--seq-word-size, 301px)",
} as const;

// "PORTFOLIO" (L4, between the folder's cards and its cloud). The anchor's origin is the left end of the word's
// centre line; the whole K0–K5 path is one transform string (usePortfolioSequence). It is rasterised at its K5
// size and scaled down before that, so it ends sharp. Two copies with fixed blurs crossfade for the focus pull
// (§10.1): the blur itself never animates, so each copy is painted once.
export default function PortfolioWord({ wordRef, word }: PortfolioWordProps) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-30 will-change-transform select-none"
      style={{ transform: word.transform, transformOrigin: "0 0", opacity: word.opacity }}
    >
      <span className="absolute top-[-0.5em] left-0 block leading-none whitespace-nowrap" style={TYPE}>
        <motion.span
          ref={wordRef}
          className="block"
          style={{ filter: `blur(${WORD.blurEm.sharp}em)`, opacity: word.sharpOpacity }}
        >
          {WORD.text}
        </motion.span>
        <motion.span
          className="absolute inset-0 block"
          style={{ filter: `blur(${WORD.blurEm.soft}em)`, opacity: word.softOpacity, visibility: word.softVisibility }}
        >
          {WORD.text}
        </motion.span>
      </span>
    </motion.div>
  );
}
