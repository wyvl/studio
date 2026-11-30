// Demo-backend constants (see docs/designs/2026-10-22-frontend-demo-mode-local-mock-backend.md).
// The app always runs on the in-browser demo backend; there is no real backend.

// Bump to force every browser to re-run the bootstrap (wipes local demo data).
export const SEED_VERSION = 4;

// All VITE_*_URL values in .env.dev / .env.prod point at this reserved, never-resolving host,
// so a missing interceptor fails closed instead of reaching production.
export const DEMO_API_HOST = 'demo.invalid';

export const DEMO_LATENCY_MS = Number(import.meta.env.VITE_DEMO_LATENCY_MS ?? 150);

// Shown on upload screens so demo users know nothing leaves the browser.
export const DEMO_LOCAL_UPLOAD_NOTE =
  'Demo mode: everything you upload is stored locally in this browser only and is never sent to any server.';

export const DEMO_MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
export const DEMO_VIDEO_TYPES = ['video/mp4', 'video/webm'];

// The one fast synchronous hint written by bootstrap; IndexedDB meta stays the source of truth.
export const DEMO_SEED_VERSION_KEY = 'evDemoSeedVersion';
