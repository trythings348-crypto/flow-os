import { Link2, Plus, Scale } from 'lucide-react'
import { CategoryBadge, CategoryBreakdown, CategoryFilter } from '../components/categories.jsx'
import { Button, Empty, FloatingAction, Money } from '../components/ui.jsx'
import { dayAndMonth, dayName, today } from '../lib/dates.js'
import { monthCash, walletBalance } from '../lib/summary.js'

function groupByDate(list) {
  const groups = new Map()
  for (const tx of list.toReversed()) {
    groups.set(tx.tx_date, [...(groups.get(tx.tx_date) ?? []), tx])
  }
  return [...groups]
}

function dayTitle(date) {
  if (date === today()) return 'היום'
  return `${dayName(date)}, ${dayAndMonth(date)}${date > today() ? ' (עתידי)' : ''}`
}

export default function CashTab({ month, shifts, transactions, open, filter, onFilter }) {
  const balance = walletBalance(transactions)
  const { list, cashOut, categories } = monthCash(transactions, month)
  const shown = filter ? list.filter((tx) => tx.direction === 'out' && tx.category === filter) : list
  const subtotal = categories.find((item) => item.name === filter)?.amount

  // A tip that came from a shift is edited on the shift, so the two always agree.
  const edit = (tx) => {
    const shift = tx.shift_id && shifts.find((item) => item.id === tx.shift_id)
    if (shift) open('shift', { shift })
    else open('transaction', { transaction: tx })
  }

  return (
    <>
      <section className="card p-5">
        <h1 className="text-sm text-muted">יתרת מזומן בארנק</h1>
        <Money value={balance} className="mt-1 block text-right text-5xl font-semibold tracking-tight" />
        <p className="mt-3 text-[15px] text-muted">
          הוצאות החודש <Money value={cashOut} tone={cashOut ? 'expense' : 'muted'} className="ms-1 font-medium" />
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="secondary" className="h-12 text-[15px]" onClick={() => open('transaction', { direction: 'in' })}>
            <Plus size={18} className="text-income" aria-hidden />
            הוסף מזומן
          </Button>
          <Button variant="secondary" className="h-12 text-[15px]" onClick={() => open('reconcile')}>
            <Scale size={18} className="text-muted" aria-hidden />
            איזון ארנק
          </Button>
        </div>
      </section>

      {cashOut > 0 && (
        <section className="mt-6 px-1" aria-label="הוצאות לפי קטגוריה">
          <CategoryBreakdown categories={categories} />
        </section>
      )}

      {list.length === 0 ? (
        <Empty>אין תנועות החודש</Empty>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          <div>
            <CategoryFilter value={filter} onChange={onFilter} />
            {filter && (
              <p className="mt-4 flex items-baseline justify-between px-1 text-[15px] text-muted">
                סה״כ {filter} החודש
                <Money value={subtotal} className="text-xl font-semibold text-text" />
              </p>
            )}
          </div>
          {shown.length === 0 && <Empty>אין הוצאות {filter} החודש</Empty>}
          {groupByDate(shown).map(([date, items]) => (
            <section key={date}>
              <h2 className="mb-2 px-1 text-sm text-muted">{dayTitle(date)}</h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {items.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      className="flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-start active:bg-raised"
                      onClick={() => edit(tx)}
                    >
                      <CategoryBadge name={tx.category} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px]">{tx.sub_category ?? tx.category}</span>
                        {(tx.sub_category || tx.note) && (
                          <span className="flex items-center gap-1.5 text-sm text-muted">
                            {tx.shift_id && <Link2 size={14} className="shrink-0" aria-label="ממשמרת" />}
                            <span className="truncate">{[tx.sub_category && tx.category, tx.note].filter(Boolean).join(' · ')}</span>
                          </span>
                        )}
                      </span>
                      {tx.direction === 'in' ? (
                        <Money value={tx.amount} plus tone="income" className="text-[17px] font-medium" />
                      ) : (
                        <Money value={-tx.amount} className="text-[17px] font-medium" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <FloatingAction onClick={() => open('transaction', { direction: 'out' })}>הוצאה חדשה</FloatingAction>
    </>
  )
}
