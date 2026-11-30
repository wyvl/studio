import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './site.css'
import SiteApp from './SiteApp.tsx'

// Entry for site.html (portfolio + resume). Deliberately none of the wedding app's setup:
// no demo fetch interceptor, no media-cache service worker, no src/shared/wedding/index.css.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteApp />
  </StrictMode>,
)
