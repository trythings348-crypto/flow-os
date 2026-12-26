import { CalendarPlus, CalendarSync, Pencil, Trash2 } from 'lucide-react'
import { Empty, FloatingAction, Money } from '../components/ui.jsx'
import { dayAndMonth, dayName } from '../lib/dates.js'
import { formatHours, hoursLabel } from '../lib/format.js'
import { shiftPay, timeRange } from '../lib/shift.js'
import { deleteShift, hasCloud } from '../lib/store.js'
import { monthWork } from '../lib/summary.js'

function Stat({ label, children }) {
  return (
    <div className="min-w-0 px-2 text-center">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-semibold">{children}</dd>
    </div>
  )
}

const iconButton = 'grid size-11 place-items-center rounded-full text-muted active:bg-raised'

function ShiftCard({ shift, onExport, onEdit, onDelete }) {
  const { hours, total } = shiftPay(shift)
  return (
    <li className="card ps-4 pe-2 pt-4 pb-1.5">
      <div className="flex items-start justify-between gap-4 pe-2">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {dayName(shift.shift_date)}, {dayAndMonth(shift.shift_date)}
          </p>
          <h2 className="mt-1 text-[17px] font-semibold wrap-anywhere">{shift.title}</h2>
          {shift.location && <p className="mt-0.5 text-[15px] text-muted wrap-anywhere">{shift.location}</p>}
        </div>
        <Money value={total} className="text-xl font-semibold" />
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-[15px]">
          <bdi dir="ltr">{timeRange(shift)}</bdi> • {hoursLabel(hours)}
        </p>
        <div className="flex shrink-0">
          <button type="button" className={iconButton} aria-label="הוסף ליומן אפל" onClick={onExport}>
            <CalendarPlus size={20} className="text-text" />
          </button>
          <button type="button" className={iconButton} aria-label="עריכה" onClick={onEdit}>
            <Pencil size={18} />
          </button>
          <button type="button" className={iconButton} aria-label="מחיקה" onClick={onDelete}>
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </li>
  )
}

export default function WorkTab({ month, shifts, open, notify, exportShift }) {
  const { list, hours, total } = monthWork(shifts, month)

  const remove = (shift) => {
    const undo = deleteShift(shift.id)
    notify('המשמרת נמחקה', { label: 'ביטול', run: undo })
  }

  return (
    <>
      <dl className="card grid grid-cols-3 divide-x divide-line py-4">
        <Stat label="סה״כ שעות">{formatHours(hours)}</Stat>
        <Stat label="מספר אירועים">{list.length}</Stat>
        <Stat label="סה״כ שכר צפוי">
          <Money value={total} tone={total ? 'income' : 'plain'} />
        </Stat>
      </dl>

      {hasCloud && (
        <button
          type="button"
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[15px] text-muted active:bg-raised"
          onClick={() => open('calendar')}
        >
          <CalendarSync size={18} aria-hidden />
          סנכרון אוטומטי ליומן אפל
        </button>
      )}

      {list.length === 0 ? (
        <Empty>אין משמרות החודש</Empty>
      ) : (
        <ul className={`${hasCloud ? 'mt-2' : 'mt-5'} flex flex-col gap-3`}>
          {list.toReversed().map((shift) => (
            <ShiftCard
              key={shift.id}
              shift={shift}
              onExport={() => exportShift(shift)}
              onEdit={() => open('shift', { shift })}
              onDelete={() => remove(shift)}
            />
          ))}
        </ul>
      )}

      <FloatingAction onClick={() => open('shift')}>הוסף משמרת / אירוע</FloatingAction>
    </>
  )
}
