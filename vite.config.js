import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { GET as calendar } from './api/calendar.js'
import { GET as feed } from './api/feed.js'

const api = { '/api/calendar': calendar, '/api/feed': feed }

// Gives `npm run dev` and `npm run preview` the same routes that vercel.json sets up in production.
async function localRoutes(req, res, next) {
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname === '/') {
    res.writeHead(302, { Location: '/app/' }).end()
    return
  }
  if (api[url.pathname]) {
    const response = await api[url.pathname](new Request(url))
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
    return
  }
  next()
}

const vercelRoutes = {
  name: 'vercel-routes',
  configureServer: (server) => void server.middlewares.use(localRoutes),
  configurePreviewServer: (server) => void server.middlewares.use(localRoutes),
}

export default defineConfig(({ mode }) => {
  // On Vercel the functions get these from the project settings. Locally they come from .env.local.
  Object.assign(process.env, loadEnv(mode, process.cwd()))
  return { plugins: [vercelRoutes, react(), tailwindcss()] }
})
