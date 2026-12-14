import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db, updateDay, saveSettings, normalizeSettings, moveId } from './db'

describe('db', () => {
  it('seeds defaults on first open', async () => {
    const s = normalizeSettings(await db.settings.get('main'))
    expect(s.proteinTarget).toBe(100)
    expect(s.sleepTarget).toBe(7.5)
    expect(s.trackers.calories).toBe(false)
    expect((await db.supplements.toArray()).map((x) => x.name)).toContain('Yeast protein')
  })
  it('updateDay creates and edits a row', async () => {
    await updateDay('2026-12-14', (d) => { d.eggs = 2 })
    await updateDay('2026-12-14', (d) => { d.fiber = true })
    const row = await db.days.get('2026-12-14')
    expect(row).toMatchObject({ eggs: 2, fiber: true })
  })
  it('saveSettings merges', async () => {
    await saveSettings({ proteinTarget: 120 })
    expect((await db.settings.get('main'))?.sleepTarget).toBe(7.5)
    expect((await db.settings.get('main'))?.proteinTarget).toBe(120)
  })
  it('moveId swaps neighbours', () => {
    expect(moveId(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moveId(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
  })
})
