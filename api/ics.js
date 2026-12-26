import { createHash } from 'node:crypto'

const encoder = new TextEncoder()

const escapeText = (text) =>
  text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')

/** YYYYMMDDTHHMMSSZ */
const utcStamp = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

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

/** Builds the .ics text. An event is { uid, title, location, description, start, end }, with Dates for the times. */
export function buildCalendar(events, { properties = [], now = new Date() } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CashOS//WorkShift//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...properties,
    ...events.flatMap((event) => [
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${utcStamp(now)}`,
      ...(event.properties ?? []),
      `DTSTART:${utcStamp(event.start)}`,
      `DTEND:${utcStamp(event.end)}`,
      `SUMMARY:${escapeText(event.title)}`,
      ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
      ...(event.description ? [`DESCRIPTION:${escapeText(event.description)}`] : []),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}

/** Reads an ISO timestamp. It must end in Z or an offset, or the server would guess the time zone. */
function readTime(text) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(text)) return null
  const date = new Date(text)
  return Number.isNaN(date.getTime()) ? null : date
}

/** GET /api/ics?title=&location=&start=&end=&description= */
export function GET(request) {
  const { searchParams } = new URL(request.url, 'http://localhost')
  const text = (name) => (searchParams.get(name) ?? '').trim()

  const event = {
    title: text('title'),
    location: text('location'),
    description: text('description'),
    start: readTime(text('start')),
    end: readTime(text('end')),
  }
  if (!event.title || !event.start || !event.end || event.end <= event.start) {
    return new Response('Invalid shift', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }

  // The same shift always gets the same UID, and an edited one gets a new UID, so Calendar offers to add it.
  event.uid = `${createHash('sha256').update(JSON.stringify(event)).digest('hex').slice(0, 32)}@cash-os`

  return new Response(buildCalendar([event]), {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="shift.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
