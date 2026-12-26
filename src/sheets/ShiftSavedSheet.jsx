import { CalendarPlus } from 'lucide-react'
import Sheet from '../components/Sheet.jsx'
import { Button, Money } from '../components/ui.jsx'
import { hasSubscribed, icsLink } from '../lib/calendar.js'
import { dayAndMonth, dayName } from '../lib/dates.js'
import { hoursLabel } from '../lib/format.js'
import { shiftPay, timeRange } from '../lib/shift.js'

export default function ShiftSavedSheet({ shift, onClose }) {
  const { hours, total } = shiftPay(shift)
  const synced = hasSubscribed()
  return (
    <Sheet
      title="המשמרת נשמרה"
      onClose={onClose}
      footer={
        <>
          <Button variant={synced ? 'secondary' : 'primary'} className="flex-1" {...icsLink(shift)}>
            <CalendarPlus size={20} aria-hidden />
            הוסף ליומן אפל
          </Button>
          <Button variant={synced ? 'primary' : 'secondary'} onClick={onClose}>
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
      {synced && <p className="text-sm text-muted">היומן המסונכרן יתעדכן לבד. הוספה ידנית תיצור אירוע כפול.</p>}
    </Sheet>
  )
}
