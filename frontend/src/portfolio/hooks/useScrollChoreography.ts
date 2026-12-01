import { useEffect, useRef, useState, type RefObject } from "react";
import { animate, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { STAGE } from "../data/hero";
import {
  COMPANION, PHASE, POINTER, REDUCED_CROSSFADE_MS, SEQ_COMPANION, SEQ_K, SPIRIT_REST,
} from "../data/scroll";
import {
  angleFromDir, angleTo, arc, centre, clamp, companionAt, easeInOut, guideBox, lerp, lerpAngle, nudgePointer,
  onScreen, pointerBoxAt, progress, type Box, type Geom, type Point, type SceneGeom,
} from "../utils/choreographyMath";
import {
  activeSectionIdx, CHASE_Y_SHARE, choreograph, curveDuration, measureSections, moveStartFor, pickSectionSpot,
  type DocRect, type Frame, type SectionSpan,
} from "../utils/companionPath";


export type SpiritScroll = {
  shift: { x: MotionValue<number>; y: MotionValue<number> };
  boxScale: MotionValue<number>;
  parallaxWeight: MotionValue<number>;
  depthWeight: MotionValue<number>;
  visibility: MotionValue<string>;
  opacity: MotionValue<number>;
};

export type PointerBox = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  size: MotionValue<number>;
  rotate: MotionValue<number>;
  opacity: MotionValue<number>;
};


const px = (el: Element, prop: string) => parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0;

// The intro → portfolio sequence (usePortfolioSequence): it owns the companion while #intro is the active section.
export type SequenceLink = {
  pp: MotionValue<number>;
  ppAt: (scrollY: number) => number;
  scene: MotionValue<SceneGeom | null>;
};

// the pointer's box relative to the companion's centre, so it stays attached while the companion lags its target
type SeqPointer = { dx: number; dy: number; size: number; rotate: number };

type Refs = {
  section: RefObject<HTMLElement | null>;
  pinned: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  dock: RefObject<HTMLElement | null>;
  host: RefObject<HTMLDivElement | null>;   // carries --safe-top/right/left
};

// The only scroll → motion mapping on /new. Outputs are motion values; nothing re-renders on scroll, except
// one boolean when reduced motion snaps between its two states.
export default function useScrollChoreography(refs: Refs, reduced: boolean, seq: SequenceLink) {
  const { scrollYProgress, scrollY } = useScroll({ target: refs.section, offset: ["start start", "end end"] });
  const geom = useMotionValue<Geom | null>(null);
  const fade = useMotionValue(1);   // reduced motion: the crossfade at each snap
  const [snapped, setSnapped] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  // the dock sits at the bottom (p >= PHASE.dock[1]); read by the sound toggle, which shares the top-left corner below 1024px
  const [docked, setDocked] = useState(false);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const sectionLayoutRef = useRef<{ sections: SectionSpan[]; rects: DocRect[] }>({ sections: [], rects: [] });
  const relTimed = useMotionValue(0);
  const dockedRef = useRef(false);
  const relAnimRef = useRef<{ stop: () => void } | null>(null);
  const curveT = useMotionValue(0);
  const posX = useMotionValue(0);
  const posY = useMotionValue(0);
  const mirrorM = useMotionValue(0);
  const mainTarget = useMotionValue<Point>({ x: 0, y: 0 });
  const sectionStateRef = useRef<{
    active: boolean;
    targetC: Point;
    targetM: number;
    anims: { stop: () => void }[];
  }>({ active: false, targetC: { x: 0, y: 0 }, targetM: 0, anims: [] });

  // Sequence ownership: the companion position it blends from on entry, and the pointer it dictates.
  const seqBlend = useMotionValue(1);
  const seqPointer = useMotionValue<SeqPointer | null>(null);
  const seqStateRef = useRef<{ owns: boolean; from: { c: Point; m: number; rotate: number }; anim: { stop: () => void } | null }>(
    { owns: false, from: { c: { x: 0, y: 0 }, m: 0, rotate: SEQ_COMPANION.restRotate }, anim: null },
  );
  const lastRotateRef = useRef<number>(SEQ_COMPANION.restRotate);
  // where the companion was last drawn (any mode), so every hand-off starts from what is on screen
  const lastShownRef = useRef<{ c: Point; m: number }>({ c: { x: 0, y: 0 }, m: 0 });
  // the sequence's chase target, so an unchanged target doesn't restart the springs
  const chaseRef = useRef<{ x: number; y: number; m: number } | null>(null);
  // section mode → hero runway: curve from where the companion was onto the runway's (scroll-driven) path
  const handoff = useMotionValue(1);
  const handoffRef = useRef<{ from: { c: Point; m: number }; anim: { stop: () => void } | null }>(
    { from: { c: { x: 0, y: 0 }, m: 0 }, anim: null },
  );

  const stopHandoff = () => {
    handoffRef.current.anim?.stop();
    handoffRef.current.anim = null;
    handoff.set(1);
  };

  const leaveSequence = () => {
    const ss = seqStateRef.current;
    if (!ss.owns) return;
    ss.owns = false;
    ss.anim?.stop();
    ss.anim = null;
    seqPointer.set(null);
  };

  // While #intro is active, the companion follows companionAt(pp). On entry it curves in from wherever it was
  // (curveDuration; instant on the first measure and under reduced motion), then chases the scrubbed target with
  // springs, so a jumpy scroll (mouse-wheel steps) never makes it jump: it trails by 0.5–1.3 s.
  const followSequence = (snap: boolean, g: Geom, sg: SceneGeom) => {
    const ss = seqStateRef.current;
    const st = sectionStateRef.current;
    const raw = seq.ppAt(scrollY.get());
    const instant = snap || reducedRef.current;
    const pp = reducedRef.current ? (raw >= SEQ_K.k1 ? 1 : 0) : raw;
    const target = companionAt(pp, sg, g);
    if (!ss.owns) {
      ss.owns = true;
      stopSectionAnims();
      ss.from = { c: { x: posX.get(), y: posY.get() }, m: mirrorM.get(), rotate: lastRotateRef.current };
      ss.anim?.stop();
      setIntroReady(true);
      if (instant) {
        seqBlend.set(1);
      } else {
        seqBlend.set(0);
        const dist = Math.hypot(target.c.x - ss.from.c.x, target.c.y - ss.from.c.y);
        ss.anim = animate(seqBlend, 1, {
          duration: curveDuration(dist, g),
          ease: "easeInOut",
          onUpdate: () => syncRef.current(false),
        });
      }
    }
    const t = seqBlend.get();
    if (t < 1) {
      place(arc(g, guideBox(g), ss.from.c, target.c, easeInOut(t)), lerp(ss.from.m, target.m, t));
    } else if (instant) {
      place(target.c, target.m);
    } else {
      chase(g, target.c, target.m);
    }
    seqPointer.set({
      dx: target.pointer.x - target.c.x,
      dy: target.pointer.y - target.c.y,
      size: target.pointer.size,
      rotate: lerpAngle(ss.from.rotate, target.pointer.rotate, t),
    });
    st.targetC = target.c;
    st.targetM = target.m;
  };

  const stopSectionAnims = () => {
    for (const a of sectionStateRef.current.anims) a.stop();
    sectionStateRef.current.anims = [];
    chaseRef.current = null;
  };

  const place = (c: Point, m: number) => {
    stopSectionAnims();
    posX.set(c.x);
    posY.set(c.y);
    mirrorM.set(m);
  };

  // Spring toward a moving target, keeping the current velocity on every retarget (no kinks, no jumps).
  const chase = (g: Geom, c: Point, m: number) => {
    const prev = chaseRef.current;
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5 && Math.abs(prev.m - m) < 0.001) return;
    const sec = curveDuration(Math.hypot(c.x - posX.get(), c.y - posY.get()), g);
    stopSectionAnims();
    const spring = (visualDuration: number) => ({ type: "spring" as const, visualDuration, bounce: 0 });
    sectionStateRef.current.anims = [
      animate(posX, c.x, spring(sec)),
      animate(posY, c.y, spring(sec * CHASE_Y_SHARE)),
      animate(mirrorM, m, spring(sec)),
    ];
    chaseRef.current = { x: c.x, y: c.y, m };
  };

  const animateToSpot = (g: Geom, guide: Box, targetC: Point, targetM: number, snap: boolean) => {
    const st = sectionStateRef.current;
    const startC = { x: posX.get(), y: posY.get() };
    const startM = mirrorM.get();
    st.targetC = targetC;
    st.targetM = targetM;
    stopSectionAnims();
    if (snap || reducedRef.current) {
      place(targetC, targetM);
      return;
    }
    const dx = targetC.x - startC.x;
    const dy = targetC.y - startC.y;
    const dist = Math.hypot(dx, dy) || 1;
    const bulge = 0.28 * dist;
    const nx = dy / dist;
    const ny = -dx / dist;
    const sign = ny <= 0 ? 1 : -1;
    const minX = COMPANION.gutter + g.safe.left + guide.w / 2;
    const maxX = g.vw - COMPANION.gutter - g.safe.right - guide.w / 2;
    const minY = COMPANION.gutter + g.safe.top + guide.h / 2;
    const maxY = g.vh - g.dockBottom - g.dockH - COMPANION.gutter - guide.h / 2;
    const ctrlC = {
      x: clamp((startC.x + targetC.x) / 2 + nx * bulge * sign, minX, maxX),
      y: clamp((startC.y + targetC.y) / 2 + ny * bulge * sign, minY, maxY),
    };
    curveT.set(0);
    st.anims = [
      animate(curveT, 1, {
        duration: curveDuration(dist, g),
        ease: "easeInOut",
        onUpdate: (t) => {
          const mt = 1 - t;
          posX.set(mt * mt * startC.x + 2 * mt * t * ctrlC.x + t * t * targetC.x);
          posY.set(mt * mt * startC.y + 2 * mt * t * ctrlC.y + t * t * targetC.y);
          mirrorM.set(lerp(startM, targetM, t));
        },
      }),
    ];
  };

  // The runway frame's companion, or (mid hand-off) a curve from where it was onto that frame's position.
  const handoffAt = (g: Geom, fr: Frame): { c: Point; m: number } => {
    const h = handoff.get();
    if (h >= 1) return { c: fr.c, m: fr.m };
    const { from } = handoffRef.current;
    return { c: arc(g, fr.guide, from.c, fr.c, easeInOut(h)), m: lerp(from.m, fr.m, h) };
  };

  const syncSectionPosition = (snap: boolean) => {
    const g = geom.get();
    if (!g) return;
    const p = scrollYProgress.get();
    const st = sectionStateRef.current;

    if (p < 1) {
      leaveSequence();
      const fr = choreograph(reducedRef.current ? (snapped ? 1 : 0) : p, g, reducedRef.current ? 0 : relTimed.get());
      if (st.active) {
        stopSectionAnims();
        st.active = false;
        setIntroReady(false);
        // scrolled back into the hero runway: curve from where the companion is onto the runway's path
        const from = lastShownRef.current;
        const dist = Math.hypot(fr.c.x - from.c.x, fr.c.y - from.c.y);
        handoffRef.current.anim?.stop();
        if (!snap && !reducedRef.current && dist > 1) {
          handoffRef.current.from = { c: { ...from.c }, m: from.m };
          handoff.set(0);
          handoffRef.current.anim = animate(handoff, 1, { duration: curveDuration(dist, g), ease: "easeInOut" });
        } else {
          handoff.set(1);
        }
      }
      const shown = handoffAt(g, fr);
      posX.set(shown.c.x);
      posY.set(shown.c.y);
      mirrorM.set(shown.m);
      return;
    }

    const guide = guideBox(g);
    const guideM = guide.x + guide.w / 2 > g.vw / 2 ? 1 : 0;

    if (!st.active) {
      st.active = true;
      if (snap) {
        st.targetC = centre(guide);
        st.targetM = guideM;
        posX.set(st.targetC.x);
        posY.set(st.targetC.y);
        mirrorM.set(st.targetM);
      } else {
        // carry on from what is on screen (the runway frame, or a hand-off still in flight)
        stopHandoff();
        const { c, m } = lastShownRef.current;
        place(c, m);
        st.targetC = { ...c };
        st.targetM = m;
      }
    }

    const { sections, rects } = sectionLayoutRef.current;
    const sg = seq.scene.get();
    const activeIdx = sections.length > 0 ? activeSectionIdx(scrollY.get(), g.vh, sections) : -1;
    // #top is index 0: while it still owns the viewport middle, curve back to the hero's settled guideBox
    if (activeIdx === 0) {
      leaveSequence();
      const targetC = centre(guide);
      if (Math.hypot(targetC.x - st.targetC.x, targetC.y - st.targetC.y) > 1 || guideM !== st.targetM) {
        animateToSpot(g, guide, targetC, guideM, snap);
      }
      return;
    }
    if (sg && activeIdx === 1) {
      followSequence(snap, g, sg);
      return;
    }
    const justLeftSeq = seqStateRef.current.owns;
    leaveSequence();

    const picked = pickSectionSpot(scrollY.get(), g, guide, guideM, st.targetC, st.targetM, sections, rects, justLeftSeq);
    mainTarget.set(picked.mainTarget);

    const moved = Math.hypot(picked.c.x - st.targetC.x, picked.c.y - st.targetC.y) > 1 || picked.m !== st.targetM;
    if (moved) {
      animateToSpot(g, guide, picked.c, picked.m, snap);
      if (snap || reducedRef.current) setIntroReady(true);
    } else if (snap) {
      place(st.targetC, st.targetM);
      setIntroReady(true);
    } else if (st.anims.length === 0) {
      setIntroReady(true);
    }
  };

  const syncRef = useRef(syncSectionPosition);
  syncRef.current = syncSectionPosition;

  useEffect(() => {
    const { section, pinned, stage, dock, host } = refs;
    const measure = () => {
      const pin = pinned.current;
      const stg = stage.current;
      const dk = dock.current;
      const hst = host.current;
      if (!pin || !stg || !dk || !hst || !section.current) return;
      const pinRect = pin.getBoundingClientRect();
      const stageRect = stg.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const isInitial = !geom.get();
      geom.set({
        vh: Math.min(pin.clientHeight, window.innerHeight),
        vw,
        stage: { left: stageRect.left - pinRect.left, top: stageRect.top - pinRect.top },
        s: stageRect.width / STAGE.width,
        dockTop: dk.offsetTop,
        dockH: dk.offsetHeight,
        dockBottom: px(dk, "--dock-bottom"),
        safe: { top: px(hst, "--safe-top"), right: px(hst, "--safe-right"), left: px(hst, "--safe-left") },
        phone: vw <= COMPANION.phoneMax,
      });
      sectionLayoutRef.current = measureSections();
      syncRef.current(isInitial);
    };
    measure();
    const seqState = seqStateRef.current;
    const handoffState = handoffRef.current;
    // the stage's size changes only through its transform scale, which no ResizeObserver sees
    const observer = new ResizeObserver(measure);
    if (refs.pinned.current) observer.observe(refs.pinned.current);
    const work = document.getElementById("work");
    if (work) observer.observe(work);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    let alive = true;
    document.fonts.ready.then(() => alive && measure());
    return () => {
      alive = false;
      stopSectionAnims();
      relAnimRef.current?.stop();
      seqState.anim?.stop();
      handoffState.anim?.stop();
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [refs, geom]);

  useMotionValueEvent(scrollY, "change", () => {
    syncSectionPosition(false);
  });
  // the sequence re-measured (resize, font load): re-place the companion on its new geometry
  useMotionValueEvent(seq.scene, "change", () => {
    syncSectionPosition(false);
  });
  // reduced motion: the sequence snaps K0 ↔ K5 at K1; crossfade like the hero's snap
  const seqSnapRef = useRef(false);
  useMotionValueEvent(seq.pp, "change", (v) => {
    if (!reducedRef.current) return;
    const snappedSeq = v >= SEQ_K.k1;
    if (snappedSeq === seqSnapRef.current) return;
    seqSnapRef.current = snappedSeq;
    animate(fade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
  });

  // Once the dock reaches the bottom (p >= PHASE.dock[1]), finish reaching the corner within relocateDurationSec.
  useEffect(() => {
    if (scrollYProgress.get() >= PHASE.dock[1]) {
      dockedRef.current = true;
      setDocked(true);
      relTimed.set(1);
    }
  }, [scrollYProgress, relTimed]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setDocked(v >= PHASE.dock[1]);
    if (reducedRef.current) {
      setSnapped(v >= PHASE.dock[1]);
      return;
    }
    const isDocked = v >= PHASE.dock[1];
    if (isDocked && !dockedRef.current) {
      dockedRef.current = true;
      relAnimRef.current?.stop();
      const g = geom.get();
      if (g) {
        const travel = Math.max(0, g.vh - g.dockTop - g.dockH - g.dockBottom);
        const shrinkEnd = onScreen(g, SPIRIT_REST).y + (SPIRIT_REST.height * g.s) / 2 + g.dockH / 2;
        const moveStart = moveStartFor(g, shrinkEnd, travel);
        const currentScrollRel = progress(v, [moveStart, PHASE.relocateEnd]);
        relTimed.set(Math.max(relTimed.get(), currentScrollRel));
      }
      relAnimRef.current = animate(relTimed, 1, { duration: PHASE.relocateDurationSec, ease: "linear" });
    } else if (!isDocked && dockedRef.current) {
      dockedRef.current = false;
      relAnimRef.current?.stop();
      relAnimRef.current = animate(relTimed, 0, { duration: 0.3, ease: "easeOut" });
    }
  });
  useEffect(() => {
    if (!reduced) {
      fade.set(1);
      return;
    }
    setSnapped(scrollYProgress.get() >= PHASE.dock[1]);
  }, [reduced, fade, scrollYProgress]);
  const firstSnap = useRef(true);
  useEffect(() => {
    if (firstSnap.current) {
      firstSnap.current = false;
      return;
    }
    if (!reduced) return;
    const anim = animate(fade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
    return () => anim.stop();
  }, [snapped, reduced, fade]);

  const frame = useTransform((): Frame | null => {
    const g = geom.get();
    const p = scrollYProgress.get();
    if (!g) return null;
    return choreograph(reduced ? (snapped ? 1 : 0) : p, g, reduced ? 0 : relTimed.get());
  });

  const pick = <T,>(f: (fr: Frame) => T, fallback: T) => (fr: Frame | null) => (fr ? f(fr) : fallback);

  type CompanionFrame = {
    c: Point;
    w: number;
    h: number;
    m: number;
    pointer: { x: number; y: number; size: number; rotate: number; opacity: number };
  };

  const companionFrame = useTransform((): CompanionFrame | null => {
    const fr = frame.get();
    if (!fr) return null;
    const sp = seqPointer.get();
    if (sp && scrollYProgress.get() >= 1) {
      const c = { x: posX.get(), y: posY.get() };
      const m = mirrorM.get();
      lastRotateRef.current = sp.rotate;
      lastShownRef.current = { c, m };
      return {
        c,
        w: fr.guide.w,
        h: fr.guide.h,
        m,
        pointer: { x: c.x + sp.dx, y: c.y + sp.dy, size: sp.size, rotate: sp.rotate, opacity: fr.pointer.opacity },
      };
    }
    if (scrollYProgress.get() < 1 || reducedRef.current) {
      const g = geom.get();
      const { c, m } = g && !reducedRef.current ? handoffAt(g, fr) : { c: fr.c, m: fr.m };
      lastRotateRef.current = fr.pointer.rotate;
      lastShownRef.current = { c, m };
      return {
        c,
        w: fr.w,
        h: fr.h,
        m,
        pointer: { ...fr.pointer, x: fr.pointer.x + c.x - fr.c.x, y: fr.pointer.y + c.y - fr.c.y },
      };
    }
    const c = { x: posX.get(), y: posY.get() };
    const m = mirrorM.get();
    lastShownRef.current = { c, m };
    const ptr = pointerBoxAt(c, fr.guide.w, fr.guide.h, m);
    const ptrCenter = { x: ptr.x + ptr.size / 2, y: ptr.y + ptr.size / 2 };
    const mainAngle = angleTo(ptrCenter, mainTarget.get());
    const vx = posX.getVelocity();
    const vy = posY.getVelocity();
    const speed = Math.hypot(vx, vy);
    const pointerRotate = speed > 20
      ? lerpAngle(mainAngle, angleFromDir(vx, vy), clamp((speed - 20) / 120))
      : mainAngle;
    const nudgedPtr = nudgePointer(ptr, fr.guide.w, pointerRotate);
    lastRotateRef.current = pointerRotate;

    return {
      c,
      w: fr.guide.w,
      h: fr.guide.h,
      m,
      pointer: {
        x: nudgedPtr.x,
        y: nudgedPtr.y,
        size: nudgedPtr.size,
        rotate: pointerRotate,
        opacity: fr.pointer.opacity,
      },
    };
  });

  const out = {
    dockY: useTransform(frame, pick((f) => f.dockY, 0)),
    dockOpacity: fade,
    spiritScroll: {
      shift: {
        x: useTransform(frame, pick((f) => f.spirit.shiftX, 0)),
        y: useTransform(frame, pick((f) => f.spirit.shiftY, 0)),
      },
      boxScale: useTransform(frame, pick((f) => f.spirit.boxScale, 1)),
      parallaxWeight: useTransform(frame, pick((f) => f.spirit.weight, 1)),
      depthWeight: useTransform(frame, pick((f) => f.spirit.weight, 1)),
      // mid hand-off the overlay carries the spirit, so the in-stage one doesn't pop in mid-flight
      visibility: useTransform((): string => {
        const f = frame.get();
        return !f || (f.spirit.inStage && handoff.get() >= 1) ? "visible" : "hidden";
      }),
      opacity: fade,
    } satisfies SpiritScroll,
    overlay: {
      shift: {
        x: useTransform(companionFrame, (cf) => (cf ? cf.c.x - SPIRIT_REST.width / 2 : 0)),
        y: useTransform(companionFrame, (cf) => (cf ? cf.c.y - SPIRIT_REST.height / 2 : 0)),
      },
      boxScale: useTransform(companionFrame, (cf) => (cf ? cf.w / SPIRIT_REST.width : 1)),
      parallaxWeight: useMotionValue(0),
      depthWeight: useMotionValue(0),
      visibility: useTransform((): string => {
        const f = frame.get();
        return f && (!f.spirit.inStage || handoff.get() < 1) ? "visible" : "hidden";
      }),
      opacity: fade,
    } satisfies SpiritScroll,
    pointer: {
      x: useTransform(companionFrame, (cf) => (cf ? cf.pointer.x : 0)),
      y: useTransform(companionFrame, (cf) => (cf ? cf.pointer.y : 0)),
      size: useTransform(companionFrame, (cf) => (cf ? cf.pointer.size : 0)),
      rotate: useTransform(companionFrame, (cf) => (cf ? cf.pointer.rotate : POINTER.rotate)),
      opacity: useTransform(() => (companionFrame.get()?.pointer.opacity ?? 0) * fade.get()),
    } satisfies PointerBox,
    hintOpacity: useTransform(frame, pick((f) => f.hintOpacity, 1)),
  };
  // stable identity, so children can depend on these objects
  const stable = useRef(out);
  return { ...stable.current, introReady, docked };
}
