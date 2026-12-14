import type { DateStr, DayLog, Settings, Supplement } from './types'
import { addDays } from './dates'
import { proteinTotal } from './protein'
import { sleepHours } from './sleep'

/** A day counts as "logged" if any field was ever touched. Untouched days show as gaps in charts. */
export function isLogged(log: DayLog | undefined): boolean {
  if (!log) return false
  const { date: _d, updatedAt: _u, ...rest } = log
  void _d; void _u
  return Object.values(rest).some((v) => {
    if (v === undefined || v === null || v === '') return false
    if (Array.isArray(v)) return v.length > 0
    if (typeof v === 'object') return Object.keys(v).length > 0 && Object.values(v).some((x) => x !== undefined && x !== '')
    return true
  })
}

export function allSupplementsTaken(log: DayLog | undefined, supplements: Supplement[]): boolean {
  return supplements.length > 0 && supplements.every((s) => log?.supplements?.[s.id] === true)
}

export function supplementsTakenCount(log: DayLog | undefined, supplements: Supplement[]): number {
  return supplements.filter((s) => log?.supplements?.[s.id] === true).length
}

/**
 * Supplement streak: consecutive days with ALL supplements taken, counting back from `today`.
 * Today doesn't break the streak while it's still incomplete (you may not have taken them yet);
 * the count then starts from yesterday.
 */
export function supplementStreak(
  logs: Map<DateStr, DayLog> | Record<DateStr, DayLog>,
  supplements: Supplement[],
  today: DateStr,
): { current: number; best: number } {
  const get = (d: DateStr) => (logs instanceof Map ? logs.get(d) : logs[d])
  if (supplements.length === 0) return { current: 0, best: 0 }
  const done = (d: DateStr) => allSupplementsTaken(get(d), supplements)

  let cursor = done(today) ? today : addDays(today, -1)
  let current = 0
  while (done(cursor)) { current++; cursor = addDays(cursor, -1) }

  // best streak across all logged dates
  const dates = (logs instanceof Map ? [...logs.keys()] : Object.keys(logs)).filter(done).sort()
  let best = 0, run = 0, prev: DateStr | null = null
  for (const d of dates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return { current, best: Math.max(best, current) }
}

// ---------- chart data ----------

export type MetricKey =
  | { kind: 'sleep' }
  | { kind: 'protein' }
  | { kind: 'eggs' }
  | { kind: 'supplement'; id: string }
  | { kind: 'flag'; field: 'fiber' | 'water' | 'exercise' }

export interface ChartPoint {
  date: DateStr
  /** null = nothing logged that day -> gap in the line (NOT zero) */
  value: number | null
}

export interface ChartContext {
  settings: Pick<Settings, 'proteinPerEgg' | 'yeastProteinG'>
  supplements: Supplement[]
}

export function metricValue(log: DayLog | undefined, metric: MetricKey, ctx: ChartContext): number | null {
  if (!isLogged(log)) return null
  switch (metric.kind) {
    case 'sleep': return sleepHours(log!.sleep)
    case 'eggs': return log!.eggs ?? 0
    case 'protein': return proteinTotal(log, ctx.settings, ctx.supplements)
    case 'supplement': return log!.supplements?.[metric.id] ? 1 : 0
    case 'flag': return log![metric.field] ? 1 : 0
  }
}

/** Convert daily logs to a series of points, one per date, with null for unlogged days. */
export function buildSeries(
  dates: DateStr[],
  logs: Map<DateStr, DayLog> | Record<DateStr, DayLog>,
  metric: MetricKey,
  ctx: ChartContext,
): ChartPoint[] {
  return dates.map((date) => ({
    date,
    value: metricValue(logs instanceof Map ? logs.get(date) : logs[date], metric, ctx),
  }))
}

/** Average of the logged (non-null) points. For 1/0 series this is the completion fraction (0-1). */
export function seriesAverage(points: ChartPoint[]): number | null {
  const vals = points.filter((p) => p.value !== null).map((p) => p.value as number)
  if (vals.length === 0) return null
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

// ---------- day completion (history indicator) ----------

export interface Completion { done: number; total: number }

/** Checklist progress for a day across the enabled trackers. */
export function dayCompletion(
  log: DayLog | undefined,
  settings: Settings,
  supplements: Supplement[],
): Completion {
  const t = settings.trackers
  let done = 0, total = 0
  const add = (ok: boolean) => { total++; if (ok) done++ }
  if (t.supplements) supplements.forEach((s) => add(log?.supplements?.[s.id] === true))
  if (t.fiber) add(!!log?.fiber)
  if (t.water) add(!!log?.water)
  if (t.exercise) add(!!log?.exercise)
  if (t.protein) add(proteinTotal(log, settings, supplements) >= settings.proteinTarget)
  return { done, total }
}
