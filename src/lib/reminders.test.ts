import { describe, expect, it } from 'vitest'
import { dueReminders } from './reminders'
import { allTaken, day, settings, supps } from './fixtures'

const on = { ...settings, reminders: { enabled: true, supplementTime: '09:00', logTime: '21:00' } }
const at = (h: number, m = 0) => new Date(2026, 11, 14, h, m)

describe('dueReminders', () => {
  it('nothing when disabled', () => expect(dueReminders(at(22), settings, undefined, supps)).toEqual([]))
  it('nothing before the time', () => expect(dueReminders(at(8, 59), on, undefined, supps)).toEqual([]))
  it('supplement reminder after its time if not all taken', () => {
    expect(dueReminders(at(10), on, day('d', { supplements: { mag: true } }), supps).map((r) => r.kind)).toEqual(['supplements'])
  })
  it('no supplement reminder once all taken', () => {
    expect(dueReminders(at(10), on, day('d', { supplements: allTaken }), supps)).toEqual([])
  })
  it('log reminder only if nothing logged', () => {
    expect(dueReminders(at(21, 30), on, undefined, supps).map((r) => r.kind)).toEqual(['supplements', 'log'])
    expect(dueReminders(at(21, 30), on, day('d', { supplements: allTaken }), supps)).toEqual([])
  })
})
