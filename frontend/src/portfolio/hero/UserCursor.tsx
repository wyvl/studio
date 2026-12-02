import { useEffect, useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import CursorArrow from "./CursorArrow";
import useYouCursor from "../hooks/useYouCursor";
import { ARROW_HOTSPOT, ARROW_INK, YOU_CURSOR } from "../data/scroll";
import { YOU_HOVER_PILL } from "../data/cursor";

type UserCursorProps = { reduced: boolean };

const { size, label: pill } = YOU_CURSOR;
const TEXT = "font-sans text-[11px] leading-none font-normal tracking-normal whitespace-nowrap";

// Figma `navigation 2` + `Skill Group`: the visitor's own cursor, a purple arrow with a YOU pill. It replaces the
// system cursor everywhere on the portfolio (html[data-you-cursor], site.css), the hand over links included (Decision 4).
// Mounted only for a hovering fine pointer outside forced colors (useYouCursorEnabled), and shown only while the
// mouse is over the page. Over an actionable element the pill grows and reads that element's label
// (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §1, §6).
export default function UserCursor({ reduced }: UserCursorProps) {
  const { x, y, visible, hovering, label } = useYouCursor(ARROW_HOTSPOT);
  const ref = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const width = useMotionValue<number>(pill.width);
  const grow = useMotionValue(0);
  const scale = useTransform(grow, [0, 1], [1, YOU_HOVER_PILL.scale]);

  // Position and visibility are written straight to the element when they change, inside the pointermove handler,
  // instead of waiting for motion's next frame batch: the arrow paints in the same frame as the real pointer.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      el.style.transform = `translate3d(${x.get()}px, ${y.get()}px, 0)`;
    };
    const show = () => {
      el.style.opacity = String(visible.get());
    };
    place();
    show();
    const unsubs = [x.on("change", place), y.on("change", place), visible.on("change", show)];
    return () => unsubs.forEach((u) => u());
  }, [x, y, visible]);

  // the first label may not be "YOU" (the sound hint): size the pill to it before the first paint
  useLayoutEffect(() => {
    const measure = measureRef.current;
    if (!measure) return;
    measure.textContent = label.get();
    width.set(Math.max(pill.width, Math.ceil(measure.offsetWidth) + pill.padX * 2));
  }, [label, width]);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-you-cursor", "");
    return () => html.removeAttribute("data-you-cursor");
  }, []);

  useMotionValueEvent(hovering, "change", (v) => {
    if (reduced) grow.set(v);
    else animate(grow, v, { duration: YOU_HOVER_PILL.duration, ease: "easeOut" });
  });

  // The pill grows to fit the new label (never below Figma's 50px) while the text fades out, swaps and fades back in.
  useMotionValueEvent(label, "change", (text) => {
    const span = textRef.current;
    const measure = measureRef.current;
    if (!span || !measure) return;
    measure.textContent = text;
    const target = Math.max(pill.width, Math.ceil(measure.offsetWidth) + pill.padX * 2);
    if (reduced) {
      span.textContent = text;
      width.set(target);
      return;
    }
    animate(width, target, { duration: YOU_HOVER_PILL.duration, ease: "easeOut" });
    const fadeS = YOU_HOVER_PILL.textFadeMs / 1000;
    animate(span, { opacity: 0 }, { duration: fadeS }).then(() => {
      if (label.get() !== text) return;   // a newer label already took over
      span.textContent = text;
      animate(span, { opacity: 1 }, { duration: fadeS });
    });
  });

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-60 will-change-transform"
      style={{ opacity: 0, transition: reduced ? undefined : `opacity ${YOU_CURSOR.fadeMs}ms ease` }}
    >
      <CursorArrow size={size} fill={ARROW_INK.you} />
      {/* Figma's inside stroke = an inset shadow; the pill has no drop shadow */}
      <motion.div
        className={`absolute flex items-center justify-center text-white ${TEXT}`}
        style={{
          left: pill.dx,
          top: pill.dy,
          width,
          height: pill.height,
          borderRadius: pill.radius,
          background: pill.fill,
          scale,
          originX: 0,
          originY: 0,
          boxShadow: `inset 0 0 0 ${pill.stroke}px ${ARROW_INK.outline}`,
        }}
      >
        <span ref={textRef}>{label.get()}</span>
      </motion.div>
      {/* off-screen twin of the label, to measure the next label's width */}
      <span ref={measureRef} className={`invisible absolute top-0 left-0 ${TEXT}`} />
    </div>
  );
}
