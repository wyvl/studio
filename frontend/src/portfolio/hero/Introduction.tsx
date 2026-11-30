import type { ReactNode, RefObject } from "react";
import { motion, type MotionValue } from "motion/react";
import { cx } from "../../shared/site/components/cx";
import Text from "../../shared/site/components/Text";
import { DESCRIPTION_FADE, INTRO_COPY, type IntroRun, type IntroRunStyle } from "../data/scroll";

type IntroductionProps = {
  headlineRef: RefObject<HTMLHeadingElement | null>;
  descriptionRef: RefObject<HTMLParagraphElement | null>;
  headlineX: MotionValue<number>;   // the intro → portfolio shift (x only, the headline only)
  typed: number;
  caretVisible: boolean;
  descriptionVisible: boolean;
};

// Figma `introduction` type runs (Inter): fixed px from 1024px up. Below that, the mobile portfolio header's type
// (Text `hello` / `heroName`: 28px "Hello, I'm", 32px name with a bold first name).
const RUN_CLASS: Record<IntroRunStyle, string> = {
  hello: "text-[36px] leading-none font-normal tracking-[0.0022em] max-desk:text-[28px] max-desk:leading-[1.2] max-desk:tracking-normal",
  first: "text-[48px] leading-[1.06] font-semibold tracking-[0.16em] max-desk:text-[32px] max-desk:leading-[1.2] max-desk:font-bold",
  last: "text-[48px] leading-[1.06] font-light tracking-[0.16em] max-desk:text-[32px] max-desk:leading-[1.2]",
};

// The headline's runs split into lines at each break.
const LINES = INTRO_COPY.runs.reduce<{ text: string; style: IntroRunStyle }[][]>(
  (lines, run: IntroRun) => {
    if ("break" in run) lines.push([]);
    else lines[lines.length - 1].push(run);
    return lines;
  },
  [[]],
);
const LENGTH = LINES.flat().reduce((n, run) => n + run.text.length, 0);

// The headline with only the first `count` characters; the caret follows the last typed one.
function renderLines(count: number, caret?: ReactNode): ReactNode {
  let left = count;
  let caretPlaced = false;
  return LINES.map((line, i) => {
    const runs = line.map((run, j) => {
      const text = run.text.slice(0, Math.max(0, left));
      left -= run.text.length;
      return (
        <span key={j} className={RUN_CLASS[run.style]}>
          {text}
        </span>
      );
    });
    // the caret sits on the line being typed (the last line with any text, or the first)
    const lineEnd = LINES.slice(0, i + 1).flat().reduce((n, run) => n + run.text.length, 0);
    const here = caret && !caretPlaced && (count <= lineEnd || i === LINES.length - 1);
    if (here) caretPlaced = true;
    return (
      <span key={i} className={cx("block whitespace-pre", i > 0 && "max-desk:mt-0.5")}>
        {runs}
        {here && caret}
      </span>
    );
  });
}

// The introduction's content (Figma `introduction`): "Hello, I'm Vivian Lee" types out (useTypewriter, owned by
// IntroToPortfolio), then the description fades in. It sits in the intro → portfolio scene (IntroToPortfolio), which
// pins it and owns the backgrounds. ≥1024px it is placed against the centred hero stage (--hero-s, set by HeroStage
// on RedesignTop's wrapper); below that it is a plain column.
export default function Introduction({
  headlineRef, descriptionRef, headlineX, typed, caretVisible, descriptionVisible,
}: IntroductionProps) {

  const caret = (
    <span
      className={cx(
        "intro-caret ml-[0.06em] inline-block h-[1em] w-[2px] align-[-0.12em] transition-opacity duration-300",
        "bg-white/87",   // white in both themes (owner, 2026-11-29)
      )}
      style={{ opacity: caretVisible ? 1 : 0 }}
    />
  );

  return (
    <div
      className={cx(
        "relative z-10 font-sans",
        "desk:absolute desk:top-[calc(var(--hero-s,1)*33px)] desk:left-[calc(50%-var(--hero-s,1)*191.5px)]",
        "intro-column max-desk:mx-auto max-desk:max-w-[600px] max-desk:pb-[56px]",
      )}
    >
      <motion.h1
        ref={headlineRef}
        id="intro-heading"
        className={cx("m-0 font-normal", "text-white/87")}
        style={{ x: headlineX }}
      >
        <span className="sr-only">{INTRO_COPY.headline}</span>
        <span aria-hidden className="relative block">
          {/* invisible full text: reserves the size, so typing never reflows */}
          <span className="invisible block">{renderLines(LENGTH)}</span>
          <span className="absolute inset-0 block">{renderLines(typed, caret)}</span>
        </span>
      </motion.h1>
      {/* below 1024px: the mobile header's "DESIGN + ENGINEERING" line (its 30px / 12px spacing), shown with the description */}
      <motion.div
        aria-hidden
        className="hidden max-desk:mt-[30px] max-desk:mb-3 max-desk:block"
        initial={false}
        animate={{ opacity: descriptionVisible ? 1 : 0 }}
        transition={DESCRIPTION_FADE}
      >
        <Text variant="heroTagline">DESIGN + ENGINEERING</Text>
      </motion.div>
      <motion.p
        ref={descriptionRef}
        className={cx(
          "m-0 mt-[calc(var(--hero-s,1)*26px)] max-w-[422px] text-[18px] leading-[1.2] tracking-normal max-desk:mt-0 max-desk:max-w-[340px] max-desk:text-[15px] max-desk:leading-[1.25]",
          "text-[#D3F2FE]/87",
        )}
        initial={false}
        animate={{ opacity: descriptionVisible ? 1 : 0 }}
        transition={DESCRIPTION_FADE}
      >
        {INTRO_COPY.description[0]} <br className="max-desk:hidden" />
        {INTRO_COPY.description[1]}
      </motion.p>
    </div>
  );
}
