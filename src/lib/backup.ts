import { db, normalizeSettings } from './db'
import { proteinBreakdown } from './protein'
import { sleepHours } from './sleep'
import type { DayLog, Food, Settings, Supplement } from './types'

export const BACKUP_APP = 'health-tracker'
export const BACKUP_VERSION = 1

export interface BackupData {
  app: typeof BACKUP_APP
  schemaVersion: number
  exportedAt: string
  settings: Settings
  supplements: Supplement[]
  foods: Food[]
  days: DayLog[]
}

export async function collectBackup(): Promise<BackupData> {
  const [settings, supplements, foods, days] = await Promise.all([
    db.settings.get('main'), db.supplements.orderBy('order').toArray(), db.foods.orderBy('order').toArray(),
    db.days.orderBy('date').toArray(),
  ])
  return {
    app: BACKUP_APP, schemaVersion: BACKUP_VERSION, exportedAt: new Date().toISOString(),
    settings: normalizeSettings(settings), supplements, foods, days,
  }
}

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/** Parse and validate a JSON backup. Throws an Error with a readable message if it isn't one. */
export function parseBackup(text: string): BackupData {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('This file is not valid JSON.') }
  const o = raw as Partial<BackupData> | null
  if (!o || typeof o !== 'object' || o.app !== BACKUP_APP) throw new Error('This is not a backup from this app.')
  if (typeof o.schemaVersion !== 'number' || o.schemaVersion > BACKUP_VERSION)
    throw new Error('This backup was made by a newer version of the app.')
  if (!Array.isArray(o.days) || !Array.isArray(o.supplements) || !Array.isArray(o.foods))
    throw new Error('The backup is missing data.')
  if (!o.days.every((d) => d && isDate(d.date))) throw new Error('The backup contains days with invalid dates.')
  if (!o.supplements.every((s) => s && typeof s.id === 'string' && typeof s.name === 'string')) throw new Error('The backup contains invalid supplements.')
  if (!o.foods.every((f) => f && typeof f.id === 'string' && typeof f.name === 'string' && typeof f.protein === 'number')) throw new Error('The backup contains invalid foods.')
  return {
    app: BACKUP_APP, schemaVersion: o.schemaVersion, exportedAt: String(o.exportedAt ?? ''),
    settings: normalizeSettings(o.settings), supplements: o.supplements, foods: o.foods,
    days: o.days.map((d) => ({ ...d, updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0 })),
  }
}

/** Replace everything on this device with the backup. All-or-nothing. */
export async function restoreBackup(data: BackupData): Promise<void> {
  await db.transaction('rw', [db.days, db.supplements, db.foods, db.settings], async () => {
    await Promise.all([db.days.clear(), db.supplements.clear(), db.foods.clear(), db.settings.clear()])
    await db.days.bulkPut(data.days)
    await db.supplements.bulkPut(data.supplements)
    await db.foods.bulkPut(data.foods)
    await db.settings.put({ ...data.settings, id: 'main' })
  })
}

// ---------- CSV ----------

export function csvCell(v: unknown): string {
  if (v === undefined || v === null) return ''
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** One row per logged day. Supplements become one 1/0 column each. */
export function toCsv(data: Pick<BackupData, 'days' | 'supplements' | 'settings'>): string {
  const supps = [...data.supplements].sort((a, b) => a.order - b.order)
  const header = [
    'date', 'sleep_bedtime', 'sleep_wake', 'sleep_hours', 'sleep_quality', 'eggs',
    'protein_total_g', 'protein_eggs_g', 'protein_food_g', 'protein_yeast_g', 'foods',
    ...supps.map((s) => `supplement: ${s.name}`),
    'fiber', 'water', 'exercise', 'exercise_note', 'note', 'calories', 'weight', 'mood',
  ]
  const flag = (v: boolean | undefined) => (v === undefined ? '' : v ? 1 : 0)
  const rows = [...data.days].sort((a, b) => a.date.localeCompare(b.date)).map((d) => {
    const p = proteinBreakdown(d, data.settings, supps)
    return [
      d.date, d.sleep?.bed, d.sleep?.wake, sleepHours(d.sleep) ?? '', d.sleep?.quality, d.eggs,
      p.total, p.eggs, p.foods, p.yeast, (d.foodEntries ?? []).map((f) => `${f.name} ${f.protein}g`).join('; '),
      ...supps.map((s) => flag(d.supplements?.[s.id])),
      flag(d.fiber), flag(d.water), flag(d.exercise), d.exerciseNote, d.note, d.calories, d.weight, d.mood,
    ].map(csvCell).join(',')
  })
  return [header.map(csvCell).join(','), ...rows].join('\r\n') + '\r\n'
}

// ---------- download / share ----------

export function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([type.startsWith('text/csv') ? '﻿' + text : text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/** Use the phone's share sheet (Drive, email, Files…) when it can share files. */
export async function shareFile(name: string, text: string, type: string): Promise<boolean> {
  const file = new File([text], name, { type })
  if (!navigator.canShare?.({ files: [file] })) return false
  try { await navigator.share({ files: [file], title: name }); return true } catch { return false }
}
