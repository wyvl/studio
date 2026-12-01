// The footer orbit game (Figma "game 1"–"game4", 540:9104 / 9236 / 9325 / 9411;
// docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md). Game px = Figma px of the 1728 frame,
// measured from the section top (Figma y 2600). The stage is scaled to the viewport width (--game-s). Tune visually.
export const GAME = {
  frame: { w: 1728, h: 509 },
  // "Ellipse 8" (1314 × 817), centred on the frame so its apex sits over the (centred) dock; apex y 192
  ellipse: { cx: 864, cy: 600.5, rx: 657, ry: 408.5 },
  fit: { min: 0.5, max: 1.25 },
  grow: { at: 0.7, max: 1.6 },   // below scale `at`, the dots / icons / labels grow by at / s (up to max), so phones stay tappable
  line: { width: 1.5, night: "rgb(255 255 255 / 0.35)", day: "rgb(255 255 255 / 0.6)" },
  dot: { r: 15 },
  icon: { size: 41 },
  slotStep: 13.5,    // deg between dots during play; the newest takes the centre, the rest shift left (owner, 2026-12-01)
  finalStep: 16,     // deg, the even spread of the 7 settled dots (owner: roughly even; tune visually)
  // phones: the settled row narrows to stay on screen (margin: game px beside the outer labels); a label that would
  // come within labelPad of its inner neighbour steps down below it (rowGap)
  finalFit: { margin: 16, labelPad: 10, rowGap: 2 },
  lift: 52,          // the icons' track sits this far outside the orbit line: only a jumping dot reaches it
  jump: { height: 72, ms: 560 },
  catchRadius: 30,
  // Speed and spacing (decided in the spec, OQ13): 260 px/s on the visible arc makes the apex catch window ≈ 0.23 s;
  // out of sight the icons travel faster, so a missed one is back in ≈ 10 s. Icons are spaced by time, a seventh of a lap.
  speed: { visible: 260, hidden: 650 },
  hint: { fine: "< Tap Space to Jump >", coarse: "< Tap to Jump >" },
  labelGap: 30,
  // a catch: the icon is absorbed while the new dot bounces in where it was caught (popMs, overshooting to
  // popOvershoot), then it slides onto the centre slot as the other dots shift one slot left (slideMs)
  catchAnim: { absorbMs: 250, popMs: 380, popOvershoot: 1.35, slideMs: 380 },
  completion: {
    absorbMs: 250,
    pulseScale: 1.3,
    settleMs: 700,
    settleStaggerMs: 60,
    celebrateAtMs: 800,
    labelsAtMs: 1000,
    labelMs: 400,
    labelStaggerMs: 80,
    labelRise: 8,
    doneAtMs: 1800,
    float: { amp: 3, periodSec: 3 },
  },
  idleBreathe: { periodSec: 2.4, min: 0.85 },
  // Day theme (owner, 2026-12-01): white → grey behind the whole block, so the white dots, icons, labels and badges stay
  // visible. An eased (smoothstep) blend from white at the top to `mid` at midAt, then on to `end` at the bottom, so
  // there is no visible band (owner: smoother). Game px from the section top; white on mid ≈ 3.7:1, on end ≈ 6.35:1.
  dayGradient: { top: "#FFFFFF", mid: "#7F8399", midAt: 170, end: "#5A5E78", steps: 12 },
  // game px of extra room above the frame: the day gradient starts at the footer's top, so this lengthens the white →
  // grey blend (owner: smoother) without moving any game element closer to white
  lead: 120,
  // Figma text, kept as designed
  licence: "Wedding invitation & Wedding event app Illustrations © 2026 by Vivian Lee is licensed under CC BY-NC-ND 4.0.",
  copyright: "© 2026 by Vivian Lee",
  // layout (game px from the section top)
  // the "vivian" wordmark from the 180 × 180 favicon (shared/site/apple-touch-icon.png), cut out of its dark tile as
  // white strokes on transparent (icons/footer-logo.webp, 141 × 72) and drawn as a mask in the theme's ink
  logo: { src: "/portfolio/icons/footer-logo.webp", y: 22, w: 124, h: 63 },
  // the hero's aura (purple → blue, blur baked in), glowing up from under the dock inside the arc (Figma "Neon Theme Swapper")
  aura: { src: "/portfolio/hero/aura.webp", w: 820, h: 811, top: 80, opacity: { night: 0.9, day: 0.85 } },   // centred ≈ on the dock (tune visually)
  copyrightY: 89,
  hintY: 134,
  contactGap: 21,   // game px between Email · LinkedIn · GitHub and the CC badges below (OrbitGame; tune visually)
  badges: { y: 318, size: 22, gap: 6 },
  licenceY: 352,
} as const;

export type GameIconId = "user" | "search" | "discussion" | "figma" | "validate" | "github" | "measure";

// Travel order (user leads). Labels go to the final slots left → right in this order (Figma game4), whatever order
// the icons were caught in. Feather icons (MIT; credited in README.md); github is the dock's own icon, reused.
export const GAME_ICONS: readonly { id: GameIconId; src: string; label: string }[] = [
  { id: "user", src: "/portfolio/icons/user.svg", label: "< customer >" },
  { id: "search", src: "/portfolio/icons/search.svg", label: "< explore >" },
  { id: "discussion", src: "/portfolio/icons/message-circle.svg", label: "< define >" },
  { id: "figma", src: "/portfolio/icons/figma.svg", label: "< design >" },
  { id: "validate", src: "/portfolio/icons/check-circle.svg", label: "< validate >" },
  { id: "github", src: "/portfolio/icons/github.svg", label: "< engineer >" },
  { id: "measure", src: "/portfolio/icons/user-check.svg", label: "< measure >" },
];

// The CC licence badges (white for now; the owner will review)
export const CC_BADGES = ["cc", "by", "nc", "nd"].map((id) => ({ id, src: `/portfolio/icons/${id}.svg` }));
