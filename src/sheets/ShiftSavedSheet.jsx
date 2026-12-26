import { CalendarPlus } from 'lucide-react'
import Sheet from '../components/Sheet.jsx'
import { Button, Money } from '../components/ui.jsx'
import { dayAndMonth, dayName } from '../lib/dates.js'
import { hoursLabel } from '../lib/format.js'
import { shiftPay, timeRange } from '../lib/shift.js'

export default function ShiftSavedSheet({ shift, onClose, onExport }) {
  const { hours, total } = shiftPay(shift)
  return (
    <Sheet
      title="המשמרת נשמרה"
      onClose={onClose}
      footer={
        <>
          <Button className="flex-1" onClick={onExport}>
            <CalendarPlus size={20} aria-hidden />
            הוסף ליומן אפל
          </Button>
          <Button variant="secondary" onClick={onClose}>
            סיום
          </Button>
        </>
      }
    >
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-medium">{shift.title}</p>
          <p className="mt-1 text-[15px] text-muted">
            {dayName(shift.shift_date)}, {dayAndMonth(shift.shift_date)}
          </p>
          <p className="mt-1 text-[15px] text-muted">
            <bdi dir="ltr">{timeRange(shift)}</bdi> • {hoursLabel(hours)}
          </p>
        </div>
        <Money value={total} className="text-2xl font-semibold" />
      </div>
    </Sheet>
  )
}
