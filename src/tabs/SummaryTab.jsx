import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { CategoryBreakdown } from '../components/categories.jsx'
import { Button, Money } from '../components/ui.jsx'
import { copyText } from '../lib/clipboard.js'
import { formatHours } from '../lib/format.js'
import { monthCash, monthWork, summaryText, workNet } from '../lib/summary.js'

function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 text-[15px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

export default function SummaryTab({ month, shifts, transactions, notify }) {
  const work = monthWork(shifts, month)
  const cash = monthCash(transactions, month)
  const { expenses, net } = workNet(work, cash)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (await copyText(summaryText(month, work, cash))) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      notify('ההעתקה נכשלה, אפשר לנסות שוב')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="card px-5 pt-5 pb-2.5">
        <h1 className="text-sm text-muted">הכנסות עבודה</h1>
        <Money value={work.total} tone="income" className="mt-1 block text-right text-4xl font-semibold tracking-tight" />
        <dl className="mt-4 divide-y divide-line">
          <Row label="שכר בסיס">
            <Money value={work.base} />
          </Row>
          <Row label="בונוסים וטיפים במזומן">
            <Money value={work.bonus} />
          </Row>
          <Row label="סה״כ שעות">{formatHours(work.hours)}</Row>
          <Row label="ממוצע לשעה">
            <Money value={work.average} />
          </Row>
          <Row label="מספר אירועים">{work.list.length}</Row>
          <Row label="הוצאות עבודה">
            <Money value={-expenses} tone={expenses ? 'expense' : 'plain'} />
          </Row>
        </dl>
        <p className="flex items-baseline justify-between gap-4 border-t border-line py-3.5 text-[17px] font-semibold">
          נטו עבודה
          <Money value={net} tone={net < 0 ? 'expense' : 'income'} className="text-xl" />
        </p>
      </section>

      <section className="card px-5 pt-5 pb-2.5">
        <h1 className="text-sm text-muted">תזרים מזומן נטו</h1>
        <Money
          value={cash.net}
          plus={cash.net > 0}
          className="mt-1 block text-right text-4xl font-semibold tracking-tight"
        />
        <dl className="mt-4 divide-y divide-line">
          <Row label="מזומן שנכנס">
            <Money value={cash.cashIn} tone="income" />
          </Row>
          <Row label="מזומן שיצא">
            <Money value={cash.cashOut} tone="expense" />
          </Row>
        </dl>
        {cash.cashOut > 0 && (
          <div className="border-t border-line pt-3 pb-1">
            <CategoryBreakdown categories={cash.categories} />
          </div>
        )}
      </section>

      <Button className="w-full" onClick={copy}>
        {copied ? <Check size={20} aria-hidden /> : <Copy size={20} aria-hidden />}
        {copied ? 'הסיכום הועתק' : 'העתק סיכום חודשי'}
      </Button>
    </div>
  )
}
