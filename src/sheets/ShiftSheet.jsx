import { useState } from 'react'
import Sheet from '../components/Sheet.jsx'
import { AmountInput, Button, DeleteButton, Field, Money, Segmented, Toggle } from '../components/ui.jsx'
import { today } from '../lib/dates.js'
import { hoursLabel, toAmount } from '../lib/format.js'
import { crossesClockChange, endDate, shiftPay } from '../lib/shift.js'
import { deleteShift, saveShift } from '../lib/store.js'

const PAY_TYPES = [
  { value: 'hourly', label: 'שעתי' },
  { value: 'global', label: 'גלובלי' },
]

const amountText = (value) => (value ? String(value) : '')

/** A new shift starts from the hours and pay of the last one logged. */
function initialForm(shift, shifts) {
  const last = shifts.reduce((latest, item) => (!latest || item.created_at > latest.created_at ? item : latest), null)
  const source = shift ?? last
  return {
    title: shift?.title ?? '',
    location: shift?.location ?? '',
    shift_date: shift?.shift_date ?? today(),
    start_time: source?.start_time ?? '18:00',
    end_time: source?.end_time ?? '02:00',
    pay_type: source?.pay_type ?? 'hourly',
    hourly_rate: amountText(source?.hourly_rate),
    global_pay: amountText(source?.global_pay),
    cash_bonus: amountText(shift?.cash_bonus),
    bonus_to_wallet: shift?.bonus_to_wallet ?? last?.bonus_to_wallet ?? false,
    notes: shift?.notes ?? '',
  }
}

export default function ShiftSheet({ shift, shifts, onClose, onSaved, notify }) {
  const [form, setForm] = useState(() => initialForm(shift, shifts))
  const [tried, setTried] = useState(false)

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }))
  const bind = (key) => ({ value: form[key], onChange: (event) => set(key)(event.target.value) })

  const draft = {
    ...shift,
    ...form,
    title: form.title.trim(),
    location: form.location.trim(),
    notes: form.notes.trim(),
    hourly_rate: toAmount(form.hourly_rate),
    global_pay: toAmount(form.global_pay),
    cash_bonus: toAmount(form.cash_bonus),
  }
  const { minutes, hours, total } = shiftPay(draft)

  const save = () => {
    setTried(true)
    if (!draft.title || !draft.shift_date || !minutes) return
    onSaved(saveShift(draft))
  }

  const remove = () => {
    const undo = deleteShift(shift.id)
    onClose()
    notify('המשמרת נמחקה', { label: 'ביטול', run: undo })
  }

  return (
    <Sheet
      title={shift ? 'עריכת משמרת / אירוע' : 'הוסף משמרת / אירוע'}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <Button type="submit" className="flex-1">
            שמירה
          </Button>
          {shift && <DeleteButton onClick={remove} />}
        </>
      }
    >
      <Field label="שם אירוע / עבודה" error={tried && !draft.title && 'צריך להזין שם'}>
        <input
          type="text"
          className="field"
          placeholder="אירוע בר"
          maxLength={120}
          enterKeyHint="done"
          data-autofocus={shift ? undefined : true}
          {...bind('title')}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="מיקום" optional>
          <input type="text" className="field" maxLength={200} enterKeyHint="done" {...bind('location')} />
        </Field>
        <Field label="תאריך" error={tried && !form.shift_date && 'צריך לבחור תאריך'}>
          <input type="date" className="field" {...bind('shift_date')} />
        </Field>
      </div>

      <div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="שעת התחלה">
            <input type="time" className="field" {...bind('start_time')} />
          </Field>
          <Field label="שעת סיום">
            <input type="time" className="field" {...bind('end_time')} />
          </Field>
        </div>
        <p className={`mt-2 text-sm ${tried && !minutes ? 'text-expense' : 'text-muted'}`}>
          {minutes ? (
            <>
              סה״כ {hoursLabel(hours)}
              {endDate(draft) !== draft.shift_date && ', מסתיים למחרת'}
              {crossesClockChange(draft) && ', כולל הזזת השעון'}
            </>
          ) : (
            'צריך להזין שעת התחלה ושעת סיום שונות'
          )}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Segmented label="סוג שכר" options={PAY_TYPES} value={form.pay_type} onChange={set('pay_type')} />
        {form.pay_type === 'hourly' ? (
          <Field label="שכר לשעה ₪">
            <AmountInput value={form.hourly_rate} onChange={set('hourly_rate')} />
          </Field>
        ) : (
          <Field label="שכר לאירוע ₪">
            <AmountInput value={form.global_pay} onChange={set('global_pay')} />
          </Field>
        )}
      </div>

      <div>
        <Field label="בונוס / טיפ במזומן ₪" optional>
          <AmountInput value={form.cash_bonus} onChange={set('cash_bonus')} />
        </Field>
        {draft.cash_bonus > 0 && (
          <div className="mt-2">
            <Toggle label="הוסף גם לארנק המזומן" checked={form.bonus_to_wallet} onChange={set('bonus_to_wallet')} />
          </div>
        )}
      </div>

      <Field label="הערות" optional>
        <textarea className="field h-auto resize-none py-3" rows={2} maxLength={1000} {...bind('notes')} />
      </Field>

      <div className="flex items-baseline justify-between">
        <span className="text-muted">סה״כ שכר</span>
        <Money value={total} className="text-2xl font-semibold" />
      </div>
    </Sheet>
  )
}
