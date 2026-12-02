import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ServerResponse } from 'node:http'
import { defineConfig, type Connect, type Plugin } from 'vite'
import type { OutputBundle } from 'rollup'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { LEGACY_REDIRECTS, isLegacyPath, isSitePath, normalizePath } from './src/shared/site/routes'

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif|svg)$/i
// public/ mirrors src/: one folder per product (portfolio/, resume/, wedding-invitation/,
// wedding-event-app/) plus shared/site/ and shared/wedding/. Only the root keeps loose files
// (404.html, robots.txt, media-sw.js), which Firebase / the service-worker scope need there.
// The wedding app (app.html) idle-prefetches only its own folders; the site.html assets are not its concern.
const PRELOAD_DIRS = ['wedding-invitation', 'wedding-event-app', 'shared/wedding']
// Demo seed photos are fetched by the demo bootstrap, never idle-prefetched.
const EXCLUDE_DIRS = new Set(['shared/wedding/demo'])

// Old root-level avatar URLs (`user-pics/<id>.png` is stored in Firestore `users.avatarUrl`).
// Keep in sync with the redirect in firebase.json.
const LEGACY_AVATAR_PREFIX = '/user-pics/'
const AVATAR_PREFIX = '/wedding-event-app/user-pics/'

// Keep in sync with the rewrites in firebase.json (the site routes come from src/shared/site/routes.ts).
const APP_ROUTES = new Set(['/wedding-invitation', '/wedding-event-app'])

// Exposes the contents of public/ as `virtual:public-assets`, split into
// `images` and `other` (absolute URL paths), so the app can preload the whole
// folder without a hand-maintained list.
function publicAssetsManifest(): Plugin {
  const id = 'virtual:public-assets'
  const resolvedId = '\0' + id

  const collect = (dir: string, base = ''): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      if (entry.name.startsWith('.')) return []
      const rel = base ? `${base}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        return EXCLUDE_DIRS.has(rel) ? [] : collect(resolve(dir, entry.name), rel)
      }
      return [`/${rel}`]
    })

  return {
    name: 'public-assets-manifest',
    resolveId: (source) => (source === id ? resolvedId : null),
    load(source) {
      if (source !== resolvedId) return null
      const files = PRELOAD_DIRS.flatMap((dir) => collect(resolve(__dirname, 'public', dir), dir))
      const images = files.filter((f) => IMAGE_EXT.test(f))
      const other = files.filter((f) => !IMAGE_EXT.test(f))
      return `export default ${JSON.stringify({ images, other })}`
    },
  }
}

// Referee contact details are private and local-only. `virtual:resume-references` re-exports
// the gitignored references.local.ts ONLY under the dev server in dev mode (`npm run dev`);
// prod mode (`npm run build` / `preview`) never reads the file, so the contacts can't reach
// dist/ or Firebase even when you build on this machine. /resume/referee has no firebase.json rewrite.
const REFERENCES_FILE = resolve(__dirname, 'src/resume/data/references.local.ts')
const REFEREE_ROUTE = '/resume/referee'

function localReferences(isDev: boolean): Plugin {
  const id = 'virtual:resume-references'
  const resolvedId = '\0' + id
  let isDevServer = false

  return {
    name: 'local-references',
    configResolved(config) {
      isDevServer = isDev && config.command === 'serve'
    },
    resolveId: (source) => (source === id ? resolvedId : null),
    load(source) {
      if (source !== resolvedId) return null
      if (isDevServer && existsSync(REFERENCES_FILE)) {
        return `export { REFERENCES } from ${JSON.stringify(REFERENCES_FILE)}`
      }
      return 'export const REFERENCES = []'
    },
  }
}

// Mirrors the production firebase.json routing under `vite` and `vite preview`, since neither
// React entry is the project's root index.html: old /portfolio/*.html URLs 302 to their clean
// route, the site routes (SITE_ROUTES) get site.html, the wedding routes get app.html, and every
// other non-asset path gets public/404.html, which redirects to "/".
// The referee page and the references module are served to every client in dev mode and to
// none in prod mode (e.g. `vite --mode prod`, `npm run preview`).
type ServeHtml = (file: 'site.html' | 'app.html', url: string, res: ServerResponse) => Promise<void>

function spaRouting(isDev: boolean, serveHtml: ServeHtml): Connect.NextHandleFunction {
  const notFound = (res: ServerResponse) => {
    res.statusCode = 404
    res.setHeader('Content-Type', 'text/html')
    res.end(readFileSync(resolve(__dirname, 'public/404.html'), 'utf-8'))
  }

  return async (req, res, next) => {
    if (!req.url || req.method !== 'GET') return next()
    const [pathname] = req.url.split('?')
    const isRefereeRequest = pathname.includes('references.local') || normalizePath(pathname) === REFEREE_ROUTE
    if (isRefereeRequest && !isDev) return notFound(res)
    // Old static-file URLs that were sent out: checked before the "." skip below.
    if (isLegacyPath(pathname)) {
      res.writeHead(302, { Location: LEGACY_REDIRECTS[pathname] })
      res.end()
      return
    }
    if (pathname.startsWith(LEGACY_AVATAR_PREFIX)) {
      res.writeHead(302, { Location: AVATAR_PREFIX + pathname.slice(LEGACY_AVATAR_PREFIX.length) })
      res.end()
      return
    }
    // Only intercept actual page navigations — Vite/browser internals (/@vite/client,
    // /@react-refresh, /@id/..., /src/*, /node_modules/*) all lack an HTML Accept header.
    if (!req.headers.accept?.includes('text/html')) return next()
    if (pathname.startsWith('/@') || pathname.includes('.')) return next()
    const route = normalizePath(pathname)
    const url = req.originalUrl ?? pathname
    try {
      if (isSitePath(route)) return await serveHtml('site.html', url, res)
      if (APP_ROUTES.has(route)) return await serveHtml('app.html', url, res)
    } catch (err) {
      return next(err)
    }
    notFound(res)
  }
}

function spaFallback(isDev: boolean): Plugin {
  let outDir = resolve(__dirname, 'dist')
  return {
    name: 'spa-fallback',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      // Run the entry through Vite's own HTML transform (script injection, HMR client, etc.)
      // rather than just rewriting req.url, which skips Vite's indexHtmlMiddleware and makes
      // import-analysis choke on raw HTML.
      server.middlewares.use(
        spaRouting(isDev, async (file, url, res) => {
          const raw = readFileSync(resolve(__dirname, file), 'utf-8')
          const html = await server.transformIndexHtml(url, raw)
          res.setHeader('Content-Type', 'text/html')
          res.end(html)
        }),
      )
    },
    configurePreviewServer(server) {
      // Preview serves the built entries from dist/ as-is.
      server.middlewares.use(
        spaRouting(isDev, async (file, _url, res) => {
          res.setHeader('Content-Type', 'text/html')
          res.end(readFileSync(resolve(outDir, file), 'utf-8'))
        }),
      )
    },
  }
}

// The portfolio's hero (src/portfolio/hero/PortfolioTop.tsx) is a lazy chunk, so the browser would only ask for it
// (and the motion library it pulls in) after the entry script has downloaded and run: an extra round trip before
// the hero, the page's LCP, can paint. This writes modulepreload links for that chunk and its imports into
// site.html, added only on the portfolio routes so the resume pages don't download the hero. Build only: the dev
// server serves modules unbundled.
const HERO_ENTRY = 'src/portfolio/hero/PortfolioTop.tsx'

function heroModulePreload(): Plugin {
  const chunkFiles = (bundle: OutputBundle): string[] => {
    const hero = Object.values(bundle).find(
      (c) => c.type === 'chunk' && c.isDynamicEntry && c.facadeModuleId?.endsWith(HERO_ENTRY),
    )
    if (!hero || hero.type !== 'chunk') return []
    const files = new Set<string>()
    const visit = (file: string) => {
      if (files.has(file)) return
      files.add(file)
      const chunk = bundle[file]
      if (chunk?.type === 'chunk') chunk.imports.forEach(visit)
    }
    visit(hero.fileName)
    return [...files]
  }
  return {
    name: 'hero-modulepreload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle || !ctx.filename.endsWith('site.html')) return
        // skip what the entry already preloads (React)
        const hrefs = chunkFiles(ctx.bundle).map((f) => `/${f}`).filter((href) => !html.includes(href))
        if (!hrefs.length) return
        return [
          {
            tag: 'script',
            injectTo: 'head',
            children:
              `if(!/^\\/(design\\/)?resume/.test(location.pathname))${JSON.stringify(hrefs)}.forEach(function(h){` +
              `var l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=h;document.head.appendChild(l)})`,
          },
        ]
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'dev'
  return {
    // Dev mode always binds 0.0.0.0 (reachable from the LAN); prod mode keeps Vite's default.
    server: isDev ? { host: '0.0.0.0' } : {},
    // Two React entries: app.html (wedding invitation + event app) and site.html
    // (portfolio + resume). Their static files live under public/<product>/ and public/shared/.
    build: {
      rollupOptions: {
        input: {
          app: resolve(__dirname, 'app.html'),
          site: resolve(__dirname, 'site.html'),
        },
      },
    },
    plugins: [
      tailwindcss(),
      react(),
      publicAssetsManifest(),
      localReferences(isDev),
      spaFallback(isDev),
      heroModulePreload(),
    ],
  }
})
