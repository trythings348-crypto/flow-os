import { describeShift, endDate } from './shift.js'

// Israel: summer time from the Friday before the last Sunday of March to the last Sunday of October.
const TIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:Asia/Jerusalem',
  'BEGIN:DAYLIGHT',
  'DTSTART:20130329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=23,24,25,26,27,28,29;BYDAY=FR',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0300',
  'TZNAME:IDT',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'DTSTART:20131027T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'TZOFFSETFROM:+0300',
  'TZOFFSETTO:+0200',
  'TZNAME:IST',
  'END:STANDARD',
  'END:VTIMEZONE',
]

const escapeText = (text) =>
  text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n')

const localStamp = (date, time) => `${date.replaceAll('-', '')}T${time.replace(':', '')}00`

const utcStamp = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

const encoder = new TextEncoder()

/** RFC 5545 3.1: at most 75 bytes a line, without splitting a Hebrew letter (2 bytes). */
function fold(line) {
  const lines = []
  let current = ''
  let bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) {
      lines.push(current)
      current = ' '
      bytes = 1
    }
    current += char
    bytes += size
  }
  return [...lines, current].join('\r\n')
}

/** Lets a calendar app tell an edited event from the copy it already has. */
function revision({ created_at, updated_at }) {
  if (!created_at || !updated_at) return []
  const seconds = Math.floor((new Date(updated_at) - new Date(created_at)) / 1000)
  return [`LAST-MODIFIED:${utcStamp(new Date(updated_at))}`, `SEQUENCE:${Math.max(0, seconds)}`]
}

const eventLines = (shift, now) => [
  'BEGIN:VEVENT',
  `UID:${shift.id}@flow-os`,
  `DTSTAMP:${utcStamp(now)}`,
  ...revision(shift),
  `DTSTART;TZID=Asia/Jerusalem:${localStamp(shift.shift_date, shift.start_time)}`,
  `DTEND;TZID=Asia/Jerusalem:${localStamp(endDate(shift), shift.end_time)}`,
  `SUMMARY:${escapeText(shift.title)}`,
  ...(shift.location ? [`LOCATION:${escapeText(shift.location)}`] : []),
  `DESCRIPTION:${escapeText(describeShift(shift))}`,
  'END:VEVENT',
]

function calendar(shifts, now, properties = []) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Flow OS//Flow OS 1.0//HE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...properties,
    ...TIMEZONE,
    ...shifts.flatMap((shift) => eventLines(shift, now)),
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}

/** One shift, to add once. */
export const buildIcs = (shift, now = new Date()) => calendar([shift], now)

/** Every shift, for a calendar subscription that Apple Calendar keeps up to date. */
export const buildFeed = (shifts, now = new Date()) =>
  calendar(shifts, now, [
    'X-WR-CALNAME:משמרות',
    'X-WR-TIMEZONE:Asia/Jerusalem',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
  ])

/** Packs a shift into a URL-safe string for /api/calendar. */
export function encodeShift(shift) {
  const { id, title, location, shift_date, start_time, end_time, pay_type, hourly_rate, global_pay, cash_bonus, notes } =
    shift
  const json = JSON.stringify([
    id, title, location, shift_date, start_time, end_time, pay_type, hourly_rate, global_pay, cash_bonus, notes,
  ])
  const binary = Array.from(encoder.encode(json), (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Unpacks and checks a shift from the URL. Throws when anything is off. */
export function decodeShift(text) {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  const json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
  const [id, title, location, shift_date, start_time, end_time, pay_type, hourly_rate, global_pay, cash_bonus, notes] =
    JSON.parse(json)

  const valid =
    /^[\w-]{1,64}$/.test(id) &&
    /^\d{4}-\d{2}-\d{2}$/.test(shift_date) &&
    [start_time, end_time].every((time) => /^\d{2}:\d{2}$/.test(time)) &&
    ['hourly', 'global'].includes(pay_type) &&
    [title, location, notes].every((value) => typeof value === 'string') &&
    [hourly_rate, global_pay, cash_bonus].every(Number.isFinite)
  if (!valid) throw new Error('Invalid shift')

  return { id, title, location, shift_date, start_time, end_time, pay_type, hourly_rate, global_pay, cash_bonus, notes }
}
