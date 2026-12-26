// Offline shell. Data is not cached here: the app keeps its own copy in localStorage.
const CACHE = 'flow-os-v1'
const SHELL = '/app/'

// Stores the page with the hashed files it names, and drops files of older builds.
async function storeShell(response) {
  const html = await response.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  const cache = await caches.open(CACHE)

  await Promise.all(
    assets.map(async (path) => {
      if (!(await cache.match(path, { ignoreVary: true }))) await cache.add(path)
    }),
  )
  await cache.put(SHELL, response)

  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/assets/') && !assets.includes(pathname)) await cache.delete(request)
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(fetch(SHELL, { cache: 'no-cache' }).then(storeShell))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate' && url.pathname.startsWith(SHELL)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) event.waitUntil(storeShell(response.clone()).catch(() => {}))
          return response
        })
        .catch(() => caches.match(SHELL, { ignoreVary: true }).then((cached) => cached ?? Response.error())),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request, { ignoreVary: true }).then((cached) => cached ?? fetch(request)))
  }
})
