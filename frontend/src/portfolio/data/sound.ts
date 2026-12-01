// Portfolio sound effects (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md).
// The owner's own slide-in mp3, orbit.mp3 ("Unknown Orbit" by SoundReality on Pixabay), go-in.mp3 and fall-off.mp3 by oxidvideos on Pixabay (Pixabay Content License; credited in README.md), plus Kenney "Interface Sounds" clips (CC0; credited in README.md; the
// pack's License.txt is kept as sounds/KENNEY-LICENSE.txt). The Kenney clips are trimmed, peak-normalised (−3 dBFS)
// 16-bit WAVs: tiny, playable everywhere, and free of the leading encoder silence AAC / MP3 add to 10ms clicks.
// Sources: type-1 ← click_001, type-2 ← select_002, type-3 ← select_007 (fuller 26–46ms key clicks), game-jump ← switch_006, game-catch ← glass_001,
// game-complete ← confirmation_004, game-appear ← select_001 (picked by measurement; swap by ear), folder-open ← bong_001 (owner's pick).
// dock-hover and dock-click are synthesised placeholders (generated sine + noise, no licence); swap by ear.
// A clip that is missing or fails to decode is skipped silently (one console warning), so a cue whose file
// hasn't been added yet simply plays nothing.
export const SOUNDS = {
  type: ["/portfolio/sounds/type-1.wav", "/portfolio/sounds/type-2.wav", "/portfolio/sounds/type-3.wav"],
  slideIn: ["/portfolio/sounds/slide-in.mp3"],
  imageSlide: ["/portfolio/sounds/slide-in.mp3"],   // the same whoosh, much quieter: a case study's side images sliding in from the left / right
  caseImage: ["/portfolio/sounds/go-in.mp3"],   // a case study's own screenshots revealing
  orbit: ["/portfolio/sounds/orbit.mp3"],
  gameJump: ["/portfolio/sounds/game-jump.wav"],
  gameCatch: ["/portfolio/sounds/game-catch.wav"],
  gameComplete: ["/portfolio/sounds/game-complete.wav"],
  gameAppear: ["/portfolio/sounds/game-appear.wav"],
  dockHover: ["/portfolio/sounds/dock-hover.wav"],
  dockClick: ["/portfolio/sounds/dock-click.wav"],
  cardLand: ["/portfolio/sounds/fall-off.mp3"],   // the images falling out of the folder
  folderOpen: ["/portfolio/sounds/folder-open.wav"],   // the folder's flap tipping open (not on the close)
  spiritTap: ["/portfolio/sounds/game-appear.wav"],   // a tap on the companion (its reaction); the same Kenney select_001 tick
} as const;

export type SoundId = keyof typeof SOUNDS;
export type CueId = Exclude<SoundId, "orbit">;

// gain: per cue; rate: random playback-rate range (pan, −1 left … 1 right, is per play); voices: max concurrent plays (the oldest is cut with a short fade);
// minIntervalMs: plays closer together than this are dropped; delaySec: scheduled this long after the trigger.
export type CueConfig = { gain: number; rate?: readonly [number, number]; voices: number; minIntervalMs: number; delaySec?: number };

export const SOUND = {
  defaultOn: true,   // owner: on by default (after the first gesture); reduced motion doesn't change it
  master: 0.8,
  cues: {
    // owner, 2026-12-01: typing, the folder slide and the card landings were too loud (cut several times)
    type: { gain: 0.06, rate: [0.92, 1.08], voices: 4, minIntervalMs: 0 },
    slideIn: { gain: 0.45, voices: 1, minIntervalMs: 0, delaySec: 0.45 },   // owner, 2026-12-01: a beat after the folder starts rising (0.2 → 0.45)   // the owner's file peaks at −22 dBFS (quieter than the rest)
    imageSlide: { gain: 0.1, rate: [0.94, 1.06], voices: 2, minIntervalMs: 250 },   // a side image sliding in (not the case study itself)
    caseImage: { gain: 0.03, rate: [0.96, 1.04], voices: 2, minIntervalMs: 250 },   // once per case-study reveal, at its first screenshot; go-in.mp3 is ~10 dB louder (RMS) than slide-in.mp3
    dockHover: { gain: 0.08, rate: [0.96, 1.04], voices: 2, minIntervalMs: 60 },
    dockClick: { gain: 0.2, voices: 1, minIntervalMs: 0 },
    folderOpen: { gain: 0.15, voices: 1, minIntervalMs: 300 },   // bong_001 (Kenney); swap gain by ear
    cardLand: { gain: 0.05, voices: 4, minIntervalMs: 0 },   // each spilled card landing; pitch from cardLandRates (fall-off.mp3; owner, 2026-12-01: too loud at 0.1)
    // game cues (owner, 2026-12-01: too loud; roughly halved)
    gameJump: { gain: 0.12, voices: 1, minIntervalMs: 80 },
    gameCatch: { gain: 0.18, voices: 2, minIntervalMs: 0 },
    gameComplete: { gain: 0.2, voices: 1, minIntervalMs: 0 },
    gameAppear: { gain: 0.05, voices: 1, minIntervalMs: 150 },
    spiritTap: { gain: 0.08, rate: [0.95, 1.1], voices: 2, minIntervalMs: 120 },   // tune by ear
  } satisfies Record<CueId, CueConfig>,
  catchRates: [1, 1.12, 1.26, 1.41, 1.5],   // game-catch per catch: whole-tone steps up
  cardLandRates: [1, 1.122, 1.26, 1.498, 1.682],   // card-land per card (FOLDER_CARDS order): a major-pentatonic run up
  cutFadeSec: 0.015,
  toggleFadeSec: 0.12,
  storageKey: "portfolio-sound",
} as const;

// orbit.mp3 gate (owner, 2026-12-01): loops while the hero's 2.5D stage moves, fading in on start and out on stop.
// Speeds are |Δ(nx, ny)| per second on the smoothed −1…1 pointer; the on/off thresholds and hold times are the
// hysteresis + debounce. Check the loop seam by ear; adjust trimSec (mp3 encoder padding) if it clicks.
export const ORBIT_GATE = {
  gain: 0.06,   // owner, 2026-12-01: too loud at the centre (cut several times)
  onSpeed: 0.15,
  onHoldMs: 80,
  offSpeed: 0.05,
  offHoldMs: 250,
  fadeInSec: 0.35,
  fadeOutSec: 1.2,
  // Distance level (owner, 2026-12-01): loudest with the cursor at the stage centre, quieter as it moves away.
  // r = |(nx, ny)| (0 = centre, ~1 = edge); level = 1 at r ≤ near, easing down to `min` at r ≥ far.
  distance: { near: 0.1, far: 1, min: 0.15, smoothSec: 0.12 },
  stopAfterSec: 2,
  trimSec: 0.05,
} as const;

// The on/off button (top-left, in the style of the wedding invitation's music player; on/off only).
export const SOUND_TOGGLE = {
  size: 26,   // owner, 2026-12-01: smaller (was 40)
  // hidden until the visitor's first click / tap / key on the page (owner, 2026-12-01), then slides in from the left
  strokeWidth: 1.25,
  slideX: -40,
  durationSec: 0.5,
  ink: { night: "#FFFFFF", day: "#656998" },
} as const;
