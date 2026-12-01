#!/usr/bin/env node
// Enforces the frontend/src + frontend/public layout described in
// .claude/rules/frontend-structure.md. Run: `npm run check:structure` (also part of `npm run lint`).
// Exits 1 and prints every violation if the tree drifts from the rules.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(FRONTEND, 'src')
const PUBLIC = path.join(FRONTEND, 'public')

// product → the shell it belongs to
const PRODUCTS = {
  portfolio: 'shared/site',
  resume: 'shared/site',
  'wedding-invitation': 'shared/wedding',
  'wedding-event-app': 'shared/wedding',
}
const SHELLS = ['shared/site', 'shared/wedding']
const SRC_ROOT_FILES = ['vite-env.d.ts']
const PRODUCT_DIRS = ['components', 'hooks', 'utils', 'data']
const EXTRA_DIRS = { portfolio: ['hero'], 'wedding-invitation': ['tabs'] }
// Shell files allowed to import product code (rule 4).
const SHELL_ENTRY_FILES = [
  'shared/site/main.tsx', 'shared/site/SiteApp.tsx',
  'shared/wedding/main.tsx', 'shared/wedding/App.tsx',
]
const SHELL_PRODUCT_IMPORT_DIRS = ['shared/wedding/demo/'] // mock backend
const PUBLIC_ROOT_FILES = ['404.html', 'robots.txt', 'media-sw.js']
const PUBLIC_DIRS = [...Object.keys(PRODUCTS), 'shared']

const CODE = /\.(tsx?|jsx?|css)$/
const errors = []
const fail = (msg) => errors.push(msg)
const visible = (dir) => fs.readdirSync(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith('.'))
const walk = (dir) =>
  visible(dir).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
const srcRel = (p) => path.relative(SRC, p).split(path.sep).join('/')

/** 'portfolio' | 'shared/site' | … for a src-relative path, or null if it's in neither. */
function ownerOf(rel) {
  const [a, b] = rel.split('/')
  if (a in PRODUCTS) return a
  if (a === 'shared' && SHELLS.includes(`shared/${b}`)) return `shared/${b}`
  return null
}

function resolveImport(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec)
  const candidates = [base, ...['.ts', '.tsx', '.js', '.jsx', '.css', '.json'].map((x) => base + x),
    ...['index.ts', 'index.tsx'].map((x) => path.join(base, x))]
  return candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile())
}

function relativeImports(file) {
  const s = fs.readFileSync(file, 'utf8')
  const re = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+|@source\s+)['"](\.{1,2}\/[^'"]+)['"]/g
  return [...s.matchAll(re)].map((m) => m[1])
}

// ---- src/ top level --------------------------------------------------------
for (const e of visible(SRC)) {
  const ok = e.isDirectory() ? e.name in PRODUCTS || e.name === 'shared' : SRC_ROOT_FILES.includes(e.name)
  if (!ok) fail(`src/${e.name}: not allowed at the top of src/ (products: ${Object.keys(PRODUCTS).join(', ')}, or shared/)`)
}
for (const p of Object.keys(PRODUCTS)) if (!fs.existsSync(path.join(SRC, p))) fail(`src/${p}/ is missing`)
if (fs.existsSync(path.join(SRC, 'shared'))) {
  for (const e of visible(path.join(SRC, 'shared'))) {
    if (!(e.isDirectory() && SHELLS.includes(`shared/${e.name}`))) fail(`src/shared/${e.name}: shared/ holds only site/ and wedding/`)
  }
}

// ---- inside each product ---------------------------------------------------
for (const product of Object.keys(PRODUCTS)) {
  const root = path.join(SRC, product)
  if (!fs.existsSync(root)) continue
  const allowedDirs = [...PRODUCT_DIRS, ...(EXTRA_DIRS[product] ?? [])]
  for (const e of visible(root)) {
    if (e.isDirectory()) {
      if (!allowedDirs.includes(e.name)) fail(`src/${product}/${e.name}/: allowed folders are ${allowedDirs.join(', ')}`)
    } else if (!e.name.endsWith('.tsx')) {
      fail(`src/${product}/${e.name}: only page/app components (.tsx) at a product's top level; move it to utils/, data/ or hooks/`)
    }
  }
}

// ---- hooks/ naming (products and shells) -----------------------------------
for (const file of walk(SRC)) {
  const rel = srcRel(file)
  if (!/(^|\/)hooks\/[^/]+$/.test(rel) || !CODE.test(rel)) continue
  const name = path.basename(rel)
  if (!/^use[A-Z]\w*\.tsx?$/.test(name) && !/^[A-Z]\w*Provider\.tsx$/.test(name)) {
    fail(`src/${rel}: hooks/ holds only use<Name>.ts(x) or <Name>Provider.tsx; move plain functions to utils/`)
  }
}

// ---- component folders hold components -------------------------------------
// components/ (products and shells) and the section folders (hero/, tabs/) hold React components (.tsx) only.
// A component family's subfolder may also have an index.ts barrel and a types.ts. Helpers go to utils/, tables to data/.
const COMPONENT_DIRS = ['components', ...Object.values(EXTRA_DIRS).flat()]
const COMPONENT_DIR_RE = new RegExp(`(^|/)(${COMPONENT_DIRS.join('|')})/`)
for (const file of walk(SRC)) {
  const rel = srcRel(file)
  if (!COMPONENT_DIR_RE.test(rel) || !/\.(tsx?|jsx?)$/.test(rel) || rel.endsWith('.tsx')) continue
  const inFamily = /\/components\/[^/]+\/(index|types)\.ts$/.test(rel)
  if (!inFamily) fail(`src/${rel}: component folders hold .tsx components only; move helpers to utils/ and tables to data/`)
}

// ---- hooks/ hold hooks ------------------------------------------------------
for (const file of walk(SRC)) {
  const rel = srcRel(file)
  if (!/(^|\/)hooks\/[^/]+\.tsx$/.test(rel)) continue
  if (!/Provider\.tsx$/.test(rel) && !/<[A-Za-z]/.test(fs.readFileSync(file, 'utf8'))) {
    fail(`src/${rel}: a hook without JSX should be .ts`)
  }
}

// ---- import boundaries -----------------------------------------------------
for (const file of walk(SRC).filter((f) => CODE.test(f))) {
  const rel = srcRel(file)
  const from = ownerOf(rel)
  if (!from) continue
  for (const spec of relativeImports(file)) {
    const target = resolveImport(file, spec)
    if (!target || !target.startsWith(SRC + path.sep)) continue // assets, public/, unresolved: tsc/vite report those
    const to = ownerOf(srcRel(target))
    if (!to || to === from) continue
    const where = `src/${rel} → ${spec}`
    if (from in PRODUCTS && to in PRODUCTS) {
      fail(`${where}: product ${from} imports product ${to}; move the shared code to ${PRODUCTS[from]}/`)
    } else if (from in PRODUCTS) {
      if (to !== PRODUCTS[from]) fail(`${where}: ${from} may only import its own shell ${PRODUCTS[from]}/, not ${to}/`)
    } else if (to.startsWith('shared/')) {
      fail(`${where}: shells ${from}/ and ${to}/ must not import each other`)
    } else {
      const allowed = SHELL_ENTRY_FILES.includes(rel) || SHELL_PRODUCT_IMPORT_DIRS.some((d) => rel.startsWith(d))
      if (PRODUCTS[to] !== from) fail(`${where}: ${from}/ imports ${to}, which belongs to ${PRODUCTS[to]}/`)
      else if (!allowed) fail(`${where}: shell code depends on ${to}; it is used by one product, so move it into src/${to}/`)
    }
  }
}

// ---- public/ mirrors src/ --------------------------------------------------
for (const e of visible(PUBLIC)) {
  const ok = e.isDirectory() ? PUBLIC_DIRS.includes(e.name) : PUBLIC_ROOT_FILES.includes(e.name)
  if (!ok) fail(`public/${e.name}: assets go in public/<product>/ or public/shared/{site,wedding}/; only ${PUBLIC_ROOT_FILES.join(', ')} stay at the root`)
}
if (fs.existsSync(path.join(PUBLIC, 'shared'))) {
  for (const e of visible(path.join(PUBLIC, 'shared'))) {
    if (!(e.isDirectory() && SHELLS.includes(`shared/${e.name}`))) fail(`public/shared/${e.name}: public/shared/ holds only site/ and wedding/`)
  }
}

// ---- each product is scanned by its shell's Tailwind entry -----------------
const shellCss = { 'shared/site': 'shared/site/site.css', 'shared/wedding': 'shared/wedding/index.css' }
for (const [product, shell] of Object.entries(PRODUCTS)) {
  const css = path.join(SRC, shellCss[shell])
  if (!fs.existsSync(css)) { fail(`src/${shellCss[shell]} is missing`); continue }
  const sources = [...fs.readFileSync(css, 'utf8').matchAll(/@source\s+['"]([^'"]+)['"]/g)]
    .map((m) => srcRel(path.resolve(path.dirname(css), m[1])))
  if (!sources.includes(product)) fail(`src/${shellCss[shell]}: missing @source for ../../${product} (its Tailwind classes won't be generated)`)
}

if (errors.length) {
  console.error(`Frontend structure check failed (${errors.length}). See .claude/rules/frontend-structure.md\n`)
  for (const e of errors) console.error(`  ✗ ${e}`)
  process.exit(1)
}
console.log('Frontend structure OK')
