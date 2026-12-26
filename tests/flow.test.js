import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as getFeed } from '../api/feed.js'
import { GET as getIcs } from '../api/ics.js'
import { icsHref } from '../src/lib/calendar.js'
import { cleanAmount, formatMoney } from '../src/lib/format.js'
import { CATEGORIES, fromV1, subTagsOf } from '../src/lib/constants.js'
import { crossesClockChange, endDate, shiftMinutes, shiftPay } from '../src/lib/shift.js'
import { monthCash, monthWork, summaryText, walletBalance, workNet } from '../src/lib/summary.js'

const shift = (changes) => ({
  id: 'a1b2c3',
  title: 'אירוע בר',
  location: '',
  shift_date: '2026-12-24',
  start_time: '18:00',
  end_time: '02:00',
  pay_type: 'hourly',
  hourly_rate: 60,
  global_pay: 0,
  cash_bonus: 0,
  bonus_to_wallet: false,
  notes: '',
  created_at: '2026-12-24T10:00:00Z',
  ...changes,
})

const tx = (direction, amount, tx_date, category = 'אישי', sub_category = null) => ({
  id: `${direction}${amount}${tx_date}`, direction, amount, tx_date, category, sub_category, note: '', shift_id: null, created_at: '',
})

const unfold = (ics) => ics.replace(/\r\n /g, '')

describe('shift hours', () => {
  it.each([
    ['18:00', '02:00', 8],
    ['09:00', '17:30', 8.5],
    ['23:30', '00:15', 0.75],
    ['12:00', '00:00', 12],
    ['00:00', '06:00', 6],
    ['18:00', '18:00', 0],
  ])('%s to %s is %d hours', (start_time, end_time, hours) => {
    expect(shiftMinutes(shift({ start_time, end_time })) / 60).toBe(hours)
  })

  it('ends on the next day across a month and a year', () => {
    expect(endDate(shift({ shift_date: '2026-12-31' }))).toBe('2027-01-01')
    expect(endDate(shift({ start_time: '10:00', end_time: '12:00' }))).toBe('2026-12-24')
  })

  it('counts real hours on the nights the clock moves', () => {
    const autumn = shift({ shift_date: '2026-10-24', start_time: '20:00', end_time: '04:00' })
    const spring = shift({ shift_date: '2026-03-26', start_time: '20:00', end_time: '04:00' })
    expect(shiftMinutes(autumn)).toBe(9 * 60)
    expect(shiftMinutes(spring)).toBe(7 * 60)
    expect(crossesClockChange(autumn)).toBe(true)
    expect(crossesClockChange(shift())).toBe(false)
  })
})

describe('pay', () => {
  it('multiplies hourly pay by hours and adds the bonus', () => {
    expect(shiftPay(shift({ cash_bonus: 150 }))).toMatchObject({ base: 480, bonus: 150, total: 630 })
  })

  it('ignores the hourly rate for global pay', () => {
    expect(shiftPay(shift({ pay_type: 'global', global_pay: 900 })).total).toBe(900)
  })

  it('rounds to the agora', () => {
    expect(shiftPay(shift({ start_time: '10:00', end_time: '10:20', hourly_rate: 50 })).base).toBe(16.67)
  })
})

describe('amounts', () => {
  it('cleans typed text', () => {
    expect(cleanAmount('12,5')).toBe('12.5')
    expect(cleanAmount('1.239')).toBe('1.23')
    expect(cleanAmount('.5')).toBe('0.5')
    expect(cleanAmount('007a')).toBe('7')
  })

  it('formats shekels', () => {
    expect(formatMoney(1250)).toBe('₪1,250')
    expect(formatMoney(-12.5)).toBe('−₪12.50')
  })
})

describe('ics', () => {
  const full = shift({ location: 'רח׳ הרצל 5, תל אביב; קומה 2', notes: 'שורה 1\nשורה 2 & 50% + #', cash_bonus: 100 })
  const get = (address) => getIcs(new Request(`https://x.test${address}`))

  it('turns the link of a shift into an event in UTC, past midnight', async () => {
    const ics = unfold(await get(icsHref(full)).text())
    expect(ics).toContain('DTSTART:20261224T160000Z\r\n')
    expect(ics).toContain('DTEND:20261225T000000Z\r\n')
    expect(ics).not.toContain('TZID')
    expect(ics).toContain('SUMMARY:אירוע בר\r\n')
    expect(ics).toContain('LOCATION:רח׳ הרצל 5\\, תל אביב\\; קומה 2\r\n')
    expect(ics).toContain('שורה 1\\nשורה 2 & 50% + #')
  })

  it('uses summer time in summer', async () => {
    const ics = await get(icsHref(shift({ shift_date: '2026-07-01' }))).text()
    expect(ics).toContain('DTSTART:20260701T150000Z\r\n')
  })

  it('sends exactly the headers iOS needs', () => {
    const response = get(icsHref(full))
    expect(response.status).toBe(200)
    expect(Object.fromEntries(response.headers)).toEqual({
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="shift.ics"',
      'cache-control': 'no-store',
    })
  })

  it('keeps every line within 75 bytes and ends lines with CRLF', async () => {
    const ics = await get(icsHref(full)).text()
    expect(ics.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/)
    for (const line of ics.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75)
  })

  it('gives an edited shift a new UID and an unchanged one the same UID', async () => {
    const uid = async (item) => (await get(icsHref(item)).text()).match(/UID:(.*)/)[1]
    expect(await uid(full)).toBe(await uid({ ...full }))
    expect(await uid(full)).not.toBe(await uid({ ...full, start_time: '19:00' }))
  })

  it.each([
    '/api/ics',
    '/api/ics?title=a&start=2026-12-24T18:00:00&end=2026-12-24T20:00:00',
    '/api/ics?title=a&start=2026-12-24T18:00:00Z&end=2026-12-24T17:00:00Z',
  ])('rejects %s', (address) => {
    expect(get(address).status).toBe(400)
  })
})

describe('synced calendar', () => {
  const row = (changes) => ({ ...shift(changes), start_time: '18:00:00', end_time: '02:00:00', hourly_rate: '60.00' })
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status })

  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://db.test')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'key')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('lists every shift, past the page size of Supabase', async () => {
    const rows = Array.from({ length: 1001 }, (_, i) => row({ id: `s${i}` }))
    vi.stubGlobal('fetch', async (url) => {
      const { searchParams } = new URL(url)
      const offset = Number(searchParams.get('offset'))
      return reply(rows.slice(offset, offset + Number(searchParams.get('limit'))))
    })
    const response = await getFeed()
    const ics = await response.text()
    expect(response.headers.get('content-type')).toBe('text/calendar; charset=utf-8')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1001)
    expect(ics.match(/BEGIN:VCALENDAR/g)).toHaveLength(1)
    expect(ics).toContain('DTEND:20261225T000000Z\r\n')
  })

  it('marks an edited shift as newer under the same UID', async () => {
    const created_at = '2026-12-20T10:00:00Z'
    vi.stubGlobal('fetch', async () => reply([row({ created_at, updated_at: '2026-12-20T10:01:00+00:00' })]))
    const ics = await (await getFeed()).text()
    expect(ics).toContain('UID:a1b2c3@flow-os\r\n')
    expect(ics).toContain('LAST-MODIFIED:20261220T100100Z\r\nSEQUENCE:60\r\n')
  })

  it('answers with an error, never an empty calendar, when shifts cannot be read', async () => {
    vi.stubGlobal('fetch', async () => reply({}, 500))
    expect((await getFeed()).status).toBe(503)
    vi.stubEnv('VITE_SUPABASE_URL', '')
    expect((await getFeed()).status).toBe(503)
  })
})

describe('totals', () => {
  const list = [
    tx('in', 500, '2026-11-30'),
    tx('out', 0.1, '2026-12-01'),
    tx('out', 0.2, '2026-12-02', 'רכב', 'דלק'),
    tx('in', 300, '2026-12-31'),
  ]

  it('carries the balance across months and leaves out future entries', () => {
    expect(walletBalance(list, '2026-12-25')).toBe(499.7)
    expect(walletBalance(list, '2026-12-31')).toBe(799.7)
  })

  it('splits a month by category', () => {
    const cash = monthCash(list, '2026-12')
    expect(cash).toMatchObject({ cashIn: 300, cashOut: 0.3, net: 299.7 })
    expect(cash.categories.map((c) => [c.name, c.amount])).toEqual([['רכב', 0.2], ['פנאי', 0], ['אישי', 0.1], ['עבודה', 0]])
    expect(cash.categories[0].subs).toMatchObject([{ name: 'דלק', amount: 0.2 }])
    expect(cash.categories[2].subs).toMatchObject([{ name: 'ללא תגית', amount: 0.1 }])
  })

  it('writes the summary, also for an empty month', () => {
    const work = monthWork([shift({ cash_bonus: 80 })], '2026-12')
    expect(work).toMatchObject({ hours: 8, base: 480, bonus: 80, total: 560, average: 70 })
    const text = summaryText('2026-12', work, monthCash(list, '2026-12'))
    expect(text).toContain('*סיכום דצמבר 2026*')
    expect(text).toContain('אירוע בר')
    expect(text).not.toMatch(/undefined|NaN/)
    expect(summaryText('2026-01', monthWork([], '2026-01'), monthCash([], '2026-01'))).not.toMatch(/undefined|NaN/)
  })
  it('keeps wallet gaps outside the 4 categories, and in the total', () => {
    const cash = monthCash([tx('out', 75, '2026-12-01', 'רכב'), tx('out', 25, '2026-12-02', 'פער / לא מתועד')], '2026-12')
    expect(cash.categories.at(-1)).toMatchObject({ name: 'פער / לא מתועד', amount: 25, share: 0.25, subs: [] })
    expect(cash.categories.reduce((total, c) => total + c.amount, 0)).toBe(cash.cashOut)
  })

  it('takes work expenses off work income', () => {
    const work = monthWork([shift({ cash_bonus: 80 })], '2026-12')
    const cash = monthCash([tx('out', 60.5, '2026-12-01', 'עבודה', 'ציוד / חומרים'), tx('out', 9, '2026-12-01')], '2026-12')
    expect(workNet(work, cash)).toEqual({ expenses: 60.5, net: 499.5 })
    expect(workNet(monthWork([], '2026-12'), cash).net).toBe(-60.5)
    const text = summaryText('2026-12', work, cash).replace(/[\u2066\u2069]/g, '')
    expect(text).toContain('הכנסות עבודה: ₪560\nהוצאות עבודה: ₪60.50\n*נטו עבודה:* ₪499.50')
    expect(text).toContain('*עבודה:* ₪60.50 (87%)\n• 1.12 ציוד / חומרים: ₪60.50')
  })
})

describe('categories', () => {
  // The app and the SQL migration must send every v1.0 category to the same place
  it('maps v1.0 categories exactly as the migration does', () => {
    const sql = readFileSync(new URL('../supabase/migrations/v1.1.sql', import.meta.url), 'utf8')
    const rows = [...sql.matchAll(/^\s+\('([^']+)',\s+'([^']+)',\s+'([^']+)'\)/gm)].map((m) => m.slice(1))
    expect(rows.map(([old]) => old)).toEqual(['דלק', 'חניה / רכב', 'בילויים', 'אוכל', 'קניות', 'שונות'])
    for (const [old, main, sub] of rows) {
      expect(fromV1(tx('out', 5, '2026-12-01', old))).toMatchObject({ amount: 5, category: main, sub_category: sub })
      expect(CATEGORIES.find((c) => c.name === main).subTags).toContain(sub)
    }
  })

  it('leaves everything else alone', () => {
    for (const entry of [tx('in', 5, '2026-12-01', 'שונות'), tx('out', 5, '2026-12-01', 'פער / לא מתועד'), tx('out', 5, '2026-12-01')]) {
      expect(fromV1(entry)).toBe(entry)
    }
  })

  it('uses saved sub-tags, and the defaults where none were saved', () => {
    const tags = subTagsOf([{ id: 'sub_tags', value: { 'רכב': ['דלק'] } }])
    expect(tags['רכב']).toEqual(['דלק'])
    expect(tags['פנאי']).toContain('קפה')
  })
})
