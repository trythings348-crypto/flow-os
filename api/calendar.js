import { buildIcs, decodeShift } from '../src/lib/ics.js'

// iOS opens the native "Add Event" sheet only for a real https response with this content type.
// Blob and data: links are blocked or unreliable there, so the app opens this address instead.
export function GET(request) {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }

  let ics
  try {
    ics = buildIcs(decodeShift(new URL(request.url).searchParams.get('d')))
  } catch {
    return new Response('Invalid shift', {
      status: 400,
      headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return new Response(ics, {
    headers: {
      ...headers,
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="shift.ics"',
    },
  })
}
