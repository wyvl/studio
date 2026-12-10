// Runs the companion parity test: `main` (A) and the working tree (B), each on its own dev server, then Playwright.
// docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md §7.1
//   npm run test:parity              # compare against main
//   npm run test:parity -- --base=<ref>   # against another ref
//   npm run test:parity -- --grep "1440 T1"   # one case (titles: "<viewport>[ reduced] T<n> …")
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(frontend, "..");
const baseDir = resolve(repo, "..", "studio-parity-base");
const baseRef = process.argv.find((a) => a.startsWith("--base="))?.slice(7) ?? "main";
const passThrough = process.argv.slice(2).filter((a) => !a.startsWith("--base="));
const PORT_A = 5174;
const PORT_B = 5173;

const git = (...args) => execFileSync("git", args, { cwd: repo, stdio: "inherit" });

// A: a detached worktree of the base ref, next to the repo (never edited, so it stays the baseline)
if (!existsSync(baseDir)) git("worktree", "add", "--detach", baseDir, baseRef);
else execFileSync("git", ["checkout", "--detach", baseRef], { cwd: baseDir, stdio: "inherit" });
// reinstall only when the base moved (or was never installed)
const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: baseDir }).toString().trim();
const marker = resolve(baseDir, "frontend", "node_modules", ".parity-head");
if (!existsSync(marker) || readFileSync(marker, "utf8") !== head) {
  execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: resolve(baseDir, "frontend"), stdio: "inherit" });
  writeFileSync(marker, head);
}

const servers = [];
const serve = (cwd, port) => {
  const p = spawn("npx", ["vite", "--mode", "dev", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
    cwd,
    stdio: ["ignore", "ignore", "inherit"],
  });
  servers.push(p);
};
const stop = () => servers.forEach((p) => p.kill());
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));

serve(resolve(baseDir, "frontend"), PORT_A);
serve(frontend, PORT_B);

async function up(port) {
  for (let i = 0; i < 120; i++) {
    try {
      // any answer means it is listening (the site routes only answer requests for HTML)
      const res = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: "text/html" } });
      if (res.status < 500) return;
    } catch {
      // not yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`dev server on ${port} did not start`);
}
await Promise.all([up(PORT_A), up(PORT_B)]);

const result = spawn("npx", ["playwright", "test", "-c", "playwright.parity.config.ts", ...passThrough], {
  cwd: frontend,
  stdio: "inherit",
  env: { ...process.env, PARITY_A: `http://127.0.0.1:${PORT_A}`, PARITY_B: `http://127.0.0.1:${PORT_B}` },
});
result.on("exit", (code) => {
  stop();
  process.exit(code ?? 1);
});
