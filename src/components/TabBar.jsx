import { Briefcase, ChartPie, Wallet } from 'lucide-react'

const TABS = [
  { id: 'cash', label: 'מזומן', Icon: Wallet },
  { id: 'work', label: 'עבודה', Icon: Briefcase },
  { id: 'summary', label: 'סיכום', Icon: ChartPie },
]

export default function TabBar({ tab, onChange }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-lg grid-cols-3">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-medium ${tab === id ? 'text-text' : 'text-muted'}`}
            onClick={() => onChange(id)}
          >
            <Icon size={22} strokeWidth={tab === id ? 2.25 : 1.75} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}
