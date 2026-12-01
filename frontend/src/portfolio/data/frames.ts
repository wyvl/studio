// Device and browser frames that case-study screenshots sit in (Screenshot.tsx) — and the intro folder's cards.
// docs/designs/2026-11-29-portfolio-case-study-frames-day-colours-folder-size.md

// iPhone mockup from https://www.figma.com/community/file/1245067809749153743/iphone-mockups (credited in README.md).
// The iPhone 14 mockup: the image size and its transparent screen, in image px. Screen aspect 704/1522 ≈ 0.4626.
export const IPHONE_FRAME = {
  src: "/portfolio/images/Iphone%2014.png",   // the file is "Iphone 14.png"
  w: 790,
  h: 1596,
  screen: { x: 43, y: 37, w: 704, h: 1522 },
  screenRadius: "11% / 5.2%",   // the screen's corners, under the bezel
  outerRadius: "15% / 7.4%",    // the device outline, for the shadow box
} as const;

// Browser frame from https://www.figma.com/community/file/1151134505891905844/browser-frame-mockup (credited in README.md).
// Browser window (Figma PGBi7arDanGS3STM0EuQJO › redesign › "web browser light" 528:8542 / "web browser dark" 528:8543),
// 1440 × 950. Design px; the screenshot is the inner Frame (1424 wide), so Screenshot.tsx sets --wu = 1/1424 of the
// screenshot's rendered width and every length below is × --wu.
export const WEB_FRAME = {
  screenW: 1424,
  toolbar: 52,          // exact
  inset: 8,             // exact: left / right / bottom; 0 at the top
  radius: 12,           // exact: window
  screenRadius: 6,      // exact: inner Frame
  // toolbar contents, measured off the render — APPROX
  dots: { size: 12, gap: 8, inset: 20 },
  icon: 16, iconGap: 16,
  address: { share: 0.36, h: 32, radius: 10, text: 13 },
  // below this rendered screenshot width the URL text and the toolbar icons are hidden (dots + pill stay)
  compactBelow: 300,
} as const;
