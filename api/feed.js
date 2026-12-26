import { buildFeed } from '../src/lib/ics.js'
import { shiftFromRow } from '../src/lib/shift.js'

const PAGE = 1000 // Supabase returns at most this many rows at a time

async function allShifts() {
  const { VITE_SUPABASE_URL: base, VITE_SUPABASE_ANON_KEY: key } = process.env
  if (!base || !key) throw new Error('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set')

  const rows = []
  for (;;) {
    const url = new URL('/rest/v1/work_shifts', base)
    url.search = new URLSearchParams({ select: '*', order: 'id', limit: PAGE, offset: rows.length })
    const response = await fetch(url, { headers: { apikey: key }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`Supabase answered ${response.status}`)
    const page = await response.json()
    rows.push(...page)
    if (page.length < PAGE) return rows.map(shiftFromRow)
  }
}

// The calendar that Apple Calendar subscribes to and downloads again on its own schedule.
export async function GET() {
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
  try {
    const ics = buildFeed(await allShifts())
    return new Response(ics, { headers: { ...headers, 'Content-Type': 'text/calendar; charset=utf-8' } })
  } catch (error) {
    // An error keeps the events already in the calendar. An empty calendar would erase them.
    console.error('Calendar feed failed', error)
    return new Response('Calendar unavailable', {
      status: 503,
      headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}
