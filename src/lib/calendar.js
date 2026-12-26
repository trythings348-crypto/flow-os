import { describeShift, shiftTimes } from './shift.js'

/**
 * The address of a shift's .ics file, for a plain <a target="_blank">. The Home Screen app blocks files made
 * in the page, and /api is outside the manifest scope (/app/), so iOS opens this on top of the app.
 */
export function icsHref(shift) {
  const { start, end } = shiftTimes(shift)
  const params = new URLSearchParams({
    title: shift.title,
    location: shift.location,
    start: start.toISOString(),
    end: end.toISOString(),
    description: describeShift(shift),
  })
  return `/api/ics?${params}`
}

/** Props that make a link open the shift in Apple Calendar. */
export const icsLink = (shift) => ({ href: icsHref(shift), target: '_blank', rel: 'noopener noreferrer' })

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
