import type { DayLog, Settings, Supplement } from './types'

export interface ProteinBreakdown {
  eggs: number
  foods: number
  yeast: number
  total: number
}

/** Daily protein = eggs × per-egg + food entries + yeast protein serving (if ticked). */
export function proteinBreakdown(
  log: DayLog | undefined,
  settings: Pick<Settings, 'proteinPerEgg' | 'yeastProteinG'>,
  supplements: Pick<Supplement, 'id' | 'special'>[],
): ProteinBreakdown {
  const eggs = (log?.eggs ?? 0) * settings.proteinPerEgg
  const foods = (log?.foodEntries ?? []).reduce((s, f) => s + (f.protein || 0), 0)
  const yeastTicked = supplements.some((s) => s.special === 'yeast' && log?.supplements?.[s.id])
  const yeast = yeastTicked ? settings.yeastProteinG : 0
  const round = (n: number) => Math.round(n * 10) / 10
  return { eggs: round(eggs), foods: round(foods), yeast: round(yeast), total: round(eggs + foods + yeast) }
}

export const proteinTotal = (...args: Parameters<typeof proteinBreakdown>) =>
  proteinBreakdown(...args).total
