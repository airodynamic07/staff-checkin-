import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import './index.css'
import App from './App.tsx'
import { redirectPasswordLinks } from './lib/authLinks'
import { registerServiceWorker } from './lib/push'

redirectPasswordLinks()
registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
