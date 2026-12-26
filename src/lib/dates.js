// Dates travel as 'YYYY-MM-DD' strings and months as 'YYYY-MM', so no time zone can shift them.
const MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
]
const DAYS = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת']

const pad = (n) => String(n).padStart(2, '0')

export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const monthOf = (date) => date.slice(0, 7)

export function shiftMonth(month, delta) {
  const [year, m] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, m - 1 + delta, 1))
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`
}

export function addDays(date, days) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

export function monthLabel(month) {
  const [year, m] = month.split('-').map(Number)
  return `${MONTHS[m - 1]} ${year}`
}

export function dayName(date) {
  return DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
}

/** 25 בדצמבר */
export function dayAndMonth(date) {
  const [, month, day] = date.split('-').map(Number)
  return `${day} ב${MONTHS[month - 1]}`
}

/** 25.12 */
export function shortDate(date) {
  const [, month, day] = date.split('-').map(Number)
  return `${day}.${month}`
}
