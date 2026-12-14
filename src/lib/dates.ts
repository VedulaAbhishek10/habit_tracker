import type { DateStr } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Format a Date using LOCAL calendar fields. */
export function formatDate(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Parse YYYY-MM-DD as a local-midnight Date. */
export function parseDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Today in the device's local time zone. */
export function todayStr(now: Date = new Date()): DateStr {
  return formatDate(now)
}

/** Calendar-day arithmetic that is safe across DST changes. */
export function addDays(s: DateStr, n: number): DateStr {
  const [y, m, d] = s.split('-').map(Number)
  return formatDate(new Date(y, m - 1, d + n))
}

export function addMonths(s: DateStr, n: number): DateStr {
  const [y, m] = s.split('-').map(Number)
  return formatDate(new Date(y, m - 1 + n, 1))
}

export function startOfWeek(s: DateStr, weekStart: 0 | 1 = 1): DateStr {
  const dow = parseDate(s).getDay()
  const diff = (dow - weekStart + 7) % 7
  return addDays(s, -diff)
}

/** The 7 dates of the week containing `anchor`. */
export function weekRange(anchor: DateStr, weekStart: 0 | 1 = 1): DateStr[] {
  const start = startOfWeek(anchor, weekStart)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** Every date in the month containing `anchor`. */
export function monthRange(anchor: DateStr): DateStr[] {
  const [y, m] = anchor.split('-').map(Number)
  const count = new Date(y, m, 0).getDate()
  return Array.from({ length: count }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`)
}

export function diffDays(a: DateStr, b: DateStr): number {
  const da = parseDate(a), db = parseDate(b)
  return Math.round((Date.UTC(da.getFullYear(), da.getMonth(), da.getDate()) -
    Date.UTC(db.getFullYear(), db.getMonth(), db.getDate())) / 86400000)
}

/** Milliseconds until the next local midnight, for scheduling the day rollover. */
export function msUntilMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}
