import Dexie, { type Table } from 'dexie'
import { DEFAULT_SETTINGS, type DateStr, type DayLog, type Food, type Settings, type Supplement } from './types'
import { uid } from './id'

export class TrackerDB extends Dexie {
  days!: Table<DayLog, DateStr>
  supplements!: Table<Supplement, string>
  foods!: Table<Food, string>
  settings!: Table<Settings, string>

  constructor(name = 'health-tracker') {
    super(name)
    this.version(1).stores({
      days: 'date',
      supplements: 'id, order',
      foods: 'id, order',
      settings: 'id',
    })
    // First run only: seed defaults.
    this.on('populate', (tx) => {
      tx.table('settings').add(DEFAULT_SETTINGS)
      tx.table('supplements').bulkAdd(defaultSupplements())
      tx.table('foods').bulkAdd(defaultFoods())
    })
  }
}

export function defaultSupplements(): Supplement[] {
  return [
    { id: uid(), name: 'Magnesium glycinate', order: 0, group: 'night' },
    { id: uid(), name: 'Yeast protein', order: 1, group: 'morning', special: 'yeast' },
    { id: uid(), name: 'Omega-3 fatty acids', order: 2, group: 'morning' },
  ]
}

/** Placeholder protein values: edit them in Settings. */
export function defaultFoods(): Food[] {
  return [
    { id: uid(), name: 'Milk (glass)', protein: 8, order: 0 },
    { id: uid(), name: 'Paneer (100 g)', protein: 18, order: 1 },
    { id: uid(), name: 'Dal (bowl)', protein: 9, order: 2 },
    { id: uid(), name: 'Chicken (100 g)', protein: 27, order: 3 },
    { id: uid(), name: 'Whey (scoop)', protein: 24, order: 4 },
  ]
}

export const db = new TrackerDB()

/** Merge stored settings over defaults so newly added keys always have a value. */
export function normalizeSettings(s: Partial<Settings> | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    id: 'main',
    trackers: { ...DEFAULT_SETTINGS.trackers, ...s?.trackers },
    reminders: { ...DEFAULT_SETTINGS.reminders, ...s?.reminders },
  }
}

// ---------- writes ----------

/** Read-modify-write one day atomically. */
export async function updateDay(date: DateStr, fn: (d: DayLog) => DayLog | void): Promise<void> {
  await db.transaction('rw', db.days, async () => {
    const existing = (await db.days.get(date)) ?? { date, updatedAt: 0 }
    const draft: DayLog = structuredClone(existing)
    const next = fn(draft) ?? draft
    await db.days.put({ ...next, date, updatedAt: Date.now() })
  })
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = normalizeSettings(await db.settings.get('main'))
  await db.settings.put(normalizeSettings({ ...current, ...patch }))
}

async function nextOrder(table: Table<{ order: number }, string>): Promise<number> {
  const last = await table.orderBy('order').last()
  return (last?.order ?? -1) + 1
}

export async function addSupplement(name: string, group: Supplement['group'] = null) {
  await db.supplements.add({ id: uid(), name: name.trim(), group, order: await nextOrder(db.supplements) })
}
export const updateSupplement = (id: string, patch: Partial<Supplement>) => db.supplements.update(id, patch)
export const removeSupplement = (id: string) => db.supplements.delete(id)

export async function addFood(name: string, protein: number) {
  await db.foods.add({ id: uid(), name: name.trim(), protein, order: await nextOrder(db.foods) })
}
export const updateFood = (id: string, patch: Partial<Food>) => db.foods.update(id, patch)
export const removeFood = (id: string) => db.foods.delete(id)

/** Persist a new order for a list given the full ordered array of ids. */
export async function reorder(table: 'supplements' | 'foods', ids: string[]) {
  const t = db.table(table)
  await db.transaction('rw', t, async () => {
    await Promise.all(ids.map((id, i) => t.update(id, { order: i })))
  })
}

/** Move an item one slot up/down in an ordered list. */
export function moveId(ids: string[], id: string, dir: -1 | 1): string[] {
  const i = ids.indexOf(id), j = i + dir
  if (i < 0 || j < 0 || j >= ids.length) return ids
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]]
  return out
}
