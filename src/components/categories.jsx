import { useEffect, useRef, useState } from 'react'
import { Banknote, Briefcase, Car, ChevronDown, Coffee, Scale, User } from 'lucide-react'
import { CATEGORIES, GAP_CATEGORY, WORK_CATEGORY } from '../lib/constants.js'
import { formatShare } from '../lib/summary.js'
import { FieldError, Money } from './ui.jsx'

const ICONS = { 'רכב': Car, 'פנאי': Coffee, 'אישי': User, [WORK_CATEGORY]: Briefcase, [GAP_CATEGORY]: Scale }
const NEUTRAL = '#8E8E93'

/** Sets --accent for everything inside, which the classes below read. */
const accentOf = (name) => ({ '--accent': CATEGORIES.find((item) => item.name === name)?.accent ?? NEUTRAL })

// Keeps the amount field focused, so the keyboard doesn't jump
const keepFocus = {
  onPointerDown: (event) => event.preventDefault(),
  onMouseDown: (event) => event.preventDefault(),
}

const SELECTED = 'border-(--accent) bg-(--accent)/15 text-text'
const IDLE = 'border-line bg-raised text-text'

/** The round icon at the start of a transaction. */
export function CategoryBadge({ name }) {
  const Icon = ICONS[name] ?? Banknote
  return (
    <span
      style={accentOf(name)}
      className="grid size-9 shrink-0 place-items-center rounded-full bg-(--accent)/12 text-(--accent)"
      aria-hidden
    >
      <Icon size={18} strokeWidth={1.9} />
    </span>
  )
}

/** The 4 main categories as a 2x2 grid. */
export function CategoryTiles({ value, onChange, error }) {
  return (
    <div>
      <div role="radiogroup" aria-label="קטגוריה" className="grid grid-cols-2 gap-2.5">
        {CATEGORIES.map(({ name }) => {
          const Icon = ICONS[name]
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={value === name}
              style={accentOf(name)}
              className={`flex h-15 items-center justify-center gap-2.5 rounded-2xl border text-[17px] font-semibold ${value === name ? SELECTED : IDLE}`}
              onClick={() => onChange(name)}
              {...keepFocus}
            >
              <Icon size={21} strokeWidth={1.9} className="text-(--accent)" aria-hidden />
              {name}
            </button>
          )
        })}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}

/** Optional second level: one row that scrolls sideways. A second tap clears the choice. */
export function SubTagRow({ category, options, value, onChange }) {
  const row = useRef(null)

  useEffect(() => {
    row.current.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [])

  return (
    <div
      ref={row}
      role="group"
      aria-label={`תגית ל${category}, לא חובה`}
      style={accentOf(category)}
      className="no-scrollbar -mx-5 flex h-11 shrink-0 gap-2 overflow-x-auto px-5"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          className={`h-11 shrink-0 rounded-full border px-4 text-[15px] font-medium whitespace-nowrap ${value === option ? SELECTED : IDLE}`}
          onClick={() => onChange(value === option ? null : option)}
          {...keepFocus}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

/** Filters the transactions list. null means everything. */
export function CategoryFilter({ value, onChange }) {
  return (
    <div role="group" aria-label="סינון תנועות" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
      {[null, ...CATEGORIES.map(({ name }) => name)].map((name) => {
        const selected = name ? SELECTED : 'border-text bg-text text-bg'
        return (
          <button
            key={name ?? 'all'}
            type="button"
            aria-pressed={value === name}
            style={accentOf(name)}
            className={`h-11 flex-1 rounded-full border px-3.5 text-[15px] font-medium whitespace-nowrap ${value === name ? selected : 'border-line bg-card text-muted'}`}
            onClick={() => onChange(name)}
          >
            {name ?? 'הכל'}
          </button>
        )
      })}
    </div>
  )
}

function Amounts({ share, amount, className = '' }) {
  return (
    <span className="ms-auto flex items-baseline gap-3">
      <bdi dir="ltr" className="text-sm text-muted">
        {formatShare(share)}
      </bdi>
      <Money value={amount} className={className} />
    </span>
  )
}

/** Spend per main category. Tapping a category opens its sub-tags; percentages are of all spending. */
export function CategoryBreakdown({ categories }) {
  const [opened, setOpened] = useState(null)

  return (
    <ul className="flex flex-col">
      {categories.map(({ name, amount, share, subs }) => {
        const Icon = ICONS[name] ?? Scale
        const expandable = subs.length > 0
        const isOpen = expandable && opened === name
        return (
          <li key={name} style={accentOf(name)}>
            <button
              type="button"
              className="block w-full py-2.5 text-start"
              aria-expanded={expandable ? isOpen : undefined}
              disabled={!expandable}
              onClick={() => setOpened(isOpen ? null : name)}
            >
              <span className={`flex items-center gap-2.5 text-[15px] ${amount ? '' : 'opacity-50'}`}>
                <Icon size={17} className="shrink-0 text-(--accent)" aria-hidden />
                {name}
                <Amounts share={share} amount={amount} className="font-medium" />
                <ChevronDown
                  size={16}
                  className={`shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180' : ''} ${expandable ? '' : 'invisible'}`}
                  aria-hidden
                />
              </span>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line">
                {amount > 0 && (
                  <span className="block h-full min-w-1 rounded-full bg-(--accent)" style={{ width: `${share * 100}%` }} />
                )}
              </span>
            </button>
            {isOpen && (
              <ul className="flex flex-col gap-2.5 ps-[27px] pe-[26px] pt-1 pb-3 text-[15px]">
                {subs.map((sub) => (
                  <li key={sub.name} className="flex items-baseline gap-3 text-muted">
                    <span className="min-w-0 wrap-anywhere">{sub.name}</span>
                    <Amounts share={sub.share} amount={sub.amount} className="text-text" />
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}
