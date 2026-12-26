import { useId } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { cleanAmount, formatMoney } from '../lib/format.js'

const TONES = { plain: '', muted: 'text-muted', income: 'text-income', expense: 'text-expense' }

export function Money({ value, tone = 'plain', plus = false, className = '' }) {
  return (
    <bdi dir="ltr" className={`whitespace-nowrap ${TONES[tone]} ${className}`}>
      {plus ? '+' : ''}
      {formatMoney(value)}
    </bdi>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const look = {
    primary: 'bg-text text-bg active:bg-text/85',
    secondary: 'border border-line bg-raised text-text active:bg-line',
  }[variant]
  return (
    <button
      type="button"
      className={`flex h-13 items-center justify-center gap-2 rounded-2xl px-4 text-[17px] font-semibold ${look} ${className}`}
      {...props}
    />
  )
}

export function DeleteButton({ onClick, label = 'מחיקה' }) {
  return (
    <Button variant="secondary" className="w-13 shrink-0 px-0" aria-label={label} onClick={onClick}>
      <Trash2 size={20} className="text-expense" />
    </Button>
  )
}

/** The main action of a tab, floating within thumb reach above the tab bar. */
export function FloatingAction({ children, onClick }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4rem)] z-10 bg-linear-to-t from-bg from-60% to-transparent px-4 pt-8 pb-3">
      <Button className="pointer-events-auto mx-auto w-full max-w-120" onClick={onClick}>
        <Plus size={20} strokeWidth={2.5} aria-hidden />
        {children}
      </Button>
    </div>
  )
}

export function Field({ label, optional, error, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm text-muted">
        {label}
        {optional && <span className="text-muted/80"> (לא חובה)</span>}
      </span>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </label>
  )
}

export const FieldError = ({ children }) => (
  <span role="alert" className="mt-2 block text-sm text-expense">
    {children}
  </span>
)

export function AmountInput({ value, onChange, large = false, className = '', ...props }) {
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0"
      dir="ltr"
      value={value}
      onChange={(event) => onChange(cleanAmount(event.target.value))}
      className={`${large ? 'h-16 w-full bg-transparent text-center text-5xl font-semibold outline-none' : 'field text-right'} ${className}`}
      {...props}
    />
  )
}

/** One-tap choice, shown as pills. */
export function Pills({ label, options, value, onChange, error }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-labelledby={id}>
      <span id={id} className="mb-2 block text-sm text-muted">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            // Keeps the amount field focused, so the keyboard doesn't jump
            onPointerDown={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChange(option)}
            className={`h-11 rounded-full border px-4 text-[15px] font-medium ${
              value === option ? 'border-text bg-text text-bg' : 'border-line bg-raised text-text'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 rounded-xl border border-line bg-raised p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`h-10 rounded-lg text-[15px] font-medium ${value === option.value ? 'bg-text text-bg' : 'text-muted'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-4 text-start text-[15px]"
    >
      {label}
      <span className={`flex h-8 w-13 shrink-0 rounded-full p-1 transition-colors ${checked ? 'bg-income' : 'bg-line'}`}>
        <span className={`size-6 rounded-full bg-text transition-transform ${checked ? '-translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

export function CategoryBars({ categories, renderValue }) {
  return (
    <ul className="flex flex-col gap-4">
      {categories.map((category) => (
        <li key={category.name}>
          <div className="mb-2 flex items-baseline justify-between gap-3 text-[15px]">
            <span>{category.name}</span>
            {renderValue(category)}
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full min-w-1 rounded-full bg-expense" style={{ width: `${category.share * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export const Empty = ({ children }) => <p className="py-14 text-center text-[15px] text-muted">{children}</p>
