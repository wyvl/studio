// Case-study satellites (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md); the per-project
// entries are in projects.tsx. Satellites never cross these canvas-x lines (rotated outer bbox): every shot, chip and
// copy box on every section lies within [80, 1230].
export const SATELLITE_SAFE = { left: 64, right: 1240 } as const;
export const SATELLITE_MIN_VW = 1024;   // = --breakpoint-desk; raise to 1280 if the 1024–1279 slivers look accidental

// Reveal and depth (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §5): each satellite
// reveals on its own once its centre reaches the viewport's middle, sliding in from its side (distance in canvas px;
// the values are mirrored in site.css .sat-reveal), and scrolls at its own speed: offset on Y by
// (viewport centre − its centre) × factor × depth, at most `max` canvas px. Positive = slower than the page. Tunable.
export const SAT_REVEAL = { margin: "0px 0px -50% 0px" } as const;
export const SAT_PARALLAX = { factor: 0.18, max: 120 } as const;
