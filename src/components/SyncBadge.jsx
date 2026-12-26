import { Cloud, CloudAlert, CloudOff } from 'lucide-react'
import { sync } from '../lib/store.js'

const STATES = {
  local: { Icon: CloudOff, text: 'הנתונים נשמרים במכשיר הזה בלבד' },
  syncing: { Icon: Cloud, text: 'מסנכרן…', className: 'animate-pulse' },
  synced: { Icon: Cloud, text: 'הכול מסונכרן' },
  offline: { Icon: CloudOff, text: 'אין חיבור. הנתונים נשמרו במכשיר ויסונכרנו בהמשך' },
  error: { Icon: CloudAlert, text: 'השמירה לענן נכשלה. מנסה שוב', className: 'text-expense' },
}

export default function SyncBadge({ status, notify }) {
  const { Icon, text, className = '' } = STATES[status]
  return (
    <button
      type="button"
      aria-label={text}
      className={`absolute end-3 grid size-11 place-items-center rounded-full text-muted ${className}`}
      onClick={() => {
        notify(text)
        sync()
      }}
    >
      <Icon size={18} strokeWidth={1.75} />
    </button>
  )
}
