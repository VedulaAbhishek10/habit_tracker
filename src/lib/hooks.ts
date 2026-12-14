import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, normalizeSettings } from './db'
import { msUntilMidnight, todayStr } from './dates'
import type { DateStr, DayLog, Food, Settings, Supplement } from './types'

export function useSettings(): Settings | undefined {
  const raw = useLiveQuery(() => db.settings.get('main'), [], null)
  return useMemo(() => (raw === null ? undefined : normalizeSettings(raw)), [raw])
}

export function useSupplements(): Supplement[] | undefined {
  return useLiveQuery(() => db.supplements.orderBy('order').toArray(), [])
}

export function useFoods(): Food[] | undefined {
  return useLiveQuery(() => db.foods.orderBy('order').toArray(), [])
}

/** One day. Returns `null` while loading, `undefined` when no row exists. */
export function useDay(date: DateStr): DayLog | undefined | null {
  return useLiveQuery(() => db.days.get(date), [date], null)
}

/** Every logged day as a Map. The data set is tiny (one row/day), so load it all. */
export function useAllDays(): Map<DateStr, DayLog> | undefined {
  const rows = useLiveQuery(() => db.days.toArray(), [])
  return useMemo(() => (rows ? new Map(rows.map((r) => [r.date, r])) : undefined), [rows])
}

/** Local "today" that rolls over at local midnight and when the tab regains focus. */
export function useToday(): DateStr {
  const [today, setToday] = useState(() => todayStr())
  useEffect(() => {
    const refresh = () => setToday(todayStr())
    let timer = window.setTimeout(function tick() {
      refresh()
      timer = window.setTimeout(tick, msUntilMidnight() + 500)
    }, msUntilMidnight() + 500)
    const onVis = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return today
}
