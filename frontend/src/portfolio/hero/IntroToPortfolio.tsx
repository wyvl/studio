import { useEffect, useRef, type CSSProperties } from "react";
import DividerLine from "./DividerLine";
import FolderAssembly from "./FolderAssembly";
import Introduction from "./Introduction";
import PortfolioWord from "./PortfolioWord";
import type { HeroTheme } from "../hooks/useHeroTheme";
import type { PortfolioSequence, SequenceRefs } from "../hooks/usePortfolioSequence";
import useTypewriter from "../hooks/useTypewriter";
import { INTRO_COPY, PORTFOLIO_RUNWAY_VH } from "../data/scroll";
import { playSound } from "../utils/sound";

type IntroToPortfolioProps = {
  theme: HeroTheme;
  ready: boolean;                 // the companion has arrived (useScrollChoreography's introReady)
  reduced: boolean;
  refs: SequenceRefs;
  seq: PortfolioSequence;
};

const CHARS = INTRO_COPY.runs.map((run) => ("text" in run ? run.text : "")).join("");
const LENGTH = CHARS.length;

// The pinned length, from PORTFOLIO_RUNWAY_VH; the classes below pick desk or phone (site.css `phone:`).
const RUNWAY_VARS = {
  "--seq-runway-desk": `${PORTFOLIO_RUNWAY_VH.desk * 100}svh`,
  "--seq-runway-phone": `${PORTFOLIO_RUNWAY_VH.phone * 100}svh`,
} as CSSProperties;

// The introduction and its scroll into the portfolio (docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md).
// A runway (#intro) whose sticky scene pins the headline at 12% of the viewport (--seq-top, measured), then
// scrubs K0 → K5: the headline shift and divider, "PORTFOLIO" entering tilted and coming into focus, and the
// folder rising with the word sandwiched between its cards and its cloud. The companion, dock and YOU cursor
// stay in PortfolioTop's fixed layers above the scene. No overflow on the runway, or the scene wouldn't stick.
export default function IntroToPortfolio({ theme, ready, reduced, refs, seq }: IntroToPortfolioProps) {
  const day = theme === "day";
  const { typed, caretVisible, descriptionVisible } = useTypewriter(LENGTH, refs.headline, refs.runway, ready, seq.finish);
  // a key click per typed character (not spaces); a jump past the typing (`finish`, several at once) plays nothing
  const prevTyped = useRef(typed);
  useEffect(() => {
    if (typed === prevTyped.current + 1 && CHARS[typed - 1] !== " ") playSound("type");
    prevTyped.current = typed;
  }, [typed]);

  return (
    <section
      ref={refs.runway}
      id="intro"
      aria-labelledby="intro-heading"
      data-theme={theme}
      className="relative -mt-px mb-(--seq-after,0px) [--seq-runway:var(--seq-runway-desk)] phone:[--seq-runway:var(--seq-runway-phone)]"
      style={{ ...RUNWAY_VARS, height: "calc(max(100dvh, 360px) + var(--seq-runway) - var(--seq-top, 0px))" }}
    >
      {/* the hero's two backgrounds crossfade; each starts on its hero gradient's final colour and ends on its page colour
          (night #040b51 → #060821, day #84869e → #fff), so both seams are invisible. They run on below the runway to the
          bottom of "I believe" (--seq-bg-extend, measured in usePortfolioSequence)
          (docs/designs/2026-11-28-portfolio-night-background-and-case-study-text.md) */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -bottom-(--seq-bg-extend,0px) bg-linear-to-b from-hero-night-to from-30% to-hero-night-from transition-opacity duration-600 motion-reduce:transition-none"
        style={{ opacity: day ? 0 : 1 }}
      />
      {/* PLACEHOLDER (Decision 5): day colours are temporary, the owner will revise them */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -bottom-(--seq-bg-extend,0px) bg-linear-to-b from-hero-day-to from-30% to-white transition-opacity duration-600 motion-reduce:transition-none"
        style={{ opacity: day ? 1 : 0 }}
      />
      {/* z-1: the cards spilling out of the folder paint above #belief's teal blob, as their landed links do
          (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md) */}
      <div
        ref={refs.scene}
        className="sticky top-(--seq-top) z-1 isolate h-[calc(max(100dvh,360px)-var(--seq-top,0px))] overflow-x-clip"
      >
        <Introduction
          headlineRef={refs.headline}
          descriptionRef={refs.description}
          headlineX={seq.headlineX}
          typed={typed}
          caretVisible={caretVisible}
          descriptionVisible={descriptionVisible}
        />
        <DividerLine divider={seq.divider} reduced={reduced} shown={descriptionVisible} />
        <FolderAssembly layer="cards" assembly={seq.assembly} spill={seq.spill} />
        <PortfolioWord wordRef={refs.word} word={seq.word} />
        <FolderAssembly layer="cloud" assembly={seq.assembly} spill={seq.spill} />
        <h2 className="sr-only">Portfolio</h2>
      </div>
    </section>
  );
}
