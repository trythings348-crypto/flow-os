import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import Sheet from '../components/Sheet.jsx'
import { CategoryTiles } from '../components/categories.jsx'
import { Button, FieldError } from '../components/ui.jsx'
import { CATEGORIES, subTagsOf } from '../lib/constants.js'
import { saveSubTags } from '../lib/store.js'

let nextKey = 0
const toRow = (name) => ({ key: nextKey++, was: name, name })

const namesIn = (rows) => rows.map((row) => row.name.trim()).filter(Boolean)
const hasDuplicate = (rows) => new Set(namesIn(rows)).size < namesIn(rows).length

/** Adds, renames and removes the sub-tags of each category. Nothing changes until "שמירה". */
export default function SubTagsSheet({ settings, onClose, notify }) {
  const [category, setCategory] = useState(CATEGORIES[0].name)
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(Object.entries(subTagsOf(settings)).map(([name, tags]) => [name, tags.map(toRow)])),
  )
  const rows = draft[category]

  const update = (change) => setDraft((current) => ({ ...current, [category]: change(current[category]) }))
  const rename = (key, name) => update((list) => list.map((row) => (row.key === key ? { ...row, name } : row)))
  const remove = (key) => update((list) => list.filter((row) => row.key !== key))
  const add = () => update((list) => [...list, { key: nextKey++, was: null, name: '' }])

  const save = () => {
    const invalid = Object.keys(draft).find((name) => hasDuplicate(draft[name]))
    if (invalid) {
      setCategory(invalid)
      return
    }
    const renames = Object.entries(draft).flatMap(([name, list]) =>
      list
        .map((row) => ({ category: name, from: row.was, to: row.name.trim() }))
        .filter(({ from, to }) => from && to && from !== to),
    )
    saveSubTags(Object.fromEntries(Object.entries(draft).map(([name, list]) => [name, namesIn(list)])), renames)
    onClose()
    notify('נשמר')
  }

  return (
    <Sheet
      title="ניהול תגיות"
      onClose={onClose}
      onSubmit={save}
      footer={
        <Button type="submit" className="flex-1">
          שמירה
        </Button>
      }
    >
      <CategoryTiles value={category} onChange={setCategory} />

      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-1">
            <input
              type="text"
              className="field"
              aria-label="שם התגית"
              placeholder="שם התגית"
              maxLength={30}
              enterKeyHint="done"
              autoFocus={row.was === null}
              value={row.name}
              onChange={(event) => rename(row.key, event.target.value)}
            />
            <button
              type="button"
              aria-label={`מחיקת ${row.name || 'תגית'}`}
              className="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-raised"
              onClick={() => remove(row.key)}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {hasDuplicate(rows) && <FieldError>יש שתי תגיות עם אותו שם</FieldError>}
        <Button variant="secondary" className="h-12 text-[15px]" onClick={add}>
          <Plus size={18} aria-hidden />
          תגית חדשה
        </Button>
      </div>

      <p className="text-sm text-muted">שינוי שם מעדכן גם הוצאות קודמות. מחיקה לא משנה הוצאות שכבר נרשמו.</p>
    </Sheet>
  )
}
