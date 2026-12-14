import { describe, expect, it } from 'vitest'
import { csvCell, parseBackup, toCsv, BACKUP_APP } from './backup'
import { day, settings, supps } from './fixtures'

describe('csv', () => {
  it('escapes cells', () => {
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell(undefined)).toBe('')
    expect(csvCell(0)).toBe('0')
  })
  it('one row per day with computed totals and supplement columns', () => {
    const csv = toCsv({
      settings, supplements: supps,
      days: [
        day('2026-12-02', { eggs: 1 }),
        day('2026-12-01', { eggs: 2, sleep: { bed: '23:00', wake: '07:00' }, supplements: { mag: true, yeast: true, o3: false },
          foodEntries: [{ id: 'x', name: 'Milk', protein: 8 }], note: 'good, ok' }),
      ],
    }).trim().split('\r\n')
    expect(csv).toHaveLength(3)
    const header = csv[0].split(',')
    expect(header).toContain('supplement: Yeast protein')
    expect(csv[1].startsWith('2026-12-01,23:00,07:00,8,,2,40,12,8,20,Milk 8g,1,1,0,')).toBe(true)
    expect(csv[1]).toContain('"good, ok"')
    expect(csv[2].startsWith('2026-12-02')).toBe(true)
  })
})

describe('parseBackup', () => {
  const valid = { app: BACKUP_APP, schemaVersion: 1, exportedAt: 'x', settings, supplements: supps, foods: [], days: [day('2026-12-01')] }
  it('accepts a valid backup', () => expect(parseBackup(JSON.stringify(valid)).days).toHaveLength(1))
  it('rejects garbage', () => {
    expect(() => parseBackup('nope')).toThrow(/valid JSON/)
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a backup/)
    expect(() => parseBackup(JSON.stringify({ ...valid, schemaVersion: 99 }))).toThrow(/newer/)
    expect(() => parseBackup(JSON.stringify({ ...valid, days: [{ date: 'bad' }] }))).toThrow(/invalid dates/)
  })
})
