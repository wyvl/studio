import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { GAME, GAME_ICONS } from "../data/game";
import { SOUND } from "../data/sound";
import { playSound } from "../utils/sound";
import {
  buildTrack, clamp01, deg, easeInOut, easeOut, jumpAt, lapPosition, lapSeconds, liftedAt, normalAt, pointAt, thetaAtU,
  visibleRange, type Pt,
} from "../utils/orbitGame";

export type GamePhase = "idle" | "playing" | "completing" | "done";

export type OrbitGameEls = {
  stage: RefObject<HTMLDivElement | null>;
  dots: RefObject<(HTMLSpanElement | null)[]>;
  icons: RefObject<(HTMLImageElement | null)[]>;
  labels: RefObject<(HTMLSpanElement | null)[]>;
};

// visible game-px x range and bottom; k: element size factor; fontKey: changes when the labels' font size does
type View = { xMin: number; xMax: number; yMax: number; k: number; fontKey: number };

// k: slot (0 = the centre, rising leftward); prevK / movedAt: the shift from the previous slot
type Dot = { k: number; prevK: number; movedAt: number; addedAt: number; from: Pt | null };

const N = GAME_ICONS.length;
const E = GAME.ellipse;
const TRACK_E = { ...E, rx: E.rx + GAME.lift, ry: E.ry + GAME.lift };
const C = GAME.completion;

const playAngle = (k: number) => -deg(k * GAME.slotStep);           // during play: slot 0 at the centre, then leftward
const A = GAME.catchAnim;
const newDotMs = A.popMs + A.slideMs;   // a new dot's pop + slide; it can't catch until it lands

// The bounce-in: 0 → popOvershoot → 1 over popMs (a quick rise, then a damped settle).
function popScale(t: number): number {
  if (t >= 1) return 1;
  if (t < 0.45) return A.popOvershoot * easeOut(t / 0.45);
  const u = (t - 0.45) / 0.55;
  return 1 + (A.popOvershoot - 1) * Math.exp(-4 * u) * Math.cos(1.5 * Math.PI * u);
}
const finalAngle = (j: number, step: number) => deg((j - (N - 1) / 2) * step);   // j = 0 leftmost

// The finished row has to fit the visible part of the stage (phones see only the middle of it): the spread narrows
// until the outer labels are on screen. Desktop keeps GAME.finalStep. Sizes are the labels' layout boxes, game px.
// Where each finished label sits (game px, its float included), known before the game ends
export type LabelBox = { left: number; right: number; bottom: number };
const NO_BOXES: LabelBox[] = [];

type Spread = { step: number; w: number[]; h: number; k: number };   // k: the dots' size factor
function spreadFor(xMin: number, w: number[], h: number, k: number): Spread {
  const half = (N - 1) / 2;
  const outer = Math.max(w[0], w[N - 1]);
  const room = (E.cx - xMin - outer / 2 - GAME.finalFit.margin) / E.rx;
  const maxDeg = room >= 1 ? 90 : (Math.asin(Math.max(0, room)) * 180) / Math.PI;
  return { step: Math.min(GAME.finalStep, maxDeg / half), w, h, k };
}

// Each label sits under its dot; where it would touch the label nearer the centre (phones, where the row is narrow),
// it steps down below it, so the labels fan out under the arc instead of overlapping. Placed centre-out.
function labelSpots(sp: Spread): Pt[] {
  const F = GAME.finalFit;
  const mid = (N - 1) / 2;
  const gap = Math.max(GAME.labelGap, GAME.dot.r * sp.k + sp.h / 2 + 4);   // clear of the (grown) dot whatever the font size
  const spots: Pt[] = [];
  const order = Array.from({ length: N }, (_, j) => j).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  for (const j of order) {
    const theta = finalAngle(j, sp.step);
    const base = pointAt(E, theta);
    const n = normalAt(E, theta);
    const p = { x: base.x - n.x * gap, y: base.y - n.y * gap };
    const inner = j < mid ? j + 1 : j - 1;
    const q = spots[inner];
    if (q && Math.abs(p.x - q.x) < (sp.w[j] + sp.w[inner]) / 2 + F.labelPad) {
      p.y = Math.max(p.y, q.y + sp.h + F.rowGap + 2 * C.float.amp);   // + the float, so they never touch mid-bob
    }
    spots[j] = p;
  }
  return spots;
}

// The footer orbit game's loop (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md, F4).
// Space / tap / click makes every dot jump together; an icon riding the lifted track is caught when an airborne dot
// touches it. Catches 1–4 add a dot (it bounces in, takes the centre, and the others shift left); the 5th runs the completion: the dots spread evenly, jump once, and
// the labels float in. No replay; the finished state lasts for the page view (React state only).
// Each frame writes transforms through refs (no React render per frame). The loop runs only while the stage is on
// screen and the tab is visible. Reduced motion: the finished state, static, with no listeners or loop.
export default function useOrbitGame(els: OrbitGameEls, view: View, reduced: boolean) {
  const [phase, setPhase] = useState<GamePhase>(reduced ? "done" : "idle");
  const [announce, setAnnounce] = useState("");
  const track = useMemo(() => buildTrack(TRACK_E), []);
  const range = useMemo(
    () => visibleRange(track, { xMin: view.xMin, xMax: view.xMax, yMax: view.yMax }, (GAME.icon.size * view.k) / 2),
    [track, view.xMin, view.xMax, view.yMax, view.k],
  );
  const lap = useMemo(() => lapSeconds(track, range, GAME.speed), [track, range]);

  // the lowest game-px y the finished labels reach (with their float), so the footer can keep the text below clear of
  // them; known before the game ends, so nothing moves when they appear
  const [labelLayout, setLabelLayout] = useState<{ sp: Spread; spots: Pt[]; boxes: LabelBox[] } | null>(null);
  const layoutLabels = useCallback(() => {
    const labelEls = els.labels.current ?? [];
    const w = Array.from({ length: N }, (_, j) => labelEls[j]?.offsetWidth ?? 0);
    const h = labelEls[0]?.offsetHeight ?? 0;
    if (h <= 0) return;
    const sp = spreadFor(view.xMin, w, h, view.k);
    const spots = labelSpots(sp);
    const boxes = spots.map((p, j) => ({ left: p.x - w[j] / 2, right: p.x + w[j] / 2, bottom: p.y + h / 2 + C.float.amp }));
    setLabelLayout({ sp, spots, boxes });
  }, [els, view.xMin, view.k]);
  useLayoutEffect(() => {
    layoutLabels();
    let live = true;
    document.fonts?.ready.then(() => live && layoutLabels());   // label widths change once the font loads
    return () => {
      live = false;
    };
  }, [layoutLabels, view.fontKey]);
  const g = useRef({
    phase: (reduced ? "done" : "idle") as GamePhase,
    now: 0,            // game clock, ms (advances only while running)
    playStart: 0,      // game clock when play began
    jumpStart: null as number | null,
    caught: [] as number[],
    caughtAt: new Array<number>(N).fill(-1),
    caughtPos: new Array<Pt | null>(N).fill(null),
    seen: new Array<boolean>(N).fill(false),
    dots: [{ k: 0, prevK: 0, movedAt: -Infinity, addedAt: -Infinity, from: null }] as Dot[],
    completeAt: 0,     // L: when the 5th catch's jump has landed
    pulseAt: -Infinity,
    pulseDot: 0,
    celebrated: false,
    chimed: false,
    visible: false,
    half: false,
  });

  const setPhaseBoth = useCallback((p: GamePhase) => {
    g.current.phase = p;
    setPhase(p);
  }, []);

  // ---------- drawing ----------
  const draw = useCallback(
    (realMs: number) => {
      const s = g.current;
      const now = s.now;
      const k = view.k;
      const dotEls = els.dots.current ?? [];
      const iconEls = els.icons.current ?? [];
      const labelEls = els.labels.current ?? [];
      const iconSize = GAME.icon.size * k;
      const dotSize = GAME.dot.r * 2 * k;
      const finished = s.phase === "completing" || s.phase === "done";
      const L = s.completeAt;
      const sp = labelLayout?.sp ?? { step: GAME.finalStep, w: [], h: 0, k };
      const spots = labelLayout?.spots ?? [];

      // icons
      for (let i = 0; i < N; i++) {
        const el = iconEls[i];
        if (!el) continue;
        let show = 0;
        let p: Pt = { x: 0, y: 0 };
        let scale = 1;
        if (s.caughtAt[i] >= 0) {
          const a = (now - s.caughtAt[i]) / GAME.catchAnim.absorbMs;
          if (a < 1 && s.caughtPos[i]) {
            p = s.caughtPos[i]!;
            show = 1 - a;
            scale = 1 - 0.6 * a;
          }
        } else if (s.phase === "playing") {
          const tau = (now - s.playStart) / 1000 - (i * lap) / N;
          if (tau >= 0) {
            const lp = lapPosition(tau, track, range, GAME.speed);
            if (lp.visible) {
              p = pointAt(TRACK_E, thetaAtU(track, lp.u));
              show = 1;
              if (!s.seen[i]) {
                s.seen[i] = true;
                playSound("gameAppear");
              }
            }
          }
        }
        el.style.opacity = String(show);
        el.style.transform = `translate(${p.x - iconSize / 2}px, ${p.y - iconSize / 2}px) scale(${scale})`;
      }

      // the shared jump
      let h = 0;
      if (s.jumpStart !== null) {
        const ms = now - s.jumpStart;
        if (ms >= GAME.jump.ms) s.jumpStart = null;
        else h = jumpAt(ms, GAME.jump) * Math.min(k, 1.25);
      }

      // dots
      const positions: Pt[] = [];
      for (let d = 0; d < N; d++) {
        const el = dotEls[d];
        if (!el) continue;
        const dot = s.dots[d];
        if (!dot) {
          el.style.opacity = "0";
          continue;
        }
        const shift = easeInOut(clamp01((now - dot.movedAt) / A.slideMs));
        const base = playAngle(dot.prevK) + (playAngle(dot.k) - playAngle(dot.prevK)) * shift;
        let theta = base;
        let settle = 0;
        if (finished) {
          const j = N - 1 - dot.k;
          const t = easeInOut(clamp01((now - L - j * C.settleStaggerMs) / C.settleMs));
          theta = base + (finalAngle(j, sp.step) - base) * t;
          settle = t;
        }
        let p = liftedAt(E, theta, h);
        const age = now - dot.addedAt;
        if (dot.from && age < newDotMs) {
          // bounce in where it was caught, then slide onto the centre slot
          const t = easeInOut(clamp01((age - A.popMs) / A.slideMs));
          p = { x: dot.from.x + (p.x - dot.from.x) * t, y: dot.from.y + (p.y - dot.from.y) * t };
        }
        positions[d] = p;
        // phones: the settled dots shrink back to their design size (the play-time grow is for tapping)
        let scale = 1 + (1 / k - 1) * settle;
        const pa = (now - s.pulseAt) / C.absorbMs;
        if (d === s.pulseDot && pa >= 0 && pa < 1) scale = 1 + (C.pulseScale - 1) * Math.sin(Math.PI * pa);
        if (dot.from && age < A.popMs) scale *= popScale(clamp01(age / A.popMs));
        const breathe =
          s.phase === "idle" && !reduced
            ? GAME.idleBreathe.min + (1 - GAME.idleBreathe.min) * (0.5 + 0.5 * Math.cos((2 * Math.PI * realMs) / 1000 / GAME.idleBreathe.periodSec))
            : 1;
        el.style.opacity = String(breathe);
        el.style.transform = `translate(${p.x - dotSize / 2}px, ${p.y - dotSize / 2}px) scale(${scale})`;
      }

      // labels: under the settled dots, inside the arc
      for (let j = 0; j < N; j++) {
        const el = labelEls[j];
        if (!el) continue;
        if (!finished) {
          el.style.opacity = "0";
          continue;
        }
        const spot = spots[j];
        if (!spot) continue;
        let o = 1;
        let rise = 0;
        if (s.phase === "completing") {
          const t = clamp01((now - (L + C.labelsAtMs + j * C.labelStaggerMs)) / C.labelMs);
          o = easeOut(t);
          rise = (1 - o) * C.labelRise;
        }
        const float =
          s.phase === "done" && !reduced ? C.float.amp * Math.sin((2 * Math.PI * realMs) / 1000 / C.float.periodSec + j * 0.9) : 0;
        el.style.opacity = String(o);
        el.style.transform = `translate(${spot.x}px, ${spot.y + rise + float}px) translate(-50%, -50%)`;
      }
      return positions;
    },
    [els, view.k, labelLayout, track, range, lap, reduced],
  );

  // ---------- rules ----------
  const catchIcon = useCallback(
    (i: number, dotIndex: number, at: Pt) => {
      const s = g.current;
      s.caught.push(i);
      s.caughtAt[i] = s.now;
      s.caughtPos[i] = at;
      const n = s.caught.length;
      playSound("gameCatch", { rate: SOUND.catchRates[Math.min(n, SOUND.catchRates.length) - 1] });
      if (n < N) {
        // the new dot takes the centre; the others shift one slot left as it slides in
        const shiftAt = s.now + A.popMs;
        for (const d of s.dots) {
          d.prevK = d.k;
          d.k += 1;
          d.movedAt = shiftAt;
        }
        s.dots.push({ k: 0, prevK: 0, movedAt: -Infinity, addedAt: s.now, from: at });
        setAnnounce(`Caught ${GAME_ICONS[i].id}, ${n} of ${N}`);
        return;
      }
      // the 5th: no new dot; the completion starts once the current jump lands
      s.pulseAt = s.now;
      s.pulseDot = dotIndex;
      s.completeAt = s.jumpStart !== null ? s.jumpStart + GAME.jump.ms : s.now;
      setPhaseBoth("completing");
    },
    [setPhaseBoth],
  );

  const step = useCallback(
    (realMs: number) => {
      const s = g.current;
      const positions = draw(realMs);
      if (s.phase === "playing" && s.jumpStart !== null) {
        const k = view.k;
        const iconEls = els.icons.current ?? [];
        for (let i = 0; i < N; i++) {
          if (s.caughtAt[i] >= 0 || iconEls[i]?.style.opacity !== "1") continue;
          const tau = (s.now - s.playStart) / 1000 - (i * lap) / N;
          const p = pointAt(TRACK_E, thetaAtU(track, lapPosition(tau, track, range, GAME.speed).u));
          for (let d = 0; d < s.dots.length; d++) {
            const q = positions[d];
            const dot = s.dots[d];
            if (!q || (dot.from && s.now - dot.addedAt < newDotMs)) continue;
            if (Math.hypot(p.x - q.x, p.y - q.y) < GAME.catchRadius * k) {
              catchIcon(i, d, p);
              break;
            }
          }
          if (s.phase !== "playing") break;
        }
      }
      if (s.phase === "completing") {
        const L = s.completeAt;
        if (!s.celebrated && s.now >= L + C.celebrateAtMs) {
          s.celebrated = true;
          s.jumpStart = L + C.celebrateAtMs;
          playSound("gameJump");
        }
        if (!s.chimed && s.now >= L + C.labelsAtMs) {
          s.chimed = true;
          playSound("gameComplete");
          setAnnounce(`All ${N} caught: ${GAME_ICONS.map((ic) => ic.label.replace(/[<>]/g, "").trim()).join(", ")}.`);
        }
        if (s.now >= L + C.doneAtMs) setPhaseBoth("done");
      }
    },
    [draw, els, view.k, lap, track, range, catchIcon, setPhaseBoth],
  );

  const jump = useCallback(() => {
    const s = g.current;
    if (reduced || s.phase === "completing" || s.jumpStart !== null) return;
    if (s.phase === "idle") {
      s.playStart = s.now;
      setPhaseBoth("playing");
    }
    s.jumpStart = s.now;
    playSound("gameJump");
  }, [reduced, setPhaseBoth]);

  // ---------- loop + visibility ----------
  useEffect(() => {
    const stage = els.stage.current;
    if (!stage) return;
    if (reduced) {
      const s = g.current;
      s.phase = "done";
      s.dots = Array.from({ length: N }, (_, k) => ({ k, prevK: k, movedAt: -Infinity, addedAt: -Infinity, from: null }));
      s.completeAt = -1e9;
      draw(0);
      return;
    }
    let raf = 0;
    let last = 0;
    const s = g.current;
    const tick = (t: number) => {
      const dt = last ? Math.min(50, t - last) : 0;
      last = t;
      s.now += dt;
      step(t);
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (s.visible && !document.hidden) raf = requestAnimationFrame(tick);
      else draw(performance.now());
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        s.visible = entry.isIntersecting;
        s.half = entry.intersectionRatio >= 0.5;
        run();
      },
      { threshold: [0, 0.5] },
    );
    io.observe(stage);
    document.addEventListener("visibilitychange", run);
    draw(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
    };
  }, [els, reduced, step, draw]);

  // ---------- input ----------
  useEffect(() => {
    const stage = els.stage.current;
    if (!stage || reduced) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!g.current.half) return;
      const target = e.target instanceof Element ? e.target : null;
      const active = document.activeElement;
      if (active && active !== document.body && !stage.contains(active)) return;
      if (target?.closest('input, textarea, select, button, a, [contenteditable=""], [contenteditable="true"]')) return;
      e.preventDefault();
      jump();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      jump();
    };
    window.addEventListener("keydown", onKey);
    stage.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      stage.removeEventListener("pointerdown", onDown);
    };
  }, [els, reduced, jump]);

  return { phase, announce, labelBoxes: labelLayout?.boxes ?? NO_BOXES };
}
