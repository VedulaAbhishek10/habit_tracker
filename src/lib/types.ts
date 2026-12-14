/** All dates are local-time calendar days formatted YYYY-MM-DD (never UTC timestamps). */
export type DateStr = string

export interface SleepEntry {
  /** "HH:mm" 24h bedtime */
  bed?: string
  /** "HH:mm" 24h wake time */
  wake?: string
  /** Hours slept. Calculated from bed/wake, or typed in directly. */
  hours?: number
  /** 1-5 */
  quality?: number
}

export interface FoodEntry {
  id: string
  /** Link to the quick-add food it came from (if any). Name/protein are copied so history is stable. */
  foodId?: string
  name: string
  protein: number
}

export interface DayLog {
  date: DateStr
  sleep?: SleepEntry
  eggs?: number
  foodEntries?: FoodEntry[]
  /** supplementId -> taken. Untick stores false so "touched" is remembered. */
  supplements?: Record<string, boolean>
  fiber?: boolean
  water?: boolean
  exercise?: boolean
  exerciseNote?: string
  note?: string
  // Optional extras (off by default)
  calories?: number
  weight?: number
  /** 1-5 */
  mood?: number
  updatedAt: number
}

export type SupplementGroup = 'morning' | 'night' | null

export interface Supplement {
  id: string
  name: string
  order: number
  group: SupplementGroup
  /** 'yeast' marks the yeast protein supplement: ticking it adds settings.yeastProteinG to protein. */
  special?: 'yeast'
}

export interface Food {
  id: string
  name: string
  protein: number
  order: number
}

export type TrackerKey =
  | 'sleep' | 'eggs' | 'protein' | 'supplements' | 'fiber' | 'water' | 'exercise' | 'note'
  | 'calories' | 'weight' | 'mood'

export interface Settings {
  id: 'main'
  schemaVersion: number
  proteinTarget: number
  sleepTarget: number
  proteinPerEgg: number
  yeastProteinG: number
  trackers: Record<TrackerKey, boolean>
  reminders: { enabled: boolean; supplementTime: string; logTime: string }
  theme: 'system' | 'light' | 'dark'
  /** 0 = Sunday, 1 = Monday */
  weekStart: 0 | 1
  lastBackupAt?: number
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  schemaVersion: 1,
  proteinTarget: 100,
  sleepTarget: 7.5,
  proteinPerEgg: 6,
  yeastProteinG: 20,
  trackers: {
    sleep: true, eggs: true, protein: true, supplements: true, fiber: true, water: true,
    exercise: true, note: true, calories: false, weight: false, mood: false,
  },
  reminders: { enabled: false, supplementTime: '09:00', logTime: '21:00' },
  theme: 'system',
  weekStart: 1,
}
