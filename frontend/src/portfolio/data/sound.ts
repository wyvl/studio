// Portfolio sound effects (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md).
// The owner's own mp3s (slide-in, orbit) plus Kenney "Interface Sounds" clips (CC0; credited in README.md; the
// pack's License.txt is kept as sounds/KENNEY-LICENSE.txt). The Kenney clips are trimmed, peak-normalised (−3 dBFS)
// 16-bit WAVs: tiny, playable everywhere, and free of the leading encoder silence AAC / MP3 add to 10ms clicks.
// Sources: type-1 ← click_001, type-2 ← select_002, type-3 ← select_007 (fuller 26–46ms key clicks), game-jump ← switch_006, game-catch ← glass_001,
// game-complete ← confirmation_004, game-appear ← select_001 (picked by measurement; swap by ear).
// A clip that is missing or fails to decode is skipped silently (one console warning), so a cue whose file
// hasn't been added yet simply plays nothing.
export const SOUNDS = {
  type: ["/portfolio/sounds/type-1.wav", "/portfolio/sounds/type-2.wav", "/portfolio/sounds/type-3.wav"],
  slideIn: ["/portfolio/sounds/slide-in.mp3"],
  orbit: ["/portfolio/sounds/orbit.mp3"],
  gameJump: ["/portfolio/sounds/game-jump.wav"],
  gameCatch: ["/portfolio/sounds/game-catch.wav"],
  gameComplete: ["/portfolio/sounds/game-complete.wav"],
  gameAppear: ["/portfolio/sounds/game-appear.wav"],
} as const;

export type SoundId = keyof typeof SOUNDS;
export type CueId = Exclude<SoundId, "orbit">;

// gain: per cue; rate: random playback-rate range; voices: max concurrent plays (the oldest is cut with a short fade);
// minIntervalMs: plays closer together than this are dropped.
export type CueConfig = { gain: number; rate?: readonly [number, number]; voices: number; minIntervalMs: number };

export const SOUND = {
  defaultOn: true,   // owner: on by default (after the first gesture); reduced motion doesn't change it
  master: 0.8,
  cues: {
    type: { gain: 0.7, rate: [0.92, 1.08], voices: 4, minIntervalMs: 0 },
    slideIn: { gain: 6, voices: 1, minIntervalMs: 0 },   // the owner's file peaks at −22 dBFS; this brings it level with the rest
    gameJump: { gain: 0.25, voices: 1, minIntervalMs: 80 },
    gameCatch: { gain: 0.35, voices: 2, minIntervalMs: 0 },
    gameComplete: { gain: 0.4, voices: 1, minIntervalMs: 0 },
    gameAppear: { gain: 0.1, voices: 1, minIntervalMs: 150 },
  } satisfies Record<CueId, CueConfig>,
  catchRates: [1, 1.12, 1.26, 1.41, 1.5],   // game-catch per catch: whole-tone steps up
  cutFadeSec: 0.015,
  toggleFadeSec: 0.12,
  storageKey: "portfolio-sound",
} as const;

// orbit.mp3 gate (owner, 2026-12-01): loops while the hero's 2.5D stage moves, fading in on start and out on stop.
// Speeds are |Δ(nx, ny)| per second on the smoothed −1…1 pointer; the on/off thresholds and hold times are the
// hysteresis + debounce. Check the loop seam by ear; adjust trimSec (mp3 encoder padding) if it clicks.
export const ORBIT_GATE = {
  gain: 0.3,
  onSpeed: 0.15,
  onHoldMs: 80,
  offSpeed: 0.05,
  offHoldMs: 250,
  fadeInSec: 0.35,
  fadeOutSec: 0.6,
  stopAfterSec: 2,
  trimSec: 0.05,
} as const;

// The on/off button (top-left, in the style of the wedding invitation's music player; on/off only).
export const SOUND_TOGGLE = {
  size: 40,
  strokeWidth: 1.25,
  slideX: -40,
  durationSec: 0.5,
  ink: { night: "#FFFFFF", day: "#656998" },
} as const;
