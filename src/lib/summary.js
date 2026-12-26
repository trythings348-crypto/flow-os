import { GAP_CATEGORY } from './constants.js'
import { dayName, monthLabel, monthOf, shortDate, today } from './dates.js'
import { formatHours, formatMoney, hoursLabel, ltr, round2, sum } from './format.js'
import { shiftPay, timeRange } from './shift.js'

const byDate = (key) => (a, b) => a[key].localeCompare(b[key]) || a.created_at.localeCompare(b.created_at)

/** Cash in the wallet now. Entries dated later than today wait for their day. */
export function walletBalance(transactions, now = today()) {
  return sum(transactions.filter((tx) => tx.tx_date <= now).map((tx) => (tx.direction === 'in' ? tx.amount : -tx.amount)))
}

export function monthCash(transactions, month) {
  const list = transactions.filter((tx) => monthOf(tx.tx_date) === month).sort(byDate('tx_date'))
  const total = (direction) => sum(list.filter((tx) => tx.direction === direction).map((tx) => tx.amount))
  const cashIn = total('in')
  const cashOut = total('out')

  const totals = new Map()
  for (const tx of list) {
    if (tx.direction === 'out') totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount)
  }
  const categories = [...totals]
    .map(([name, amount]) => ({ name, amount: round2(amount), share: amount / cashOut }))
    .sort((a, b) => b.amount - a.amount)

  return { list, cashIn, cashOut, net: round2(cashIn - cashOut), categories }
}

export function monthWork(shifts, month) {
  const list = shifts
    .filter((shift) => monthOf(shift.shift_date) === month)
    .sort((a, b) => a.shift_date.localeCompare(b.shift_date) || a.start_time.localeCompare(b.start_time))
  const pays = list.map(shiftPay)
  const hours = pays.reduce((total, pay) => total + pay.minutes, 0) / 60
  const base = sum(pays.map((pay) => pay.base))
  const bonus = sum(pays.map((pay) => pay.bonus))
  const total = round2(base + bonus)
  return { list, hours, base, bonus, total, average: hours ? round2(total / hours) : 0 }
}

export const formatShare = (share) => (share > 0 && share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`)

/** The monthly summary as plain text for WhatsApp or Notes. *Asterisks* are bold in WhatsApp. */
export function summaryText(month, work, cash) {
  const money = (value) => ltr(formatMoney(value))
  const lines = [`*סיכום ${monthLabel(month)}*`, '', '*עבודה*']

  if (work.list.length) {
    for (const shift of work.list) {
      const { hours, total } = shiftPay(shift)
      const place = shift.location ? `, ${shift.location}` : ''
      lines.push(
        `• ${dayName(shift.shift_date)} ${shortDate(shift.shift_date)}: ${shift.title}${place}`,
        `  ${ltr(timeRange(shift))}, ${hoursLabel(hours)}, ${money(total)}`,
      )
    }
    lines.push(
      '',
      `מספר אירועים: ${work.list.length}`,
      `סה״כ שעות: ${formatHours(work.hours)}`,
      `שכר בסיס: ${money(work.base)}`,
      `בונוסים וטיפים: ${money(work.bonus)}`,
      `סה״כ שכר: ${money(work.total)}`,
      `ממוצע לשעה: ${money(work.average)}`,
    )
  } else {
    lines.push('אין משמרות החודש')
  }

  lines.push('', '*מזומן*', `נכנס: ${money(cash.cashIn)}`, `יצא: ${money(cash.cashOut)}`, `נטו: ${money(cash.net)}`)

  if (cash.categories.length) {
    lines.push('', '*הוצאות לפי קטגוריה*')
    for (const { name, amount, share } of cash.categories) {
      lines.push(`• ${name}: ${money(amount)} (${ltr(formatShare(share))})`)
    }

    lines.push('', '*פירוט הוצאות*')
    for (const tx of cash.list.filter((item) => item.direction === 'out')) {
      const note = tx.note && tx.category !== GAP_CATEGORY ? ` (${tx.note})` : ''
      lines.push(`• ${shortDate(tx.tx_date)} ${tx.category}${note}: ${money(tx.amount)}`)
    }
  }
  return lines.join('\n')
}
