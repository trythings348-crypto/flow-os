import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel, monthOf, shiftMonth, today } from '../lib/dates.js'

const arrow = 'grid size-11 place-items-center rounded-full text-muted active:bg-raised'

// In a right-to-left layout the earlier month sits on the right.
export default function MonthSelector({ month, onChange }) {
  return (
    <div className="flex items-center">
      <button type="button" className={arrow} aria-label="חודש קודם" onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronRight size={20} />
      </button>
      <button
        type="button"
        className="h-11 min-w-36 text-[17px] font-semibold"
        aria-label={`${monthLabel(month)}, חזרה לחודש הנוכחי`}
        onClick={() => onChange(monthOf(today()))}
      >
        {monthLabel(month)}
      </button>
      <button type="button" className={arrow} aria-label="חודש הבא" onClick={() => onChange(shiftMonth(month, 1))}>
        <ChevronLeft size={20} />
      </button>
    </div>
  )
}
