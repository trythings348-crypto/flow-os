/*
 * iOS keeps an installed app in memory for days, so it can go on showing an old version after a deploy.
 * Each time the app comes back to the screen, this compares its script with the deployed page's and reloads if they differ.
 */
const scriptIn = (page) => page.querySelector('script[type="module"][src]')?.getAttribute('src')

async function checkForUpdate() {
  if (document.visibilityState !== 'visible') return
  try {
    const response = await fetch('/app/', { cache: 'no-store' })
    if (!response.ok) return
    const latest = scriptIn(new DOMParser().parseFromString(await response.text(), 'text/html'))
    // An open sheet may hold something half-typed. The next return to the app checks again.
    if (latest && latest !== scriptIn(document) && !document.querySelector('dialog[open]')) window.location.reload()
  } catch {
    // Offline: stay on this version
  }
}

export function watchForUpdates() {
  document.addEventListener('visibilitychange', checkForUpdate)
}
