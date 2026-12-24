import { defineConfig } from "@playwright/test";

// The companion parity test (e2e/companion-parity.spec.ts): the same script against `main` (PARITY_A) and this
// branch (PARITY_B), side by side. Run it with `npm run test:parity` (scripts/parity.mjs starts both servers).
// docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md §7.1
export default defineConfig({
  testDir: "e2e",
  testMatch: "companion-parity.spec.ts",
  outputDir: "e2e/.results",
  snapshotPathTemplate: "e2e/.results/snapshots/{testFilePath}/{arg}{ext}",
  timeout: 10 * 60_000,
  workers: 1,
  fullyParallel: false,
  reporter: [["list"], ["html", { outputFolder: "e2e/.report", open: "never" }]],
  use: { browserName: "chromium", headless: true },
});
