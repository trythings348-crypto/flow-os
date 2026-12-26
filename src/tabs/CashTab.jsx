import { Link2, Plus, Scale } from 'lucide-react'
import { Button, CategoryBars, Empty, FloatingAction, Money } from '../components/ui.jsx'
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

export default function CashTab({ month, shifts, transactions, open }) {
  const balance = walletBalance(transactions)
  const { list, cashOut, categories } = monthCash(transactions, month)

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

      {categories.length > 0 && (
        <section className="mt-8 px-1" aria-label="הוצאות לפי קטגוריה">
          <CategoryBars categories={categories} renderValue={({ amount }) => <Money value={amount} tone="muted" />} />
        </section>
      )}

      {list.length === 0 ? (
        <Empty>אין תנועות החודש</Empty>
      ) : (
        <div className="mt-8 flex flex-col gap-6">
          {groupByDate(list).map(([date, items]) => (
            <section key={date}>
              <h2 className="mb-2 px-1 text-sm text-muted">{dayTitle(date)}</h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {items.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      className="flex min-h-15 w-full items-center justify-between gap-4 px-4 py-2.5 text-start active:bg-raised"
                      onClick={() => edit(tx)}
                    >
                      <span className="min-w-0">
                        <span className="block text-[17px]">{tx.category}</span>
                        {tx.note && (
                          <span className="flex items-center gap-1.5 text-sm text-muted">
                            {tx.shift_id && <Link2 size={14} className="shrink-0" aria-label="ממשמרת" />}
                            <span className="truncate">{tx.note}</span>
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
