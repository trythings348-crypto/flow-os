const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100

export const sum = (values) => round2(values.reduce((total, value) => total + value, 0))

/** ₪1,250 or ₪1,250.50, with the minus sign first */
export function formatMoney(value) {
  const amount = round2(value)
  const digits = Number.isInteger(amount) ? number.format(Math.abs(amount)) : money.format(Math.abs(amount))
  return `${amount < 0 ? '−' : ''}₪${digits}`
}

export const formatHours = (hours) => number.format(round2(hours))

export const hoursLabel = (hours) => (round2(hours) === 1 ? 'שעה' : `${formatHours(hours)} שעות`)

// Keeps a left-to-right run (a time range, an amount) in order inside Hebrew plain text.
export const ltr = (text) => `\u2066${text}\u2069`

/** Cleans what was typed into an amount field: digits, one decimal point, two decimals. */
export function cleanAmount(text) {
  const [whole, ...rest] = text.replace(/,/g, '.').replace(/[^\d.]/g, '').split('.')
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, 7)
  return rest.length ? `${digits || '0'}.${rest.join('').slice(0, 2)}` : digits
}

export const toAmount = (text) => round2(Number(text) || 0)
