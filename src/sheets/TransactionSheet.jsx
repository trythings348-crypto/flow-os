import { useRef, useState } from 'react'
import Sheet from '../components/Sheet.jsx'
import { AmountInput, Button, DeleteButton, Field, FieldError, Pills } from '../components/ui.jsx'
import { CASH_IN_SOURCES, EXPENSE_CATEGORIES } from '../lib/constants.js'
import { today } from '../lib/dates.js'
import { toAmount } from '../lib/format.js'
import { deleteTransaction, saveTransaction } from '../lib/store.js'

/** Adds or edits an expense (direction "out") or a cash-in (direction "in"). */
export default function TransactionSheet({ transaction, direction = transaction?.direction, onClose, onSaved, notify }) {
  const isExpense = direction === 'out'
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '')
  const [category, setCategory] = useState(transaction?.category ?? (isExpense ? '' : CASH_IN_SOURCES[0]))
  const [note, setNote] = useState(transaction?.note ?? '')
  const [date, setDate] = useState(transaction?.tx_date ?? today())
  const [tried, setTried] = useState(false)
  const amountField = useRef(null)

  const defaults = isExpense ? EXPENSE_CATEGORIES : CASH_IN_SOURCES
  // An entry made by "איזון ארנק" keeps its own category as a choice
  const options = transaction && !defaults.includes(transaction.category) ? [...defaults, transaction.category] : defaults

  const title = transaction
    ? isExpense ? 'עריכת הוצאה' : 'עריכת הכנסה'
    : isExpense ? 'הוצאה חדשה' : 'הוסף מזומן'

  const save = () => {
    setTried(true)
    if (!toAmount(amount)) amountField.current.focus()
    if (!toAmount(amount) || !category || !date) return
    saveTransaction({ ...transaction, direction, amount: toAmount(amount), category, note: note.trim(), tx_date: date })
    onSaved(date)
    onClose()
    notify('נשמר')
  }

  const remove = () => {
    const undo = deleteTransaction(transaction.id)
    onClose()
    notify('נמחק', { label: 'ביטול', run: undo })
  }

  return (
    <Sheet
      title={title}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <Button type="submit" className="flex-1">
            שמירה
          </Button>
          {transaction && <DeleteButton onClick={remove} />}
        </>
      }
    >
      <label className="block text-center">
        <span className="text-sm text-muted">סכום ₪</span>
        <AmountInput
          large
          ref={amountField}
          value={amount}
          onChange={setAmount}
          data-autofocus={transaction ? undefined : true}
        />
        {tried && !toAmount(amount) && <FieldError>צריך להזין סכום</FieldError>}
      </label>

      <Pills
        label={isExpense ? 'קטגוריה' : 'מקור'}
        options={options}
        value={category}
        onChange={setCategory}
        error={tried && !category && 'צריך לבחור קטגוריה'}
      />

      <div className="grid grid-cols-2 gap-3">
        <Field label="הערה" optional>
          <input
            type="text"
            className="field"
            maxLength={200}
            enterKeyHint="done"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
        <Field label="תאריך" error={tried && !date && 'צריך לבחור תאריך'}>
          <input type="date" className="field" value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
      </div>
    </Sheet>
  )
}
