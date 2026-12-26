import { CalendarSync, Copy } from 'lucide-react'
import Sheet from '../components/Sheet.jsx'
import { Button } from '../components/ui.jsx'
import { feedUrl, subscribeToCalendar } from '../lib/calendar.js'
import { copyText } from '../lib/clipboard.js'

export default function CalendarSheet({ onClose, notify }) {
  const copy = async () => {
    const copied = await copyText(feedUrl())
    onClose()
    notify(copied ? 'הקישור הועתק' : 'ההעתקה לא הצליחה')
  }

  return (
    <Sheet
      title="סנכרון ליומן אפל"
      onClose={onClose}
      footer={
        <>
          <Button
            className="flex-1"
            onClick={() => {
              subscribeToCalendar()
              onClose()
            }}
          >
            <CalendarSync size={20} aria-hidden />
            הרשמה ליומן
          </Button>
          <Button variant="secondary" className="w-13 shrink-0 px-0" aria-label="העתקת הקישור" onClick={copy}>
            <Copy size={20} />
          </Button>
        </>
      }
    >
      <p className="text-[15px]">נרשמים פעם אחת, וכל המשמרות מופיעות ביומן נפרד. הוספה, עריכה ומחיקה מתעדכנות בו לבד.</p>
      <p className="text-sm text-muted">
        העדכון מגיע כשיומן אפל מתרענן, ולא מיד. משמרות שהוספת ליומן ידנית יופיעו פעמיים, לכן כדאי למחוק אותן משם.
      </p>
    </Sheet>
  )
}
