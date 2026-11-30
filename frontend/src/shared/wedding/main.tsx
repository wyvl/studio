import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import App from './App.tsx'
import { registerMediaCache } from '../../wedding-event-app/utils/mediaCache'
import { installDemoFetch } from './demo/fetchInterceptor'
import { registerDemoConsole } from './demo/bootstrap'
import DemoBootstrapGate from './demo/components/DemoBootstrapGate'

// Answer every backend / Google Photos call in the browser. Installed before the first
// render so no request can slip past it.
installDemoFetch()
registerDemoConsole()

registerMediaCache()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoBootstrapGate>
      <App />
    </DemoBootstrapGate>
  </StrictMode>,
)
