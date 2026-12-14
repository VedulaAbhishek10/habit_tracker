import { useEffect, useState } from 'react'
import { addDays, parseDate } from '../lib/dates'
import { useDay, useFoods, useSupplements } from '../lib/hooks'
import { updateDay } from '../lib/db'
import { allSupplementsTaken, supplementsTakenCount } from '../lib/logic'
import { proteinBreakdown } from '../lib/protein'
import { formatHours, sleepDuration, sleepHours } from '../lib/sleep'
import { uid } from '../lib/id'
import type { DateStr, DayLog, Settings, Supplement } from '../lib/types'
import { dueReminders } from '../lib/reminders'
import { exportJson } from './BackupCard'
import { useAllDays } from '../lib/hooks'
import { btnPrimary, Card, CheckRow, Chip, cx, inputCls, ProgressBar, Stepper } from '../components/ui'


export function TodayView({ date, today, settings, onDateChange }: {
  date: DateStr; today: DateStr; settings: Settings; onDateChange: (d: DateStr) => void
}) {
  const row = useDay(date)
  const supplements = useSupplements() ?? []
  const foods = useFoods() ?? []
  const log: DayLog | undefined = row ?? undefined
  const t = settings.trackers
  const edit = (fn: (d: DayLog) => void) => updateDay(date, fn)

  return (
    <div className="space-y-4">
      <DateSwitcher date={date} today={today} onChange={onDateChange} />
      {date === today && <ReminderBanner log={log} settings={settings} supplements={supplements} />}
      <BackupNudge lastBackupAt={settings.lastBackupAt} />
      <div className={cx('space-y-4', row === null && 'invisible')}>
        {t.sleep && <SleepCard log={log} target={settings.sleepTarget} edit={edit} />}
        {t.eggs && <EggsCard log={log} perEgg={settings.proteinPerEgg} edit={edit} />}
        {t.protein && <ProteinCard log={log} settings={settings} supplements={supplements} foods={foods} edit={edit} />}
        {t.supplements && <SupplementsCard log={log} settings={settings} supplements={supplements} edit={edit} />}
        {(t.fiber || t.water || t.exercise) && (
          <Card>
            {t.fiber && <CheckRow checked={!!log?.fiber} onChange={(v) => edit((d) => { d.fiber = v })} label="Had enough fiber today" />}
            {t.water && <CheckRow checked={!!log?.water} onChange={(v) => edit((d) => { d.water = v })} label="Drank enough water" />}
            {t.exercise && (
              <>
                <CheckRow checked={!!log?.exercise} onChange={(v) => edit((d) => { d.exercise = v })} label="Exercised today" />
                {log?.exercise && (
                  <DebouncedInput className={cx(inputCls, 'mt-1')} placeholder="What did you do? (optional)"
                    value={log.exerciseNote ?? ''} onCommit={(v) => edit((d) => { d.exerciseNote = v })} />
                )}
              </>
            )}
          </Card>
        )}
        {(t.calories || t.weight || t.mood) && <ExtrasCard log={log} settings={settings} edit={edit} />}
        {t.note && (
          <Card title="Note">
            <DebouncedInput className={inputCls} placeholder="One line about today…" maxLength={200}
              value={log?.note ?? ''} onCommit={(v) => edit((d) => { d.note = v })} />
          </Card>
        )}
      </div>
    </div>
  )
}

/** Text input that keeps local state and saves on blur / after a short pause. */
function DebouncedInput({ value, onCommit, ...rest }: {
  value: string; onCommit: (v: string) => void
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [local, setLocal] = useState<{ base: string; text: string }>({ base: value, text: value })
  // Re-sync when the stored value changes from outside (e.g. switching day).
  const text = local.base === value ? local.text : value
  return (
    <input {...rest} value={text}
      onChange={(e) => setLocal({ base: value, text: e.target.value })}
      onBlur={() => { if (text !== value) onCommit(text) }} />
  )
}

function DateSwitcher({ date, today, onChange }: { date: DateStr; today: DateStr; onChange: (d: DateStr) => void }) {
  const isToday = date === today
  const label = parseDate(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
  const nav = 'h-12 w-12 shrink-0 rounded-xl border border-slate-300 text-2xl active:scale-95 disabled:opacity-30 dark:border-slate-700'
  return (
    <div className="flex items-center gap-2">
      <button className={nav} aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}>‹</button>
      <label className="relative flex-1 text-center">
        <span className="block text-lg font-semibold leading-tight">{isToday ? 'Today' : label}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{isToday ? label : date}</span>
        <input type="date" aria-label="Pick a date" className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          value={date} max={today}
          onChange={(e) => e.target.value && onChange(e.target.value > today ? today : e.target.value)} />
      </label>
      <button className={nav} aria-label="Next day" disabled={isToday} onClick={() => onChange(addDays(date, 1))}>›</button>
      {!isToday && <button className="h-12 rounded-xl bg-teal-600 px-3 text-sm font-semibold text-white dark:bg-teal-500 dark:text-slate-950"
        onClick={() => onChange(today)}>Today</button>}
    </div>
  )
}

type Edit = (fn: (d: DayLog) => void) => Promise<void>

function SleepCard({ log, target, edit }: { log?: DayLog; target: number; edit: Edit }) {
  const s = log?.sleep
  const hours = sleepHours(s)
  const calc = sleepDuration(s?.bed, s?.wake)
  const setTime = (k: 'bed' | 'wake', v: string) => edit((d) => {
    d.sleep = { ...d.sleep, [k]: v || undefined }
    delete d.sleep.hours // times take over from a direct entry
  })
  return (
    <Card title="Sleep" right={hours !== null && <span className={hours >= target ? 'text-emerald-600 dark:text-emerald-400' : ''}>target {formatHours(target)}</span>}>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm text-slate-500 dark:text-slate-400">Bedtime
          <input type="time" className={cx(inputCls, 'mt-1 text-lg')} value={s?.bed ?? ''} onChange={(e) => setTime('bed', e.target.value)} />
        </label>
        <label className="text-sm text-slate-500 dark:text-slate-400">Wake time
          <input type="time" className={cx(inputCls, 'mt-1 text-lg')} value={s?.wake ?? ''} onChange={(e) => setTime('wake', e.target.value)} />
        </label>
      </div>
      <div className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">
        {calc !== null && s?.hours === undefined ? 'Calculated from times' : 'Or enter hours directly'}
      </div>
      <Stepper label="sleep hours" value={hours ?? 0} min={0} max={24} step={0.25}
        format={(v) => (hours === null ? '–' : formatHours(v))}
        onChange={(v) => edit((d) => { d.sleep = { ...d.sleep, hours: v } })} />
      <div className="mt-4">
        <div className="mb-1 text-sm text-slate-500 dark:text-slate-400">Sleep quality</div>
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <Chip key={n} tone={s?.quality === n ? 'active' : 'default'} className="rounded-xl text-lg"
              onClick={() => edit((d) => { d.sleep = { ...d.sleep, quality: d.sleep?.quality === n ? undefined : n } })}>{n}</Chip>
          ))}
        </div>
      </div>
    </Card>
  )
}

function EggsCard({ log, perEgg, edit }: { log?: DayLog; perEgg: number; edit: Edit }) {
  const eggs = log?.eggs ?? 0
  return (
    <Card title="Eggs" right={`${perEgg} g protein each`}>
      <Stepper label="eggs" value={eggs} max={50} onChange={(v) => edit((d) => { d.eggs = v })} />
    </Card>
  )
}

function ProteinCard({ log, settings, supplements, foods, edit }: {
  log?: DayLog; settings: Settings; supplements: Supplement[]
  foods: { id: string; name: string; protein: number }[]; edit: Edit
}) {
  const b = proteinBreakdown(log, settings, supplements)
  const [grams, setGrams] = useState('')
  const [name, setName] = useState('')
  const add = (n: string, p: number, foodId?: string) => edit((d) => {
    d.foodEntries = [...(d.foodEntries ?? []), { id: uid(), foodId, name: n, protein: p }]
  })
  const g = Number(grams)
  const remain = Math.max(0, settings.proteinTarget - b.total)
  return (
    <Card title="Protein" right={b.total >= settings.proteinTarget ? 'Target reached 🎉' : `${remain} g to go`}>
      <div className="mb-2 flex items-baseline justify-between">
        <div className="text-3xl font-bold tabular-nums">{b.total}<span className="text-base font-medium text-slate-500 dark:text-slate-400"> / {settings.proteinTarget} g</span></div>
      </div>
      <ProgressBar value={b.total} max={settings.proteinTarget} />
      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        eggs {b.eggs} g · food {b.foods} g · yeast protein {b.yeast} g
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {foods.map((f) => <Chip key={f.id} onClick={() => add(f.name, f.protein, f.id)}>{f.name} <span className="text-slate-500 dark:text-slate-400">+{f.protein}</span></Chip>)}
        {foods.length === 0 && <p className="text-sm text-slate-500">Add quick-add foods in Settings.</p>}
      </div>

      <form className="mt-3 flex gap-2" onSubmit={(e) => {
        e.preventDefault()
        if (g > 0) { add(name.trim() || 'Custom', g); setGrams(''); setName('') }
      }}>
        <input className={cx(inputCls, 'w-28')} inputMode="decimal" placeholder="grams" aria-label="Protein grams"
          value={grams} onChange={(e) => setGrams(e.target.value.replace(/[^0-9.]/g, ''))} />
        <input className={inputCls} placeholder="label (optional)" aria-label="Entry label" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={btnPrimary} disabled={!(g > 0)}>Add</button>
      </form>

      {(log?.foodEntries?.length ?? 0) > 0 && (
        <ul className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">
          {log!.foodEntries!.map((f) => (
            <li key={f.id} className="flex items-center justify-between py-1">
              <span>{f.name} · {f.protein} g</span>
              <button className="h-10 w-10 rounded-lg text-lg text-slate-500 active:bg-slate-100 dark:active:bg-slate-800" aria-label={`Remove ${f.name}`}
                onClick={() => edit((d) => { d.foodEntries = (d.foodEntries ?? []).filter((x) => x.id !== f.id) })}>✕</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function SupplementsCard({ log, settings, supplements, edit }: {
  log?: DayLog; settings: Settings; supplements: Supplement[]; edit: Edit
}) {
  const taken = supplementsTakenCount(log, supplements)
  const all = allSupplementsTaken(log, supplements)
  const groups: [string, Supplement[]][] = [
    ['Morning', supplements.filter((s) => s.group === 'morning')],
    ['Night', supplements.filter((s) => s.group === 'night')],
    ['', supplements.filter((s) => !s.group)],
  ]
  const multi = groups.filter(([, l]) => l.length).length > 1
  return (
    <Card title="Supplements" highlight={all}
      right={<span className={cx('font-semibold', all && 'text-emerald-700 dark:text-emerald-300')}>{taken}/{supplements.length} taken{all ? ' ✓' : ''}</span>}>
      {groups.map(([label, list]) => list.length > 0 && (
        <div key={label}>
          {multi && label && <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>}
          {list.map((s) => (
            <CheckRow key={s.id} checked={log?.supplements?.[s.id] === true}
              onChange={(v) => edit((d) => { d.supplements = { ...d.supplements, [s.id]: v } })}
              label={s.name} sub={s.special === 'yeast' ? `+${settings.yeastProteinG} g protein` : undefined} />
          ))}
        </div>
      ))}
      {supplements.length === 0 && <p className="text-sm text-slate-500">No supplements yet. Add some in Settings.</p>}
    </Card>
  )
}

function ExtrasCard({ log, settings, edit }: { log?: DayLog; settings: Settings; edit: Edit }) {
  const t = settings.trackers
  const num = (k: 'calories' | 'weight', v: string) => edit((d) => { d[k] = v === '' ? undefined : Number(v) })
  return (
    <Card title="Extras">
      <div className="grid grid-cols-2 gap-3">
        {t.calories && <label className="text-sm text-slate-500">Calories (kcal)
          <input className={cx(inputCls, 'mt-1')} inputMode="numeric" value={log?.calories ?? ''} onChange={(e) => num('calories', e.target.value.replace(/[^0-9.]/g, ''))} /></label>}
        {t.weight && <label className="text-sm text-slate-500">Weight (kg)
          <input className={cx(inputCls, 'mt-1')} inputMode="decimal" value={log?.weight ?? ''} onChange={(e) => num('weight', e.target.value.replace(/[^0-9.]/g, ''))} /></label>}
      </div>
      {t.mood && (
        <div className="mt-3">
          <div className="mb-1 text-sm text-slate-500">Mood</div>
          <div className="grid grid-cols-5 gap-2">
            {['😞', '🙁', '😐', '🙂', '😄'].map((e, i) => (
              <Chip key={i} tone={log?.mood === i + 1 ? 'active' : 'default'} className="rounded-xl text-xl"
                onClick={() => edit((d) => { d.mood = d.mood === i + 1 ? undefined : i + 1 })}>{e}</Chip>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}


/** Gentle reminder to back up once there is data worth protecting. */
function BackupNudge({ lastBackupAt }: { lastBackupAt?: number }) {
  const days = useAllDays()
  const [hidden, setHidden] = useState(false)
  const stale = !lastBackupAt || Date.now() - lastBackupAt > 7 * 86400000
  if (hidden || !days || days.size < 3 || !stale) return null
  return (
    <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <span className="flex-1">Your data lives only on this device. {lastBackupAt ? 'It’s been a week since your last backup.' : 'You haven’t backed up yet.'}</span>
      <button className="min-h-10 rounded-lg bg-amber-600 px-3 font-semibold text-white" onClick={() => exportJson(true)}>Back up</button>
      <button className="h-10 w-8" aria-label="Dismiss" onClick={() => setHidden(true)}>✕</button>
    </div>
  )
}

/** In-app fallback for reminders: works everywhere, even without notification permission. */
function ReminderBanner({ log, settings, supplements }: { log?: DayLog; settings: Settings; supplements: Supplement[] }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(id) }, [])
  const due = dueReminders(now, settings, log, supplements)
  if (due.length === 0) return null
  return (
    <div role="status" className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900 dark:bg-teal-950/50 dark:text-teal-100">
      {due.map((r) => <div key={r.kind}>🔔 <b>{r.title}:</b> {r.body}</div>)}
    </div>
  )
}
