import { buildIcs, encodeShift } from './ics.js'

const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches

function download(file) {
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const icsFile = (shift) => new File([buildIcs(shift)], `${shift.shift_date}.ics`, { type: 'text/calendar' })

/** Hands the .ics file to the share sheet, or downloads it where files can't be shared. */
export async function shareIcs(shift) {
  const files = [icsFile(shift)]
  if (!navigator.canShare?.({ files })) return download(files[0])
  try {
    await navigator.share({ files })
  } catch (error) {
    if (error.name !== 'AbortError') download(files[0])
  }
}

/**
 * Opens the shift in Apple Calendar. Call it straight from a tap.
 * Returns true when it went through the web address, where a fallback is worth offering.
 */
export function addToCalendar(shift) {
  if (!isIOS) {
    download(icsFile(shift))
    return false
  }
  if (!navigator.onLine) {
    shareIcs(shift)
    return false
  }

  const url = `/api/calendar?d=${encodeShift(shift)}`
  // /api is outside the manifest scope (/app/), so the installed app opens it in a Safari sheet
  // on top of itself. Loading it in the app's own view would leave a blank screen.
  if (isStandalone()) window.open(url, '_blank')
  else window.location.assign(url)
  return true
}

const FEED = '/api/feed'
const SUBSCRIBED = 'flow-os:calendar'

/** The address to paste into a calendar app by hand. */
export const feedUrl = () => `${window.location.origin}${FEED}`

/** Opens Apple Calendar's own "subscribe" window, on iPhone and on Mac. */
export function subscribeToCalendar() {
  try {
    localStorage.setItem(SUBSCRIBED, '1')
  } catch {
    // Only decides which button comes first after saving
  }
  window.location.assign(`webcal://${window.location.host}${FEED}`)
}

/** True once "subscribe" was tapped on this device. The app can't see whether it was confirmed. */
export function hasSubscribed() {
  try {
    return localStorage.getItem(SUBSCRIBED) === '1'
  } catch {
    return false
  }
}
