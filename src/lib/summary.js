import { CATEGORIES, WORK_CATEGORY } from './constants.js'
import { dayName, monthLabel, monthOf, shortDate, today } from './dates.js'
import { formatHours, formatMoney, hoursLabel, ltr, round2, sum } from './format.js'
import { shiftPay, timeRange } from './shift.js'

const NO_SUB_TAG = 'ללא תגית'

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

  const expenses = list.filter((tx) => tx.direction === 'out')
  const totalsBy = (items, key) => {
    const totals = new Map()
    for (const tx of items) totals.set(tx[key] ?? '', (totals.get(tx[key] ?? '') ?? 0) + tx.amount)
    return [...totals]
      .map(([name, amount]) => ({ name, amount: round2(amount), share: amount / cashOut }))
      .sort((a, b) => b.amount - a.amount)
  }

  // Always the 4 main categories in their own order, then anything outside them ("פער / לא מתועד"),
  // so the rows add up to everything that was spent.
  const spent = totalsBy(expenses, 'category')
  const main = CATEGORIES.map(({ name }) => {
    const items = expenses.filter((tx) => tx.category === name)
    return {
      amount: 0,
      share: 0,
      ...spent.find((item) => item.name === name),
      name,
      subs: totalsBy(items, 'sub_category').map((sub) => ({ ...sub, name: sub.name || NO_SUB_TAG })),
    }
  })
  const other = spent.filter((item) => !CATEGORIES.some(({ name }) => name === item.name))
  const categories = [...main, ...other.map((item) => ({ ...item, subs: [] }))]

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

/** What is left of the month's work income after the cash spent on work. */
export function workNet(work, cash) {
  const expenses = cash.categories.find((item) => item.name === WORK_CATEGORY).amount
  return { expenses, net: round2(work.total - expenses) }
}

export const formatShare = (share) => (share > 0 && share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`)

/** The monthly summary as plain text for WhatsApp or Notes. *Asterisks* are bold in WhatsApp. */
export function summaryText(month, work, cash) {
  const money = (value) => ltr(formatMoney(value))
  const { expenses, net } = workNet(work, cash)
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
      `ממוצע לשעה: ${money(work.average)}`,
    )
  } else {
    lines.push('אין משמרות החודש')
  }
  if (work.list.length || expenses) {
    lines.push(
      '',
      `הכנסות עבודה: ${money(work.total)}`,
      `הוצאות עבודה: ${money(expenses)}`,
      `*נטו עבודה:* ${money(net)}`,
    )
  }

  lines.push('', '*מזומן*', `נכנס: ${money(cash.cashIn)}`, `יצא: ${money(cash.cashOut)}`, `נטו: ${money(cash.net)}`)

  if (cash.cashOut) lines.push('', '*הוצאות לפי קטגוריה*')
  for (const { name, amount, share } of cash.categories) {
    if (!amount) continue
    lines.push('', `*${name}:* ${money(amount)} (${ltr(formatShare(share))})`)
    for (const tx of cash.list.filter((item) => item.direction === 'out' && item.category === name)) {
      const details = [tx.sub_category, tx.note].filter(Boolean).join(', ')
      lines.push(`• ${shortDate(tx.tx_date)}${details ? ` ${details}` : ''}: ${money(tx.amount)}`)
    }
  }
  return lines.join('\n')
}
