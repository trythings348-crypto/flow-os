import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { startSync } from './lib/store.js'
import { watchForUpdates } from './lib/update.js'
import './index.css'

startSync()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD) watchForUpdates()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { scope: '/app/' }).catch((error) => {
    console.warn('Offline mode is unavailable', error)
  })
}
