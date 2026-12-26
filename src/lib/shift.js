import { addDays } from './dates.js'
import { formatHours, formatMoney, hoursLabel, ltr, round2 } from './format.js'

const israelClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jerusalem',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
})

function israelOffset(utc) {
  const part = Object.fromEntries(israelClock.formatToParts(utc).map((p) => [p.type, Number(p.value)]))
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - utc
}

function israelToUtc(date, time) {
  const wall = Date.parse(`${date}T${time}:00Z`)
  const guess = wall - israelOffset(wall)
  return wall - israelOffset(guess)
}

/** A work_shifts row as Supabase returns it: times carry seconds, and amounts can arrive as text. */
export const shiftFromRow = (row) => ({
  ...row,
  start_time: row.start_time.slice(0, 5),
  end_time: row.end_time.slice(0, 5),
  hourly_rate: Number(row.hourly_rate),
  global_pay: Number(row.global_pay),
  cash_bonus: Number(row.cash_bonus),
})

/** The date the shift ends on: the next day when the end time is not after the start time. */
export const endDate = ({ shift_date, start_time, end_time }) =>
  end_time > start_time ? shift_date : addDays(shift_date, 1)

/** The moments the shift starts and ends, read as Israel time. */
export const shiftTimes = (shift) => ({
  start: new Date(israelToUtc(shift.shift_date, shift.start_time)),
  end: new Date(israelToUtc(endDate(shift), shift.end_time)),
})

/** Minutes actually worked, so the two nights a year when the clock moves also come out right. */
export function shiftMinutes(shift) {
  const { shift_date, start_time, end_time } = shift
  if (!shift_date || !start_time || !end_time || start_time === end_time) return 0
  const { start, end } = shiftTimes(shift)
  return Math.max(0, Math.round((end - start) / 60000))
}

/** True when daylight saving time starts or ends during the shift. */
export function crossesClockChange(shift) {
  const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  if (!shiftMinutes(shift)) return false
  const onTheClock = (minutes(shift.end_time) - minutes(shift.start_time) + 1440) % 1440
  return onTheClock !== shiftMinutes(shift)
}

export function shiftPay(shift) {
  const minutes = shiftMinutes(shift)
  const base = shift.pay_type === 'global' ? shift.global_pay : round2((shift.hourly_rate * minutes) / 60)
  return { minutes, hours: minutes / 60, base, bonus: shift.cash_bonus, total: round2(base + shift.cash_bonus) }
}

export const timeRange = (shift) => `${shift.start_time}–${shift.end_time}`

/** The calendar event's description, one fact per line. */
export function describeShift(shift) {
  const { hours, base, bonus, total } = shiftPay(shift)
  const lines = [`שעות: ${ltr(timeRange(shift))} (${hoursLabel(hours)})`]

  lines.push(
    shift.pay_type === 'global'
      ? `שכר גלובלי: ${ltr(formatMoney(base))}`
      : `שכר שעתי: ${ltr(`${formatMoney(shift.hourly_rate)} × ${formatHours(hours)} = ${formatMoney(base)}`)}`,
  )
  if (bonus > 0) lines.push(`בונוס / טיפ במזומן: ${ltr(formatMoney(bonus))}`, `סה״כ: ${ltr(formatMoney(total))}`)
  if (shift.notes) lines.push('', `הערות: ${shift.notes}`)
  return lines.join('\n')
}
