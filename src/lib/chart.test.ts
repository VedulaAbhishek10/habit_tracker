import { describe, expect, it } from 'vitest'
import { buildSeries, dayCompletion, isLogged, seriesAverage } from './logic'
import { monthRange, weekRange, addDays, startOfWeek, diffDays } from './dates'
import { allTaken, day, settings, supps } from './fixtures'
import type { DayLog } from './types'

const ctx = { settings, supplements: supps }
const dates = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10']
const logs = new Map<string, DayLog>([
  ['2026-12-07', day('2026-12-07', { sleep: { bed: '23:00', wake: '06:30' }, eggs: 2, fiber: true, supplements: allTaken })],
  // 12-08 not logged at all
  ['2026-12-09', day('2026-12-09', { eggs: 0, fiber: false, supplements: { mag: true, yeast: false, o3: false } })],
  ['2026-12-10', day('2026-12-10', {})], // row exists but empty -> still a gap
])

describe('buildSeries', () => {
  it('sleep: real values with gaps', () => {
    expect(buildSeries(dates, logs, { kind: 'sleep' }, ctx).map((p) => p.value)).toEqual([7.5, null, null, null])
  })
  it('eggs: unlogged is null, logged zero is 0', () => {
    expect(buildSeries(dates, logs, { kind: 'eggs' }, ctx).map((p) => p.value)).toEqual([2, null, 0, null])
  })
  it('protein includes eggs + yeast', () => {
    expect(buildSeries(dates, logs, { kind: 'protein' }, ctx).map((p) => p.value)).toEqual([32, null, 0, null])
  })
  it('1/0 flag: done=1, not done=0, unlogged=gap (not zero)', () => {
    expect(buildSeries(dates, logs, { kind: 'flag', field: 'fiber' }, ctx).map((p) => p.value)).toEqual([1, null, 0, null])
  })
  it('1/0 per supplement', () => {
    expect(buildSeries(dates, logs, { kind: 'supplement', id: 'mag' }, ctx).map((p) => p.value)).toEqual([1, null, 1, null])
    expect(buildSeries(dates, logs, { kind: 'supplement', id: 'yeast' }, ctx).map((p) => p.value)).toEqual([1, null, 0, null])
  })
  it('keeps one point per date, in order', () => {
    expect(buildSeries(dates, logs, { kind: 'eggs' }, ctx).map((p) => p.date)).toEqual(dates)
  })
})

describe('seriesAverage', () => {
  it('ignores gaps', () => {
    expect(seriesAverage([{ date: 'a', value: 8 }, { date: 'b', value: null }, { date: 'c', value: 6 }])).toBe(7)
  })
  it('null when nothing logged', () => expect(seriesAverage([{ date: 'a', value: null }])).toBeNull())
  it('completion fraction for 1/0', () => {
    expect(seriesAverage([1, 0, null, 1].map((value, i) => ({ date: String(i), value })))).toBeCloseTo(2 / 3)
  })
})

describe('isLogged', () => {
  it('false for undefined / empty row', () => { expect(isLogged(undefined)).toBe(false); expect(isLogged(day('d'))).toBe(false) })
  it('false for empty note/array', () => expect(isLogged(day('d', { note: '', foodEntries: [] }))).toBe(false))
  it('true when any field set (even false/0)', () => {
    expect(isLogged(day('d', { fiber: false }))).toBe(true)
    expect(isLogged(day('d', { eggs: 0 }))).toBe(true)
  })
})

describe('dayCompletion', () => {
  it('counts enabled items', () => {
    const log = day('d', { supplements: allTaken, fiber: true, water: false, exercise: true, eggs: 17 })
    expect(dayCompletion(log, settings, supps)).toEqual({ done: 3 + 2 + 1, total: 3 + 3 + 1 })
  })
  it('skips disabled trackers', () => {
    const s = { ...settings, trackers: { ...settings.trackers, exercise: false, protein: false } }
    expect(dayCompletion(undefined, s, supps).total).toBe(3 + 2)
  })
})

describe('date helpers', () => {
  it('weekRange Monday start', () => {
    expect(weekRange('2026-12-14', 1)[0]).toBe('2026-12-14') // Dec 14 2026 is a Monday
    expect(weekRange('2026-12-20', 1)).toHaveLength(7)
    expect(startOfWeek('2026-12-20', 1)).toBe('2026-12-14')
    expect(startOfWeek('2026-12-20', 0)).toBe('2026-12-20')
  })
  it('monthRange handles Feb leap and 31-day', () => {
    expect(monthRange('2028-02-10')).toHaveLength(29)
    expect(monthRange('2027-02-10')).toHaveLength(28)
    expect(monthRange('2026-12-01')[30]).toBe('2026-12-31')
  })
  it('addDays crosses DST and year boundaries', () => {
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(diffDays('2026-12-14', '2026-12-07')).toBe(7)
  })
})
