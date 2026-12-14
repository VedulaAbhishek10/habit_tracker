import type { SleepEntry } from './types'

/** "HH:mm" -> minutes since midnight, or null if invalid. */
export function parseTime(t: string | undefined): number | null {
  if (!t) return null
  const m = /^(\d{1,2}):(\d{2})$/.exec(t)
  if (!m) return null
  const h = Number(m[1]), min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

/**
 * Hours slept between bedtime and wake time. Wake earlier than bed means the
 * sleep crossed midnight (e.g. 23:30 -> 07:00 = 7.5h). Identical times = 0h.
 * Returns null if either time is missing/invalid.
 */
export function sleepDuration(bed: string | undefined, wake: string | undefined): number | null {
  const b = parseTime(bed), w = parseTime(wake)
  if (b === null || w === null) return null
  const minutes = (w - b + 24 * 60) % (24 * 60)
  return Math.round((minutes / 60) * 100) / 100
}

/** Hours for a day: a directly entered value wins, otherwise calculated from bed/wake. */
export function sleepHours(sleep: SleepEntry | undefined): number | null {
  if (!sleep) return null
  if (typeof sleep.hours === 'number') return sleep.hours
  return sleepDuration(sleep.bed, sleep.wake)
}

export function formatHours(h: number): string {
  const total = Math.round(h * 60)
  const hh = Math.floor(total / 60), mm = total % 60
  return mm === 0 ? `${hh}h` : `${hh}h ${mm}m`
}
