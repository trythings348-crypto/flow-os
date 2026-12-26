import { useSyncExternalStore } from 'react'
import { createClient } from '@supabase/supabase-js'
import { BONUS_CATEGORY, SUB_TAGS_SETTING, fromV1 } from './constants.js'

/*
 * Local first: every change lands in localStorage at once, then goes to Supabase through an outbox.
 * With no Supabase settings the app runs on localStorage alone. The first time they appear,
 * whatever is already on this device is uploaded.
 */
const KEY = 'flow-os:v1'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const TABLES = { shifts: 'work_shifts', transactions: 'cash_transactions', settings: 'app_settings' }
const PAGE = 1000 // Supabase returns at most this many rows at a time

const supabase =
  SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
    : null

const EMPTY = { shifts: [], transactions: [], settings: [], outbox: [], linkedTo: null }

function load() {
  try {
    const stored = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }
    return {
      ...stored,
      transactions: stored.transactions.map(fromV1),
      // Expenses that v1.0 saved offline and has not uploaded yet
      outbox: stored.outbox.map((item) =>
        item.list === 'transactions' && item.row ? { ...item, row: fromV1(item.row) } : item,
      ),
    }
  } catch {
    return EMPTY
  }
}

let data = load()
let status = supabase ? 'syncing' : 'local' // local | syncing | synced | offline | error
let snapshot = { ...data, status }
let revision = 0 // counts local changes, so that a slow download never overwrites a newer edit
const listeners = new Set()

function publish() {
  snapshot = { ...data, status }
  listeners.forEach((listener) => listener())
}

function save(next) {
  data = next
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    status = 'error'
  }
  publish()
}

function setStatus(next) {
  status = next
  publish()
}

export function useStore() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => snapshot,
  )
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID()
  // Plain http, such as opening the dev server from a phone, has no randomUUID
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16),
  )
}

// ---- Changes ----

const put = (list, row) => ({ list, row, id: row.id })
const drop = (list, id) => ({ list, row: null, id })

function apply(changes) {
  const next = { ...data }
  for (const { list, row, id } of changes) {
    const rest = next[list].filter((item) => item.id !== id)
    next[list] = row ? [...rest, row] : rest
  }
  if (supabase) next.outbox = [...data.outbox, ...changes.map((change) => ({ ...change, key: uuid() }))]
  revision += 1
  save(next)
  sync()
}

const stamp = (row) => {
  const now = new Date().toISOString()
  return { ...row, id: row.id ?? uuid(), created_at: row.created_at ?? now, updated_at: now }
}

export function saveTransaction(transaction) {
  const row = stamp({ shift_id: null, note: '', sub_category: null, ...transaction })
  apply([put('transactions', row)])
  return row
}

export function deleteTransaction(id) {
  const row = data.transactions.find((item) => item.id === id)
  if (!row) return () => {}
  apply([drop('transactions', id)])
  return () => apply([put('transactions', row)])
}

/** Saves a shift together with its linked wallet entry, which shares the shift's id. */
export function saveShift(shift) {
  const row = stamp(shift)
  const linked = data.transactions.find((item) => item.shift_id === row.id)
  const changes = [put('shifts', row)]

  if (row.bonus_to_wallet && row.cash_bonus > 0) {
    changes.push(
      put(
        'transactions',
        stamp({
          id: row.id,
          created_at: linked?.created_at,
          direction: 'in',
          amount: row.cash_bonus,
          category: BONUS_CATEGORY,
          note: row.title,
          tx_date: row.shift_date,
          shift_id: row.id,
        }),
      ),
    )
  } else if (linked) {
    changes.push(drop('transactions', linked.id))
  }
  apply(changes)
  return row
}

export function deleteShift(id) {
  const row = data.shifts.find((item) => item.id === id)
  if (!row) return () => {}
  const linked = data.transactions.filter((item) => item.shift_id === id)
  apply([...linked.map((item) => drop('transactions', item.id)), drop('shifts', id)])
  return () => apply([put('shifts', row), ...linked.map((item) => put('transactions', item))])
}

/** Saves the sub-tags of every category. A renamed tag is renamed on past expenses too. */
export function saveSubTags(value, renames) {
  const current = data.settings.find((item) => item.id === SUB_TAGS_SETTING)
  const changes = [put('settings', stamp({ ...current, id: SUB_TAGS_SETTING, value }))]
  for (const tx of data.transactions) {
    const rename =
      tx.direction === 'out' && renames.find((item) => item.category === tx.category && item.from === tx.sub_category)
    if (rename) changes.push(put('transactions', stamp({ ...tx, sub_category: rename.to })))
  }
  apply(changes)
}

// ---- Sync ----

const timeout = () => AbortSignal.timeout(15_000)

async function upload({ list, row, id }) {
  const table = supabase.from(TABLES[list])
  const { error } = await (row ? table.upsert(row) : table.delete().eq('id', id)).abortSignal(timeout())
  // 22xxx and 23xxx: the database refused this row itself (for example, its shift was deleted on
  // another device). Sending it again can't help, so let it go rather than block everything after it.
  if (error && !/^2[23]/.test(error.code ?? '')) throw error
}

async function downloadAll(list) {
  const rows = []
  for (;;) {
    const { data: page, error } = await supabase
      .from(TABLES[list])
      .select('*')
      .order('id')
      .range(rows.length, rows.length + PAGE - 1)
      .abortSignal(timeout())
    if (error) throw error
    rows.push(...page)
    if (page.length < PAGE) return rows
  }
}

const fromCloud = {
  shifts: (row) => ({
    ...row,
    start_time: row.start_time.slice(0, 5),
    end_time: row.end_time.slice(0, 5),
    hourly_rate: Number(row.hourly_rate),
    global_pay: Number(row.global_pay),
    cash_bonus: Number(row.cash_bonus),
  }),
  // A device still running v1.0 can upload old category names
  transactions: (row) => fromV1({ ...row, amount: Number(row.amount) }),
}

async function syncOnce() {
  if (data.linkedTo !== SUPABASE_URL) {
    const everything = [
      ...data.shifts.map((row) => put('shifts', row)),
      ...data.transactions.map((row) => put('transactions', row)),
      ...data.settings.map((row) => put('settings', row)),
    ]
    save({ ...data, linkedTo: SUPABASE_URL, outbox: everything.map((change) => ({ ...change, key: uuid() })) })
  }

  while (data.outbox.length) {
    const change = data.outbox[0]
    await upload(change)
    save({ ...data, outbox: data.outbox.filter((item) => item.key !== change.key) })
  }

  const before = revision
  const [shifts, transactions, settings] = await Promise.all([
    downloadAll('shifts'),
    downloadAll('transactions'),
    downloadAll('settings'),
  ])
  if (revision !== before) {
    syncAgain = true
    return
  }
  save({
    ...data,
    shifts: shifts.map(fromCloud.shifts),
    transactions: transactions.map(fromCloud.transactions),
    settings,
  })
}

let syncing = false
let syncAgain = false

export async function sync() {
  if (!supabase) return
  if (syncing) {
    syncAgain = true
    return
  }
  syncing = true
  setStatus('syncing')
  try {
    do {
      syncAgain = false
      await syncOnce()
    } while (syncAgain)
    setStatus('synced')
  } catch (error) {
    console.error('Sync failed', error)
    setStatus(navigator.onLine ? 'error' : 'offline')
  } finally {
    syncing = false
  }
}

export function startSync() {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return
    data = load()
    revision += 1
    publish()
  })
  window.addEventListener('online', sync)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sync()
  })
  sync()
}
