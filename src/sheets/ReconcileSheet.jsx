import { useState } from 'react'
import Sheet from '../components/Sheet.jsx'
import { AmountInput, Button, FieldError, Money } from '../components/ui.jsx'
import { GAP_CATEGORY } from '../lib/constants.js'
import { today } from '../lib/dates.js'
import { round2, toAmount } from '../lib/format.js'
import { saveTransaction } from '../lib/store.js'
import { walletBalance } from '../lib/summary.js'

/** Compares the cash actually in the pocket with the balance, and logs the difference. */
export default function ReconcileSheet({ transactions, onClose, onSaved, notify }) {
  const [actual, setActual] = useState('')
  const [tried, setTried] = useState(false)
  const balance = walletBalance(transactions)
  const gap = round2(toAmount(actual) - balance)

  const save = () => {
    setTried(true)
    if (actual === '') return
    onClose()
    if (gap === 0) {
      notify('הארנק כבר מאוזן')
      return
    }
    const saved = saveTransaction({
      direction: gap > 0 ? 'in' : 'out',
      amount: Math.abs(gap),
      category: GAP_CATEGORY,
      tx_date: today(),
    })
    onSaved(saved)
    notify('הארנק אוזן')
  }

  return (
    <Sheet
      title="איזון ארנק"
      onClose={onClose}
      onSubmit={save}
      footer={
        <Button type="submit" className="flex-1">
          איזון
        </Button>
      }
    >
      <label className="block text-center">
        <span className="text-sm text-muted">כמה מזומן יש בארנק עכשיו? ₪</span>
        <AmountInput large value={actual} onChange={setActual} data-autofocus />
        {tried && actual === '' && <FieldError>צריך להזין סכום, אפשר גם 0</FieldError>}
      </label>

      <dl className="flex flex-col gap-3 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-muted">יתרה לפי הרישום</dt>
          <dd>
            <Money value={balance} />
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">{GAP_CATEGORY}</dt>
          <dd>
            {actual === '' ? (
              <span className="text-muted">–</span>
            ) : (
              <Money value={gap} plus={gap > 0} tone={gap > 0 ? 'income' : gap < 0 ? 'expense' : 'plain'} />
            )}
          </dd>
        </div>
      </dl>
    </Sheet>
  )
}
