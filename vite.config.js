import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { GET as calendar } from './api/calendar.js'

// Gives `npm run dev` and `npm run preview` the same routes that vercel.json sets up in production.
async function localRoutes(req, res, next) {
  const url = new URL(req.url, 'http://localhost')
  if (url.pathname === '/') {
    res.writeHead(302, { Location: '/app/' }).end()
    return
  }
  if (url.pathname === '/api/calendar') {
    const response = await calendar(new Request(url))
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

export default defineConfig({
  plugins: [vercelRoutes, react(), tailwindcss()],
})
