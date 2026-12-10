// The companion parity test: the same script against `main` (A, the old companion) and this branch (B, the
// orb-companion package), compared. Run with `npm run test:parity`.
// docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md §7.1
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import { PARITY_EXCEPTIONS } from "./parityExceptions";

const A = process.env.PARITY_A;
const B = process.env.PARITY_B;
test.skip(!A || !B, "run through `npm run test:parity` (it starts both servers)");

type Combo = { name: string; width: number; height: number; dpr: number; touch: boolean; reduced: boolean };
const COMBOS: Combo[] = [];
for (const reduced of [false, true]) {
  COMBOS.push(
    { name: "1440", width: 1440, height: 900, dpr: 1, touch: false, reduced },
    { name: "1024", width: 1024, height: 768, dpr: 1, touch: false, reduced },
    { name: "375", width: 375, height: 812, dpr: 3, touch: true, reduced },
  );
}

const SETTLE_MS = 1600; // longer than every 1.3 s travel
const LABEL = '[data-cursor-label="Hold & drag"]';

// ---------- in-page helpers ----------

/** Seeded Math.random (mulberry32), sound on, and a counter of played sounds. Runs before the page's scripts. */
function initScript() {
  let a = 1;
  Math.random = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  localStorage.setItem("portfolio-sound", "on");
  const w = window as unknown as { __soundStarts: number };
  w.__soundStarts = 0;
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof start>) {
    w.__soundStarts++;
    return start.apply(this, args);
  };
}

type Probe = { cx: number; cy: number; w: number; visible: boolean; file: string; sy: number; t: number; eyes: number[] };

/** The companion, in either implementation: A's hit div carries the label; B's host does, with the orb in its shadow. */
const PROBE = `(() => {
  const label = document.querySelector('${LABEL}');
  const root = label && (label.shadowRoot ?? label.closest('.will-change-transform'));
  const img = root && root.querySelector('img');
  if (!img) return null;
  const r = img.getBoundingClientRect();
  return {
    cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width,
    visible: img.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
    file: new URL(img.currentSrc || img.src).pathname, sy: scrollY, t: performance.now(),
    eyes: [...root.querySelectorAll('svg rect')].slice(0, 2).map((e) => e.getBoundingClientRect().height),
  };
})()`;
const HIT = `(() => {
  const label = document.querySelector('${LABEL}');
  return label && (label.shadowRoot ? label.shadowRoot.querySelector('.hit') : label);
})()`;

const probe = (page: Page) => page.evaluate(PROBE) as Promise<Probe | null>;

async function hitCentre(page: Page) {
  return page.evaluate(`(() => { const r = ${HIT}.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`) as Promise<{ x: number; y: number }>;
}
const hitCursor = (page: Page) => page.evaluate(`getComputedStyle(${HIT}).cursor`) as Promise<string>;

/**
 * Probes once per frame for `ms`, while `during` runs. Each sample is read after that frame's rAF callbacks (a task
 * queued from rAF runs after them), so it is what was painted, whichever loop wrote it (motion's or the package's).
 */
async function record(page: Page, ms: number, during?: () => Promise<void>): Promise<Probe[]> {
  await page.evaluate(`(() => {
    window.__samples = [];
    const end = performance.now() + ${ms};
    const tick = () => setTimeout(() => {
      const p = ${PROBE};
      if (p) window.__samples.push(p);
      if (performance.now() < end) requestAnimationFrame(tick);
    }, 0);
    requestAnimationFrame(tick);
  })()`);
  await during?.();
  await page.waitForTimeout(ms + 50);
  return page.evaluate("window.__samples") as Promise<Probe[]>;
}

const scrollTo = (page: Page, y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);

/** Scroll positions for the sweep: points on the hero runway, then the top / middle / bottom of later sections. */
function sweepPositions(page: Page) {
  return page.evaluate(() => {
    const vh = innerHeight;
    const top = document.getElementById("top")!;
    const runway = top.offsetHeight - vh;
    const ys = [0, 0.45, 0.5, 0.55, 0.9, 1].map((p) => Math.round(top.offsetTop + p * runway));
    const later = [...document.querySelectorAll<HTMLElement>("#intro, #belief, #work > section, footer")].slice(0, 7);
    for (const el of later) {
      const y = el.getBoundingClientRect().top + scrollY;
      ys.push(Math.round(y), Math.round(y + el.offsetHeight / 2 - vh / 2), Math.round(y + el.offsetHeight - vh));
    }
    const max = document.documentElement.scrollHeight - vh;
    return ys.map((y) => Math.max(0, Math.min(max, y)));
  });
}

const runwayY = (page: Page, p: number) =>
  page.evaluate((pp) => {
    const top = document.getElementById("top")!;
    return Math.round(top.offsetTop + pp * (top.offsetHeight - innerHeight));
  }, p);

// ---------- geometry ----------

const dist = (a: { cx: number; cy: number }, b: { cx: number; cy: number }) => Math.hypot(a.cx - b.cx, a.cy - b.cy);

/** The farthest a point of either path lies from the other path as a polyline (timing-independent); `oneWay`: only `a` against `b`. */
function pathGap(a: Probe[], b: Probe[], oneWay = false) {
  const toPath = (p: Probe, path: Probe[]) => {
    let best = Infinity;
    for (let i = 1; i < path.length; i++) {
      const s = path[i - 1];
      const e = path[i];
      const dx = e.cx - s.cx;
      const dy = e.cy - s.cy;
      const len2 = dx * dx + dy * dy;
      const t = len2 ? Math.max(0, Math.min(1, ((p.cx - s.cx) * dx + (p.cy - s.cy) * dy) / len2)) : 0;
      best = Math.min(best, Math.hypot(p.cx - (s.cx + t * dx), p.cy - (s.cy + t * dy)));
    }
    return path.length === 1 ? dist(p, path[0]) : best;
  };
  return Math.max(...a.map((p) => toPath(p, b)), ...(oneWay ? [] : b.map((p) => toPath(p, a))));
}

/** The farthest any point of `p` (within the scroll range `q` covered) lies from `q`'s path. */
function pathGapWithin(p: Probe[], q: Probe[]) {
  const lo = Math.min(...q.map((x) => x.sy));
  const hi = Math.max(...q.map((x) => x.sy));
  const inside = p.filter((x) => x.sy >= lo && x.sy <= hi);
  return inside.length ? pathGap(inside, q, true) : 0;
}

/** How long the companion moved, from its first move to its last (ms). */
function moveDuration(s: Probe[]) {
  const moving = s.map((p, i) => i > 0 && dist(p, s[i - 1]) > 0.5);
  const first = moving.indexOf(true);
  const last = moving.lastIndexOf(true);
  return first < 0 ? 0 : s[last].t - s[first - 1].t;
}

/** A reaction's shape, independent of frame timing: how far each channel went from rest. */
function quantile(v: number[], q: number) {
  const s = [...v].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}
/**
 * Eyes use the 20th / 80th percentiles rather than min / max: a random blink (~150 ms) lands at different moments in A
 * and B, and would otherwise read as a deeper squint. The body never blinks, so it keeps true extremes.
 */
function extremes(s: Probe[], rest: Probe) {
  const lo = s.map((p) => Math.min(...p.eyes.map((h, i) => h / rest.eyes[i])));
  const hi = s.map((p) => Math.max(...p.eyes.map((h, i) => h / rest.eyes[i])));
  return {
    eyeMin: quantile(lo, 0.2), eyeMax: quantile(hi, 0.8),
    dxMin: Math.min(...s.map((p) => p.cx - rest.cx)), dxMax: Math.max(...s.map((p) => p.cx - rest.cx)),
    dyMin: Math.min(...s.map((p) => p.cy - rest.cy)), dyMax: Math.max(...s.map((p) => p.cy - rest.cy)),
    wMin: Math.min(...s.map((p) => p.w / rest.w)), wMax: Math.max(...s.map((p) => p.w / rest.w)),
  };
}
type Extremes = ReturnType<typeof extremes>;
function expectSameShape(a: Extremes, b: Extremes, where: string) {
  for (const k of ["eyeMin", "eyeMax", "wMin", "wMax"] as const) expect(Math.abs(b[k] - a[k]), `${where} ${k}`).toBeLessThanOrEqual(0.08);
  for (const k of ["dxMin", "dxMax", "dyMin", "dyMax"] as const) expect(Math.abs(b[k] - a[k]), `${where} ${k}`).toBeLessThanOrEqual(2);
}
const SQUINT = 0.75;

/** The orb at rest, taken over a few frames so a blink can't stand in for its open eyes. */
async function restProbe(page: Page): Promise<Probe> {
  const s = await record(page, 300);
  return s.reduce((best, p) => (p.eyes[0] > best.eyes[0] ? p : best));
} // eyes below this share of their rest height = squinting (happy is 0.55)

// ---------- screenshots: A is written as the snapshot, B is compared against it ----------

async function orbShot(page: Page) {
  const p = await probe(page);
  if (!p) throw new Error("no companion");
  const half = p.w / 2 + 20;
  return page.screenshot({
    clip: { x: Math.max(0, p.cx - half), y: Math.max(0, p.cy - half), width: half * 2, height: half * 2 },
    animations: "allow",
  });
}
function asSnapshot(info: TestInfo, name: string, png: Buffer) {
  const path = info.snapshotPath(`${name}.png`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, png);
  return `${name}.png`;
}

// ---------- the pages ----------

async function open(browser: Browser, base: string, c: Combo) {
  const context = await browser.newContext({
    viewport: { width: c.width, height: c.height },
    deviceScaleFactor: c.dpr,
    isMobile: c.touch,
    hasTouch: c.touch,
    reducedMotion: c.reduced ? "reduce" : "no-preference",
  });
  await context.addInitScript(initScript);
  const page = await context.newPage();
  await page.goto(`${base}/`);
  await page.waitForSelector(LABEL, { state: "attached" });
  await page.waitForTimeout(2500); // the page loader
  if (!c.touch) await page.mouse.move(c.width - 30, c.height / 2); // the eyes look here, so they don't wander
  return page;
}

async function both<T>(
  browser: Browser, c: Combo, fn: (page: Page, side: "A" | "B") => Promise<T>, sides: ("A" | "B")[] = ["A", "B"],
): Promise<T[]> {
  const out: T[] = [];
  for (const side of sides) {
    const base = side === "A" ? A! : B!;
    const page = await open(browser, base, c);
    try {
      out.push(await fn(page, side));
    } finally {
      await page.context().close();
    }
  }
  return out;
}

/** A press on the companion that moves it to (x, y): mouse, or touch through CDP (Playwright has no touch drag). */
async function dragTo(page: Page, c: Combo, x: number, y: number, holdMs = 350) {
  const from = await hitCentre(page);
  const steps = 10;
  if (!c.touch) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.waitForTimeout(holdMs);
    for (let i = 1; i <= steps; i++) await page.mouse.move(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
    return { up: () => page.mouse.up() };
  }
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", px: number, py: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: px, y: py, id: 1 }] });
  await touch("touchStart", from.x, from.y);
  await page.waitForTimeout(holdMs);
  for (let i = 1; i <= steps; i++) {
    await touch("touchMove", from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
    await page.waitForTimeout(16);
  }
  return { up: () => touch("touchEnd", x, y) };
}

async function tap(page: Page, c: Combo, at: { x: number; y: number }) {
  if (c.touch) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
}

/** A section resting spot past the hero, where the companion is visible and still. */
async function restInWork(page: Page) {
  const y = await page.evaluate(() => {
    const s = document.querySelector<HTMLElement>("#work > section");
    return s ? s.getBoundingClientRect().top + scrollY + s.offsetHeight / 2 - innerHeight / 2 : 0;
  });
  await scrollTo(page, Math.round(y));
  await page.waitForTimeout(SETTLE_MS);
}

// ---------- the cases ----------

for (const c of COMBOS) {
  const label = `${c.name}${c.reduced ? " reduced" : ""}`;

  test.describe(label, () => {
    test("T1 scroll sweep: position, width, visibility and image file", async ({ browser }) => {
      const [a, b] = await both(browser, c, async (page) => {
        const ys = await sweepPositions(page);
        const down: (Probe | null)[] = [];
        for (const y of [...ys, ...[...ys].reverse()]) {
          await scrollTo(page, y);
          await page.waitForTimeout(SETTLE_MS);
          if (!c.touch) await page.mouse.move(c.width - 30, c.height / 2 + (down.length % 2)); // activity: no doze
          down.push(await probe(page));
        }
        return { ys, probes: down };
      });
      expect(b.ys).toEqual(a.ys);
      a.probes.forEach((pa, i) => {
        const pb = b.probes[i];
        const where = `step ${i} (scrollY ${pa?.sy})`;
        expect(!!pb, where).toBe(!!pa);
        if (!pa || !pb) return;
        expect(pb.visible, where).toBe(pa.visible);
        if (!pa.visible) return;
        expect(pb.file, where).toBe(pa.file);
        expect(Math.abs(pb.cx - pa.cx), `${where} x`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(pb.cy - pa.cy), `${where} y`).toBeLessThanOrEqual(0.5);
        expect(Math.abs(pb.w - pa.w), `${where} width`).toBeLessThanOrEqual(0.5);
      });
    });

    test("T2 handoff while scrolling: same path, visibility flips at the same scroll", async ({ browser }) => {
      test.skip(c.reduced, "reduced motion snaps the runway; T1 covers it");
      const [a, b] = await both(browser, c, async (page) => {
        const from = await runwayY(page, 0.4);
        const to = await runwayY(page, 0.6);
        await scrollTo(page, from);
        await page.waitForTimeout(SETTLE_MS);
        const frames = Math.ceil((to - from) / 8);
        return record(page, frames * 2 * 16 + SETTLE_MS, async () => {
          for (let i = 0; i <= frames * 2; i++) {
            const k = i <= frames ? i : frames * 2 - i;
            await scrollTo(page, from + k * 8);
            await page.waitForTimeout(16);
          }
        });
      });
      // Same path: each version's points against the other's whole path, skipping points beyond the scroll range the
      // other reached (the sampler catches the turnaround a step further in some runs; that tip isn't a difference).
      // No lag: at equal scroll values the median gap is ≤1 px. Either version draws a step late now and then (the
      // scroll event landed after that frame), which a median ignores; an orb trailing the page every frame fails it.
      const shownA = a.filter((p) => p.visible);
      const shownB = b.filter((p) => p.visible);
      expect(shownB.length > 0).toBe(shownA.length > 0);
      writeFileSync(test.info().outputPath("paths.json"), JSON.stringify({ a, b }));
      if (shownA.length > 1 && shownB.length > 1) {
        expect(Math.max(pathGapWithin(shownA, shownB), pathGapWithin(shownB, shownA)), "path").toBeLessThanOrEqual(2);
        const same = shownB.flatMap((pb) => shownA.filter((pa) => pa.sy === pb.sy).map((pa) => dist(pa, pb)));
        expect(same.length, "samples at equal scroll").toBeGreaterThanOrEqual(5);
        expect(quantile(same, 0.5), "median gap at equal scroll (lag)").toBeLessThanOrEqual(1);
      }
      const flip = (s: Probe[]) => s.find((p, i) => i > 0 && p.visible !== s[i - 1].visible)?.sy ?? null;
      const fa = flip(a);
      const fb = flip(b);
      expect(fb === null).toBe(fa === null);
      if (fa !== null && fb !== null) expect(Math.abs(fb - fa)).toBeLessThanOrEqual(16);
    });

    test("T3 the orb looks the same", async ({ browser }, info) => {
      const spots = ["handoff", "work"] as const;
      const [a, b] = await both(browser, c, async (page) => {
        const shots: Buffer[][] = [];
        for (const spot of spots) {
          if (spot === "handoff") await scrollTo(page, await runwayY(page, 1));
          else await restInWork(page);
          await page.waitForTimeout(SETTLE_MS);
          if (!c.touch) await page.mouse.move(c.width - 30, c.height / 2);
          await page.waitForTimeout(300);
          // three tries 400 ms apart: a blink (~150 ms) can't spoil all of them
          const tries: Buffer[] = [];
          for (let i = 0; i < 3; i++) {
            tries.push(await orbShot(page));
            await page.waitForTimeout(400);
          }
          shots.push(tries);
        }
        return shots;
      });
      spots.forEach((spot, s) => {
        let lastError: unknown = null;
        for (let i = 0; i < 3 && lastError !== undefined; i++) {
          const name = asSnapshot(info, `${label}-T3-${spot}-${i}`, a[s][i]);
          try {
            expect(b[s][i]).toMatchSnapshot(name, { maxDiffPixelRatio: 0.01 });
            lastError = undefined;
          } catch (e) {
            lastError = e;
          }
        }
        if (lastError !== undefined) throw lastError;
      });
    });

    test("T4 taps: the reaction cycle, sounds, and mashing", async ({ browser }) => {
      const [a, b] = await both(browser, c, async (page) => {
        await restInWork(page);
        const at = await hitCentre(page);
        const sounds = () => page.evaluate("window.__soundStarts") as Promise<number>;
        const shapes: Extremes[] = [];
        const counts: number[] = [];
        // the first tap loads and decodes the sound, which stalls the page for up to a second: tap once, unmeasured,
        // so the measured taps see a page running at frame rate (A and B both start the cycle at reaction 2)
        const warm = await sounds();
        await tap(page, c, at);
        await page.waitForTimeout(2000);
        counts.push((await sounds()) - warm);
        for (let i = 0; i < 10; i++) {
          if (!c.touch) await page.mouse.move(c.width - 30, c.height / 2 + (i % 2));
          await page.waitForTimeout(200);
          const rest = await restProbe(page);
          const before = await sounds();
          const trace = await record(page, 1500, () => tap(page, c, at));
          shapes.push(extremes(trace, rest));
          await page.waitForTimeout(100);
          counts.push((await sounds()) - before);
        }
        const beforeMash = await sounds();
        for (let i = 0; i < 5; i++) {
          await tap(page, c, at);
          await page.waitForTimeout(40);
        }
        await page.waitForTimeout(1600);
        const mash = (await sounds()) - beforeMash;
        const beforeLast = await sounds();
        await tap(page, c, at);
        await page.waitForTimeout(300);
        const last = (await sounds()) - beforeLast;
        return { counts, mash, last, shapes };
      });
      expect(b.counts).toEqual(a.counts);
      expect(b.mash).toBe(a.mash);
      expect(b.last).toBe(a.last);
      a.shapes.forEach((sa, i) => {
        const sb = b.shapes[i];
        if (c.reduced && PARITY_EXCEPTIONS.reducedMotionTapSquint) {
          // D1: B squints, A shows nothing; neither moves
          expect(sa.eyeMin, `tap ${i} A`).toBeGreaterThan(0.95);
          expect(sb.eyeMin, `tap ${i} B`).toBeLessThan(SQUINT);
          expectSameShape({ ...sa, eyeMin: 0, eyeMax: 0 }, { ...sb, eyeMin: 0, eyeMax: 0 }, `tap ${i}`);
        } else {
          expectSameShape(sa, sb, `tap ${i}`);
        }
      });
    });

    test("T5–T7 drag, drop, rest, return and hide", async ({ browser }) => {
      const [a, b] = await both(browser, c, async (page) => {
        await restInWork(page);
        const restY = await page.evaluate(() => scrollY);
        const target = { x: c.width * 0.35, y: c.height * 0.4 };

        // T5: hold, drag, drop near the edge-band and settle
        const press = await dragTo(page, c, target.x, target.y);
        const heldCursor = c.touch ? "" : await hitCursor(page);
        const drop = await record(page, 1200, async () => { await press.up(); });
        const freeCursor = c.touch ? "" : await hitCursor(page);

        // T5b: a drop right at the edge settles into the band (above phone width)
        const edge = await dragTo(page, c, 10, 10);
        const edgeDrop = await record(page, 1200, async () => { await edge.up(); });

        // T6: the return 10 s after that drop, while the page scrolls 300 px
        await page.waitForTimeout(10_000 - 1200 - 300);
        const back = await record(page, 2500, async () => {
          await page.waitForTimeout(300);
          for (let i = 0; i < 30; i++) {
            await page.evaluate(() => window.scrollBy({ top: 10, behavior: "instant" }));
            await page.waitForTimeout(16);
          }
        });
        await page.waitForTimeout(SETTLE_MS);
        // where it rests: the hit area's centre, which a doze doesn't move (sleep breathes the body, shifting the
        // image's box by a few px, and the seeded random lets A and B doze at different moments)
        const home = await hitCentre(page);

        // T7: scrolled back into the hero during a rest, then back: the rest is dropped
        await scrollTo(page, restY);
        await page.waitForTimeout(SETTLE_MS);
        const again = await dragTo(page, c, target.x, target.y);
        await again.up();
        await page.waitForTimeout(800);
        await scrollTo(page, 0);
        await page.waitForTimeout(SETTLE_MS);
        const hidden = await probe(page);
        await scrollTo(page, restY);
        await page.waitForTimeout(SETTLE_MS);
        const after = await hitCentre(page);
        return { heldCursor, freeCursor, drop, edgeDrop, back, home, hidden, after };
      });

      // T5
      expect(b.heldCursor).toBe(a.heldCursor);
      expect(b.freeCursor).toBe(a.freeCursor);
      expect(pathGap(a.drop, b.drop)).toBeLessThanOrEqual(3);
      expect(dist(b.drop.at(-1)!, a.drop.at(-1)!)).toBeLessThanOrEqual(0.5);
      // held against the edge, the old orb sat up to ~8 px further into the corner under the pointer (the package clamps
      // the held orb at its gutter); the drop then settles to the same spot, checked to 0.5 px just below
      expect(pathGap(a.edgeDrop, b.edgeDrop)).toBeLessThanOrEqual(10);
      expect(dist(b.edgeDrop.at(-1)!, a.edgeDrop.at(-1)!)).toBeLessThanOrEqual(0.5);
      // T6
      if (!PARITY_EXCEPTIONS.returnFollowsMovingHome) expect(pathGap(a.back, b.back)).toBeLessThanOrEqual(2);
      // P1 also changes how long the return visibly moves (the old one ended in a jump to the moved home)
      if (!PARITY_EXCEPTIONS.returnFollowsMovingHome) expect(Math.abs(moveDuration(b.back) - moveDuration(a.back))).toBeLessThanOrEqual(50);
      expect(Math.hypot(b.home.x - a.home.x, b.home.y - a.home.y)).toBeLessThanOrEqual(0.5);
      // T7
      expect(b.hidden?.visible).toBe(a.hidden?.visible);
      expect(Math.hypot(b.after.x - a.after.x, b.after.y - a.after.y)).toBeLessThanOrEqual(0.5);
    });

    test("T8 YOU-cursor label and no click glow over the orb", async ({ browser }) => {
      test.skip(c.touch || c.reduced, "the YOU cursor shows with a fine pointer only");
      const [a, b] = await both(browser, c, async (page) => {
        await restInWork(page);
        const at = await hitCentre(page);
        await page.mouse.move(at.x, at.y, { steps: 5 });
        await page.waitForTimeout(400);
        const text = await page.evaluate(() => document.querySelector(".z-60 span")?.textContent ?? null);
        const glows = () => page.evaluate(() => document.querySelector(".fixed.inset-0.z-40.overflow-hidden")?.childElementCount ?? -1);
        const before = await glows();
        await page.mouse.click(at.x, at.y);
        await page.waitForTimeout(100);
        return { text, glows: (await glows()) - before };
      });
      expect(a.text).toBe("Hold & drag");
      expect(b).toEqual(a);
    });

    test("T9 dock engage squints the companion", async ({ browser }) => {
      test.skip(c.touch, "hover");
      const [a, b] = await both(browser, c, async (page) => {
        await restInWork(page);
        const rest = await restProbe(page);
        const link = page.locator('nav[aria-label="Site"] a, nav[aria-label="Site"] button').first();
        const trace = await record(page, 1200, () => link.hover());
        // the squint holds ~600 ms of these 1200 (both versions, ~350–950 ms after the hover): the 25th percentile
        // lands inside it, and a ~70 ms random blink can't move it
        return quantile(trace.map((p) => p.eyes[0] / rest.eyes[0]), 0.25);
      });
      if (c.reduced && PARITY_EXCEPTIONS.reducedMotionEngageSquint) {
        expect(a).toBeGreaterThan(0.95); // D1: A shows nothing
        expect(b).toBeLessThan(SQUINT); // B squints
      } else {
        expect(a).toBeLessThan(SQUINT);
        expect(Math.abs(b - a)).toBeLessThanOrEqual(0.06);
      }
    });
  });
}
