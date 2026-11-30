/// <reference types="vite/client" />

declare module 'virtual:public-assets' {
  const assets: { images: string[]; other: string[] }
  export default assets
}

// Dev server only: the gitignored references.local.ts, or [] (see localReferences() in vite.config.ts).
declare module 'virtual:resume-references' {
  export const REFERENCES: readonly unknown[]
}
