// Differences between `main` (A) and the orb-companion migration (B) that are intended. The parity test fails on any
// difference that is not listed here (docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md §2, §7.1).
export const PARITY_EXCEPTIONS = {
  // D1: under reduced motion a tap shows the brief squint the old mood promised but never showed (studio's
  // useLightSpiritMood forced `neutral` under reduced motion). B must differ from A here; there is still no sound.
  reducedMotionTapSquint: true,
  // D1 too: the dock's engage squint under reduced motion, for the same reason (the old mood forced `neutral`).
  reducedMotionEngageSquint: true,
  // P1: a return that starts while the page scrolls aims at the moving home every frame (the old return aimed at
  // where home was when it started, then jumped). Same duration and landing spot; the path between them differs.
  returnFollowsMovingHome: true,
} as const;
