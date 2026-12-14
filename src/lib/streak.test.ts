import { describe, expect, it } from 'vitest'
import { supplementStreak, allSupplementsTaken } from './logic'
import { allTaken, day, supps } from './fixtures'
import type { DayLog } from './types'

const mk = (entries: [string, Partial<DayLog>][]) => new Map(entries.map(([d, r]) => [d, day(d, r)]))
const full = { supplements: allTaken }

describe('supplementStreak', () => {
  it('0 with no logs', () => expect(supplementStreak(new Map(), supps, '2026-12-14')).toEqual({ current: 0, best: 0 }))
  it('counts consecutive complete days including today', () => {
    const logs = mk([['2026-12-12', full], ['2026-12-13', full], ['2026-12-14', full]])
    expect(supplementStreak(logs, supps, '2026-12-14').current).toBe(3)
  })
  it('incomplete today does not break the streak', () => {
    const logs = mk([['2026-12-12', full], ['2026-12-13', full], ['2026-12-14', { supplements: { mag: true } }]])
    expect(supplementStreak(logs, supps, '2026-12-14').current).toBe(2)
  })
  it('a missed yesterday resets to 0 (today incomplete)', () => {
    const logs = mk([['2026-12-12', full], ['2026-12-13', { supplements: { mag: true } }]])
    expect(supplementStreak(logs, supps, '2026-12-14').current).toBe(0)
  })
  it('a gap day breaks the streak', () => {
    const logs = mk([['2026-12-10', full], ['2026-12-12', full], ['2026-12-13', full]])
    expect(supplementStreak(logs, supps, '2026-12-13').current).toBe(2)
  })
  it('tracks best streak', () => {
    const logs = mk([['2026-12-01', full], ['2026-12-02', full], ['2026-12-03', full], ['2026-12-10', full]])
    expect(supplementStreak(logs, supps, '2026-12-10')).toEqual({ current: 1, best: 3 })
  })
  it('works across month and year boundaries', () => {
    const logs = mk([['2026-12-31', full], ['2027-01-01', full]])
    expect(supplementStreak(logs, supps, '2027-01-01').current).toBe(2)
  })
  it('requires every supplement, and none configured = no streak', () => {
    expect(allSupplementsTaken(day('d', { supplements: { mag: true, yeast: true } }), supps)).toBe(false)
    expect(allSupplementsTaken(day('d', full), [])).toBe(false)
  })
})
