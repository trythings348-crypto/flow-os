import { useRef, useState } from 'react'
import Sheet from '../components/Sheet.jsx'
import { CategoryTiles, SubTagRow } from '../components/categories.jsx'
import { AmountInput, Button, DeleteButton, Field, FieldError, Pills } from '../components/ui.jsx'
import { CASH_IN_SOURCES, subTagsOf } from '../lib/constants.js'
import { today } from '../lib/dates.js'
import { toAmount } from '../lib/format.js'
import { deleteTransaction, saveTransaction } from '../lib/store.js'

/** Adds or edits an expense (direction "out") or a cash-in (direction "in"). */
export default function TransactionSheet({
  transaction,
  direction = transaction?.direction,
  settings,
  onClose,
  onSaved,
  notify,
}) {
  const isExpense = direction === 'out'
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '')
  const [category, setCategory] = useState(transaction?.category ?? (isExpense ? '' : CASH_IN_SOURCES[0]))
  const [subTag, setSubTag] = useState(transaction?.sub_category ?? null)
  const [note, setNote] = useState(transaction?.note ?? '')
  const [date, setDate] = useState(transaction?.tx_date ?? today())
  const [tried, setTried] = useState(false)
  const amountField = useRef(null)

  // What the entry already has stays a choice, even if it is not on the list (an "איזון ארנק" entry, a removed tag)
  const withCurrent = (options, current) => (current && !options.includes(current) ? [...options, current] : options)
  const subTags = subTagsOf(settings)[category]

  const chooseCategory = (next) => {
    if (next === category) return
    setCategory(next)
    setSubTag(next === transaction?.category ? transaction.sub_category : null)
  }

  const title = transaction
    ? isExpense ? 'עריכת הוצאה' : 'עריכת הכנסה'
    : isExpense ? 'הוצאה חדשה' : 'הוסף מזומן'

  const save = () => {
    setTried(true)
    if (!toAmount(amount)) amountField.current.focus()
    if (!toAmount(amount) || !category || !date) return
    const saved = saveTransaction({
      ...transaction,
      direction,
      amount: toAmount(amount),
      category,
      sub_category: subTag,
      note: note.trim(),
      tx_date: date,
    })
    onSaved(saved)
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

      {isExpense ? (
        <div className="flex flex-col gap-3">
          <CategoryTiles value={category} onChange={chooseCategory} error={tried && !category && 'צריך לבחור קטגוריה'} />
          {subTags ? (
            <SubTagRow
              key={category}
              category={category}
              options={withCurrent(subTags, category === transaction?.category ? transaction.sub_category : null)}
              value={subTag}
              onChange={setSubTag}
            />
          ) : (
            // Holds the row's place, so the tiles don't move under the thumb
            <p className="grid h-11 place-items-center text-sm text-muted">{category}</p>
          )}
        </div>
      ) : (
        <Pills
          label="מקור"
          options={withCurrent(CASH_IN_SOURCES, transaction?.category)}
          value={category}
          onChange={setCategory}
        />
      )}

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
