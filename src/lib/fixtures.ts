import { DEFAULT_SETTINGS, type DayLog, type Supplement } from './types'

export const supps: Supplement[] = [
  { id: 'mag', name: 'Magnesium glycinate', order: 0, group: 'night' },
  { id: 'yeast', name: 'Yeast protein', order: 1, group: 'morning', special: 'yeast' },
  { id: 'o3', name: 'Omega-3 fatty acids', order: 2, group: null },
]
export const settings = { ...DEFAULT_SETTINGS, proteinPerEgg: 6, yeastProteinG: 20 }
export const day = (date: string, rest: Partial<DayLog> = {}): DayLog => ({ date, updatedAt: 0, ...rest })
export const allTaken = { mag: true, yeast: true, o3: true }
