import { describe, expect, it } from 'vitest'
import { proteinBreakdown, proteinTotal } from './protein'
import { day, settings, supps } from './fixtures'

describe('protein total', () => {
  it('is 0 for no log', () => expect(proteinTotal(undefined, settings, supps)).toBe(0))
  it('eggs × per-egg', () => expect(proteinTotal(day('d', { eggs: 3 }), settings, supps)).toBe(18))
  it('adds food entries', () => {
    const log = day('d', { foodEntries: [{ id: '1', name: 'milk', protein: 8 }, { id: '2', name: 'paneer', protein: 18 }] })
    expect(proteinTotal(log, settings, supps)).toBe(26)
  })
  it('adds yeast protein only when ticked', () => {
    expect(proteinTotal(day('d', { supplements: { yeast: true } }), settings, supps)).toBe(20)
    expect(proteinTotal(day('d', { supplements: { yeast: false } }), settings, supps)).toBe(0)
    expect(proteinTotal(day('d', { supplements: { mag: true } }), settings, supps)).toBe(0)
  })
  it('combines eggs + foods + yeast', () => {
    const log = day('d', {
      eggs: 2, supplements: { yeast: true, mag: true },
      foodEntries: [{ id: '1', name: 'chicken', protein: 30 }, { id: '2', name: 'custom', protein: 5.5 }],
    })
    expect(proteinBreakdown(log, settings, supps)).toEqual({ eggs: 12, foods: 35.5, yeast: 20, total: 67.5 })
  })
  it('respects edited settings', () => {
    expect(proteinTotal(day('d', { eggs: 2 }), { proteinPerEgg: 6.5, yeastProteinG: 0 }, supps)).toBe(13)
  })
})
