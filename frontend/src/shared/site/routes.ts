// Route table for the portfolio/resume entry (site.html). Imported by vite.config.ts too,
// so this file must stay free of browser and React imports.

export type PortfolioVariant = 'developer' | 'designer';
export type ResumeVariant = 'developer' | 'designer' | 'referee';

export type SiteRoute =
  | { kind: 'portfolio'; variant: PortfolioVariant; redesign?: true }   // redesign: hero + dock (docs/designs/2026-11-25-portfolio-hero-dock.md)
  | { kind: 'resume'; variant: ResumeVariant };

export type SitePath = '/' | '/design' | '/new' | '/resume' | '/design/resume' | '/resume/referee';

// The wedding apps live in the other Vite entry (app.html): linkable, never navigated in-app.
export type AppPath = '/wedding-invitation' | '/wedding-event-app';

// Keep in sync with the rewrites in firebase.json — except /resume/referee, which is deliberately
// dev-server only (no rewrite, so it 404s when deployed; see localReferences() in vite.config.ts).
export const SITE_ROUTES = {
  '/': { kind: 'portfolio', variant: 'developer', redesign: true },
  '/design': { kind: 'portfolio', variant: 'designer', redesign: true },
  '/new': { kind: 'portfolio', variant: 'developer', redesign: true },
  '/resume': { kind: 'resume', variant: 'developer' },
  '/design/resume': { kind: 'resume', variant: 'designer' },
  '/resume/referee': { kind: 'resume', variant: 'referee' },
} as const satisfies Record<SitePath, SiteRoute>;

// Where each portfolio's Resume link goes.
export const RESUME_PATH = {
  developer: '/resume',
  designer: '/design/resume',
} as const satisfies Record<PortfolioVariant, SitePath>;

// Old static-file URLs (already sent out) → clean route. Keep in sync with firebase.json redirects.
export const LEGACY_REDIRECTS = {
  '/portfolio/portfolio.html': '/',
  '/portfolio/portfolio-design.html': '/design',
  '/portfolio/resume.html': '/resume',
  '/portfolio/resume-design.html': '/design/resume',
  '/portfolio/resume-referee.html': '/resume',   // the referee resume is local-only
} as const satisfies Record<string, SitePath>;

export function isSitePath(path: string): path is SitePath {
  return Object.prototype.hasOwnProperty.call(SITE_ROUTES, path);
}

export function isLegacyPath(path: string): path is keyof typeof LEGACY_REDIRECTS {
  return Object.prototype.hasOwnProperty.call(LEGACY_REDIRECTS, path);
}

// "/design/" → "/design"; "/" stays "/".
export function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}
