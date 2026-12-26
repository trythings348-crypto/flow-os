import { useState } from 'react'
import { flushSync } from 'react-dom'
import MonthSelector from './components/MonthSelector.jsx'
import SyncBadge from './components/SyncBadge.jsx'
import TabBar from './components/TabBar.jsx'
import Toast from './components/Toast.jsx'
import { addToCalendar, shareIcs } from './lib/calendar.js'
import { monthOf, today } from './lib/dates.js'
import { useStore } from './lib/store.js'
import CashTab from './tabs/CashTab.jsx'
import SummaryTab from './tabs/SummaryTab.jsx'
import WorkTab from './tabs/WorkTab.jsx'
import ReconcileSheet from './sheets/ReconcileSheet.jsx'
import ShiftSavedSheet from './sheets/ShiftSavedSheet.jsx'
import ShiftSheet from './sheets/ShiftSheet.jsx'
import TransactionSheet from './sheets/TransactionSheet.jsx'

export default function App() {
  const { shifts, transactions, status } = useStore()
  const [tab, setTab] = useState('cash')
  const [month, setMonth] = useState(() => monthOf(today()))
  const [sheet, setSheet] = useState(null) // { type, ...props }
  const [toast, setToast] = useState(null) // { id, text, action? }

  // iOS opens the keyboard only when the field gets focus during the tap itself, so render right away.
  const open = (type, props = {}) => flushSync(() => setSheet({ type, ...props }))
  const close = () => setSheet(null)
  const notify = (text, action) => setToast({ id: Date.now(), text, action })

  // After saving, show the month the entry belongs to, so it never seems to vanish.
  const showMonthOf = (date) => setMonth(monthOf(date))

  const exportShift = (shift) => {
    if (addToCalendar(shift)) {
      notify('היומן לא נפתח?', { label: 'שיתוף קובץ', run: () => shareIcs(shift) })
    }
  }

  const switchTab = (next) => {
    setTab(next)
    window.scrollTo(0, 0)
  }

  const shared = { month, open, notify }

  return (
    <div className="mx-auto max-w-lg">
      <header className="sticky top-0 z-10 bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="relative flex h-14 items-center justify-center px-4">
          <MonthSelector month={month} onChange={setMonth} />
          <SyncBadge status={status} notify={notify} />
        </div>
      </header>

      <main className="px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+10rem)]">
        {tab === 'cash' && <CashTab {...shared} shifts={shifts} transactions={transactions} />}
        {tab === 'work' && <WorkTab {...shared} shifts={shifts} exportShift={exportShift} />}
        {tab === 'summary' && <SummaryTab {...shared} shifts={shifts} transactions={transactions} />}
      </main>

      <TabBar tab={tab} onChange={switchTab} />

      {sheet?.type === 'transaction' && (
        <TransactionSheet
          transaction={sheet.transaction}
          direction={sheet.direction}
          onClose={close}
          onSaved={showMonthOf}
          notify={notify}
        />
      )}
      {sheet?.type === 'reconcile' && (
        <ReconcileSheet transactions={transactions} onClose={close} onSaved={showMonthOf} notify={notify} />
      )}
      {sheet?.type === 'shift' && (
        <ShiftSheet
          shift={sheet.shift}
          shifts={shifts}
          onClose={close}
          onSaved={(shift) => {
            showMonthOf(shift.shift_date)
            setSheet({ type: 'shiftSaved', shift })
          }}
          notify={notify}
        />
      )}
      {sheet?.type === 'shiftSaved' && (
        <ShiftSavedSheet
          shift={sheet.shift}
          onClose={close}
          onExport={() => {
            exportShift(sheet.shift)
            close()
          }}
        />
      )}

      {toast && <Toast key={toast.id} {...toast} onDone={() => setToast(null)} />}
    </div>
  )
}
