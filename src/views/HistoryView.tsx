import { useState } from 'react'
import { addMonths, monthRange, parseDate } from '../lib/dates'
import { useAllDays, useSupplements } from '../lib/hooks'
import { dayCompletion, isLogged, supplementStreak } from '../lib/logic'
import type { DateStr, Settings } from '../lib/types'
import { Card, cx } from '../components/ui'

export function HistoryView({ settings, today, onOpen }: { settings: Settings; today: DateStr; onOpen: (d: DateStr) => void }) {
  const logs = useAllDays()
  const supplements = useSupplements() ?? []
  const [anchor, setAnchor] = useState<DateStr>(today)
  const dates = monthRange(anchor)
  const lead = (parseDate(dates[0]).getDay() - settings.weekStart + 7) % 7
  const dow = settings.weekStart === 1 ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const streak = supplementStreak(logs ?? new Map(), supplements, today)
  const isCurrentMonth = dates.includes(today)
  const title = parseDate(dates[0]).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const nav = 'h-11 w-11 rounded-xl border border-slate-300 text-xl disabled:opacity-30 dark:border-slate-700'

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">History</h1>

      {settings.trackers.supplements && (
        <Card highlight={streak.current >= 3}>
          <div className="flex items-center gap-4">
            <div className="text-4xl">🔥</div>
            <div className="flex-1">
              <div className="text-3xl font-bold tabular-nums">{streak.current} <span className="text-base font-medium text-slate-500 dark:text-slate-400">day{streak.current === 1 ? '' : 's'}</span></div>
              <div className="text-sm text-slate-500 dark:text-slate-400">Supplement streak · best {streak.best}</div>
            </div>
          </div>
          {supplements.length === 0 && <p className="mt-2 text-sm text-slate-500">Add supplements in Settings to start a streak.</p>}
        </Card>
      )}

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button className={nav} aria-label="Previous month" onClick={() => setAnchor(addMonths(anchor, -1))}>‹</button>
          <h2 className="font-semibold">{title}</h2>
          <button className={nav} aria-label="Next month" disabled={isCurrentMonth} onClick={() => setAnchor(addMonths(anchor, 1))}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500 dark:text-slate-400">
          {dow.map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: lead }, (_, i) => <div key={`b${i}`} />)}
          {dates.map((d) => {
            const log = logs?.get(d)
            const logged = isLogged(log)
            const c = dayCompletion(log, settings, supplements)
            const full = logged && c.total > 0 && c.done === c.total
            const future = d > today
            return (
              <button key={d} disabled={future} onClick={() => onOpen(d)} aria-label={`${d}${full ? ', complete' : logged ? ', partly done' : ', nothing logged'}`}
                className={cx('flex aspect-square flex-col items-center justify-center rounded-xl border text-sm active:scale-95 disabled:opacity-30',
                  d === today ? 'border-teal-500 border-2' : 'border-transparent',
                  full ? 'bg-emerald-100 dark:bg-emerald-950' : logged ? 'bg-amber-50 dark:bg-amber-950/40' : 'bg-slate-100 dark:bg-slate-800/60')}>
                <span className="font-medium">{Number(d.slice(8))}</span>
                <span className={cx('text-[10px] leading-none', full ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400')}>
                  {logged && c.total > 0 ? (full ? '✓' : `${c.done}/${c.total}`) : '·'}
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span><span className="mr-1 inline-block h-3 w-3 rounded bg-emerald-200 align-middle dark:bg-emerald-900" />all done</span>
          <span><span className="mr-1 inline-block h-3 w-3 rounded bg-amber-100 align-middle dark:bg-amber-950" />partly</span>
          <span><span className="mr-1 inline-block h-3 w-3 rounded bg-slate-200 align-middle dark:bg-slate-700" />nothing logged</span>
        </div>
      </Card>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">Tap a day to view or edit it.</p>
    </div>
  )
}
