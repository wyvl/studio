import { useEffect, useRef, useState, type RefObject } from "react";
import {
  animate, useMotionTemplate, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue,
} from "motion/react";
import { clamp } from "../utils/choreographyMath";
import { assemblyAt, fitScene, headlineAt, wordAt, type SceneGeom, type WordFrame } from "../utils/introSequence";
import {
  beliefSlots, cardSpillAt, cardT, spillProgress, type BeliefSlot, type CardSpill, type SpillGeom,
} from "../utils/folderSpill";
import { COMPANION, REDUCED_CROSSFADE_MS, SEQ_FIT, SEQ_K, WORD, WORD_FONT } from "../data/scroll";
import { FOLDER, FOLDER_CARDS, FOLDER_OPEN, SPILL, type FolderCardId } from "../data/folder";
import { SOUND } from "../data/sound";
import { playSound } from "../utils/sound";
import { onHeroSettled } from "../utils/heroSettled";

const RISE_REARM = 0.05;   // pp below K3 that re-arms the folder-rise sound

export type SequenceRefs = {
  runway: RefObject<HTMLElement | null>;          // the tall section (#intro); carries --seq-top / --seq-word-size
  scene: RefObject<HTMLDivElement | null>;        // the sticky, viewport-high scene
  headline: RefObject<HTMLHeadingElement | null>;
  description: RefObject<HTMLParagraphElement | null>;
  word: RefObject<HTMLSpanElement | null>;        // the sharp span (measured; unaffected by transforms)
  // "I believe" (PortfolioPage): the section and its copy box, where the spilled cards land
  belief?: RefObject<HTMLElement | null>;
  beliefCopy?: RefObject<HTMLElement | null>;
};

export type BeliefSlots = Record<FolderCardId, BeliefSlot>;
// One card's spill state: t is its own progress (1 = landed; the link takes over)
export type SpillFrame = Record<FolderCardId, CardSpill & { t: number }>;

type Track = { runwayDocTop: number; travel: number };

export type PortfolioSequence = {
  pp: MotionValue<number>;
  // pp for a scroll position, computed directly: a scrollY listener elsewhere can run before `pp` has updated
  ppAt: (scrollY: number) => number;
  // the dock's Projects target: where the folder's centre reaches the middle of the viewport and the flap opens
  // (before the spill geometry is measured: K5, the unpin); null until measured
  folderScrollY: () => number | null;
  // the folder opening (yOpen) → every card landed in "I believe" (y1), in scrollY; null until measured
  spillRange: () => { yOpen: number; y1: number } | null;
  scene: MotionValue<SceneGeom | null>;
  finish: boolean;
  headlineX: MotionValue<number>;
  divider: {
    L: MotionValue<number>;
    lineY: MotionValue<number>;
    lineScale: MotionValue<number>;
    dotX: MotionValue<number>;
    dotOpacity: MotionValue<number>;
    visibility: MotionValue<string>;
  };
  word: {
    transform: MotionValue<string>;
    opacity: MotionValue<number>;
    softOpacity: MotionValue<number>;
    sharpOpacity: MotionValue<number>;
    softVisibility: MotionValue<string>;
  };
  assembly: { transform: MotionValue<string>; opacity: MotionValue<number> };
  // after K5 (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md)
  spill: {
    sp: MotionValue<number>;
    frame: MotionValue<SpillFrame | null>;   // null until the belief geometry is measured
    reduced: MotionValue<boolean>;
    rspill: MotionValue<number>;             // reduced motion: 0 = cards in the folder, 1 = links shown
    open: MotionValue<number>;               // the cloud tipping open (FOLDER_OPEN), animated 0 shut ↔ 1 open; 0 in reduced motion
  };
  slots: BeliefSlots | null;
};

const REST_WORD: WordFrame = { x: 0, y: 0, scale: 1, rotate: 0, skewX: 0, scaleY: 1, opacity: 0, soft: 0, sharp: 0 };

// The intro → portfolio scene (docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md): the only scroll →
// motion mapping for it. Geometry is measured on resize / font load into a motion value; every output is a pure
// function of (pp, geometry), so scrolling back retraces K5 → K0. Nothing re-renders on scroll except `finish`.
export default function usePortfolioSequence(refs: SequenceRefs, reduced: boolean): PortfolioSequence {
  const { scrollY } = useScroll();
  const scene = useMotionValue<SceneGeom | null>(null);
  const track = useMotionValue<Track | null>(null);
  const reducedMV = useMotionValue(reduced);
  const rfade = useMotionValue(1);   // reduced motion: the crossfade at the K1 snap
  const [finish, setFinish] = useState(false);
  const spillGeom = useMotionValue<SpillGeom | null>(null);
  const slotsMV = useMotionValue<BeliefSlots | null>(null);
  const rspill = useMotionValue(0);
  const [slots, setSlots] = useState<BeliefSlots | null>(null);

  useEffect(() => {
    reducedMV.set(reduced);
  }, [reduced, reducedMV]);

  const [ppAt] = useState(() => (sy: number): number => {
    const t = track.get();
    const sg = scene.get();
    if (!t || !sg || t.travel <= 0) return 0;
    return clamp((sy - (t.runwayDocTop - sg.seqTop)) / t.travel);
  });
  const [folderScrollY] = useState(() => (): number | null => {
    const g = spillGeom.get();
    if (g) return Math.ceil(g.yOpen);   // ceil: land on (not 1px short of) the open trigger
    const t = track.get();
    const sg = scene.get();
    return t && sg ? t.runwayDocTop - sg.seqTop + t.travel : null;
  });
  const [spillRange] = useState(() => (): { yOpen: number; y1: number } | null => {
    const g = spillGeom.get();
    return g ? { yOpen: Math.ceil(g.yOpen), y1: Math.ceil(g.y1) } : null;
  });
  const pp = useTransform(() => ppAt(scrollY.get()));
  // what the scene shows: reduced motion has two states, K0 and K5, switching at K1
  const ppShown = useTransform(() => (reducedMV.get() ? (pp.get() >= SEQ_K.k1 ? 1 : 0) : pp.get()));

  useEffect(() => {
    const { runway, scene: sceneRef, headline, description, word, belief, beliefCopy } = refs;
    const measure = () => {
      const rw = runway.current;
      const sc = sceneRef.current;
      const hl = headline.current;
      const ds = description.current;
      const wd = word.current;
      if (!rw || !sc || !hl || !ds || !wd) return;
      const vw = document.documentElement.clientWidth;
      const phone = vw <= COMPANION.phoneMax;
      const desk = vw >= SEQ_FIT.deskMin;
      const s = parseFloat(getComputedStyle(rw).getPropertyValue("--hero-s")) || 1;
      const prevTop = parseFloat(rw.style.getPropertyValue("--seq-top")) || 0;
      // the pinned box is max(100dvh, 360px) tall; the scene is that minus --seq-top
      const vh = Math.min(sc.clientHeight + prevTop, window.innerHeight);

      rw.style.setProperty("--seq-word-size", `${Math.round((WORD.endFontPx * vw) / SEQ_FIT.frameWidth)}px`);
      const sr = sc.getBoundingClientRect();
      const hr = hl.getBoundingClientRect();
      const dr = ds.getBoundingClientRect();
      const headlineTop = hr.top - sr.top;
      const seqTop = phone ? 0 : Math.max(0, Math.round(SEQ_FIT.pinTop * vh - headlineTop));
      rw.style.setProperty("--seq-top", `${seqTop}px`);

      const sg = fitScene({
        vw,
        vh,
        seqTop,
        s,
        phone,
        desk,
        headlineTop,
        // the headline's untransformed left: its column's left (the shift is a transform on the h1 only)
        headlineLeft: (hl.parentElement ?? hl).getBoundingClientRect().left - sr.left,
        desc: {
          left: dr.left - sr.left,
          right: dr.right - sr.left,
          top: dr.top - sr.top,
          bottom: dr.bottom - sr.top,
          lineH: parseFloat(getComputedStyle(ds).lineHeight) || 21.6,
        },
        W: wd.offsetWidth,
      });
      rw.style.setProperty("--seq-after", `${sg.after}px`);
      // reading the heights after writing --seq-top lays out with the new value
      const runwayDocTop = rw.getBoundingClientRect().top + window.scrollY;
      const travel = rw.offsetHeight - sc.offsetHeight;
      track.set({ runwayDocTop, travel });
      scene.set(sg);
      setFinish(pp.get() > 0);

      // the spill: from the unpin (pp = 1) to the belief copy's centre at SPILL.landAt of the viewport
      const be = belief?.current;
      const cp = beliefCopy?.current;
      if (!be || !cp) return;
      const br = be.getBoundingClientRect();
      const cr = cp.getBoundingClientRect();
      // the intro's background gradient runs on to the bottom of "I believe" (owner, 2026-11-30)
      const beliefBottom = br.bottom + window.scrollY;
      rw.style.setProperty("--seq-bg-extend", `${Math.max(0, Math.round(beliefBottom - (runwayDocTop + rw.offsetHeight)))}px`);
      // after the unpin the scene scrolls 1:1 with the page: the folder centre's viewport y at scroll Y ≥ yUnpin is
      // folderCentreVp − (Y − yUnpin); the flap opens where that is FOLDER_OPEN.centreAt of the viewport
      const yUnpin = runwayDocTop - sg.seqTop + travel;
      const folderCentreVp = sg.seqTop + sg.C.y + FOLDER.dy * sg.ka;
      const yOpen = Math.max(yUnpin, yUnpin + folderCentreVp - FOLDER_OPEN.centreAt * vh);
      const y0 = yOpen + FOLDER_OPEN.leadVh * vh;
      const copyCentre = cr.top + window.scrollY + cr.height / 2;
      spillGeom.set({
        yOpen,
        y0,
        y1: Math.max(y0 + SPILL.minTravelVh * vh, copyCentre - SPILL.landAt * vh),
        sceneTop: runwayDocTop + rw.offsetHeight - sc.offsetHeight,
        sceneLeft: sr.left + window.scrollX,
        section: { left: br.left + window.scrollX, top: br.top + window.scrollY },
      });
      const next = beliefSlots({
        section: { width: br.width, height: br.height },
        copy: { left: cr.left - br.left, top: cr.top - br.top, right: cr.right - br.left, bottom: cr.bottom - br.top },
        desk,
      });
      const prev = slotsMV.get();
      if (!prev || JSON.stringify(prev) !== JSON.stringify(next)) {
        slotsMV.set(next);
        setSlots(next);
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (runway.current) observer.observe(runway.current);
    if (sceneRef.current) observer.observe(sceneRef.current);
    if (belief?.current) observer.observe(belief.current);
    if (beliefCopy?.current) observer.observe(beliefCopy.current);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    let alive = true;
    document.fonts.ready.then(() => alive && measure());

    // Outfit, subset to the word's glyphs, only; removed on unmount (like usePageChrome). Requested once the
    // hero is on screen (utils/heroSettled.ts): the word is further down, and the font's two Google origins would
    // otherwise compete with the hero's first screen on a slow connection.
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = WORD_FONT.href;
    const cancelFont = onHeroSettled(() => document.head.appendChild(link));
    link.addEventListener("load", () => {
      document.fonts.load(`${WORD.weight} 100px ${WORD_FONT.family}`, WORD.text).then(
        () => alive && measure(),
        () => {},   // the Inter fallback is measured like any other font
      );
    });

    return () => {
      alive = false;
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      cancelFont();
      link.remove();
    };
  }, [refs, scene, track, pp, spillGeom, slotsMV]);

  useMotionValueEvent(pp, "change", (v) => setFinish(v > 0));

  // reduced motion: crossfade at each K1 crossing
  const snapRef = useRef(false);
  useMotionValueEvent(pp, "change", (v) => {
    if (!reducedMV.get()) return;
    const snapped = v >= SEQ_K.k1;
    if (snapped === snapRef.current) return;
    snapRef.current = snapped;
    animate(rfade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
  });

  // after K5: each card's own progress and transform, from the live scroll (pure in (scrollY, geometry))
  const sp = useTransform(() => {
    const g = spillGeom.get();
    return g ? spillProgress(scrollY.get(), g) : 0;
  });
  const spillFrame = useTransform((): SpillFrame | null => {
    const g = spillGeom.get();
    const sg = scene.get();
    const sl = slotsMV.get();
    const v = sp.get();
    if (!g || !sg || !sl) return null;
    const out = {} as SpillFrame;
    FOLDER_CARDS.forEach((c, i) => {
      const t = cardT(v, i);
      out[c.id] = { t, ...cardSpillAt(t, c, sl[c.id], sg, g) };
    });
    return out;
  });
  // the cloud tipping open (FOLDER_OPEN): a timed transition, played once the folder's centre reaches the middle of
  // the viewport (scrollY ≥ yOpen) and played back when scrolling returns above it
  const open = useMotionValue(0);
  const openRef = useRef(false);
  const openAnim = useRef<ReturnType<typeof animate> | null>(null);
  const isOpen = useTransform(() => {
    const y = scrollY.get();   // read first, always: a computed transform subscribes only to what it reads
    const g = spillGeom.get();
    return g ? y >= g.yOpen : false;
  });
  useMotionValueEvent(isOpen, "change", (opened) => {
    if (opened === openRef.current) return;
    openRef.current = opened;
    openAnim.current?.stop();
    if (reducedMV.get()) open.set(0);
    else {
      openAnim.current = animate(open, opened ? 1 : 0, { duration: FOLDER_OPEN.duration, ease: FOLDER_OPEN.ease });
      if (opened) playSound("folderOpen");   // the open only; the close is silent
    }
  });
  // the folder rising into the scene (pp crossing K3 going down): slide-in.mp3, once per crossing; re-armed below K3
  const riseArmed = useRef(true);
  useMotionValueEvent(pp, "change", (v) => {
    if (v < SEQ_K.k3 - RISE_REARM) riseArmed.current = true;
    else if (v >= SEQ_K.k3 && riseArmed.current) {
      riseArmed.current = false;
      if (!reducedMV.get()) playSound("slideIn");
    }
  });
  // each spilled card landing in its slot (its progress reaching 1 going down): card-land, once per landing;
  // re-armed when it lifts off again (scrolling back up)
  const landedRef = useRef<boolean[]>(FOLDER_CARDS.map(() => false));
  useMotionValueEvent(sp, "change", (v) => {
    FOLDER_CARDS.forEach((_, i) => {
      const landed = cardT(v, i) >= 1;
      if (landed === landedRef.current[i]) return;
      landedRef.current[i] = landed;
      if (landed && !reducedMV.get()) playSound("cardLand", { rate: SOUND.cardLandRates[i % SOUND.cardLandRates.length] });
    });
  });
  // reduced motion: no fall; the folder cards and the landed links crossfade at SPILL.reducedAt (and back)
  const spilledRef = useRef(false);
  useMotionValueEvent(sp, "change", (v) => {
    const spilled = v >= SPILL.reducedAt;
    if (spilled === spilledRef.current) return;
    spilledRef.current = spilled;
    if (reducedMV.get()) animate(rspill, spilled ? 1 : 0, { duration: SPILL.reducedFadeMs / 1000, ease: "easeOut" });
    else rspill.set(spilled ? 1 : 0);
  });

  const headlineX = useTransform(() => {
    const sg = scene.get();
    if (!sg) return 0;
    return reducedMV.get() ? -sg.shift : headlineAt(ppShown.get(), sg).x;
  });

  const lineScale = useTransform(() => {
    const sg = scene.get();
    if (!sg) return 0;
    return reducedMV.get() ? 1 : headlineAt(ppShown.get(), sg).lineScale;
  });

  const wordFrame = useTransform((): WordFrame => {
    const sg = scene.get();
    return sg ? wordAt(ppShown.get(), sg) : REST_WORD;
  });
  const wx = useTransform(wordFrame, (f) => f.x);
  const wy = useTransform(wordFrame, (f) => f.y);
  const ws = useTransform(wordFrame, (f) => f.scale);
  const wr = useTransform(wordFrame, (f) => f.rotate);
  const wk = useTransform(wordFrame, (f) => f.skewX);
  const wsy = useTransform(wordFrame, (f) => f.scaleY);
  // one string: motion's shorthand order (scale → rotate → skew) would compose a different matrix
  const wordTransform = useMotionTemplate`translate(${wx}px, ${wy}px) scale(${ws}) rotate(${wr}deg) skewX(${wk}deg) scaleY(${wsy})`;

  const ax = useTransform(() => scene.get()?.C.x ?? 0);
  const ay = useTransform(() => {
    const sg = scene.get();
    return sg ? sg.C.y + assemblyAt(ppShown.get(), sg) : 0;
  });
  const ak = useTransform(() => scene.get()?.ka ?? 1);

  const out = {
    headlineX,
    divider: {
      L: useTransform(() => scene.get()?.line.L ?? 0),
      lineY: useTransform(() => scene.get()?.line.y ?? 0),
      lineScale,
      dotX: useTransform(() => (scene.get()?.line.L ?? 0) * lineScale.get()),
      // the dot appears as the line starts to grow (there is no dot in Figma `introduction`)
      dotOpacity: useTransform(lineScale, (v) => clamp(v * 8)),
      visibility: useTransform((): string => (scene.get()?.line.visible ? "visible" : "hidden")),
    },
    word: {
      transform: wordTransform,
      opacity: useTransform(() => wordFrame.get().opacity * (reducedMV.get() ? rfade.get() : 1)),
      softOpacity: useTransform(wordFrame, (f) => f.soft),
      sharpOpacity: useTransform(wordFrame, (f) => f.sharp),
      softVisibility: useTransform(wordFrame, (f): string => (f.soft > 0 ? "visible" : "hidden")),
    },
    assembly: {
      transform: useMotionTemplate`translate(${ax}px, ${ay}px) scale(${ak})`,
      opacity: useTransform(() => (reducedMV.get() ? rfade.get() : 1)),
    },
    spill: { sp, frame: spillFrame, reduced: reducedMV, rspill, open },
  };
  // stable identity, so children can depend on these objects
  const stable = useRef(out);
  return { ...stable.current, pp, ppAt, folderScrollY, spillRange, scene, finish, slots };
}
