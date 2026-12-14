import type { ReactNode } from 'react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Card({ title, right, children, highlight, className }: {
  title?: ReactNode; right?: ReactNode; children: ReactNode; highlight?: boolean; className?: string
}) {
  return (
    <section className={cx(
      'rounded-2xl border p-4 shadow-sm transition-colors',
      highlight
        ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-600 dark:bg-emerald-950/40'
        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
      className,
    )}>
      {(title || right) && (
        <header className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{title}</h2>
          {right && <div className="text-sm text-slate-500 dark:text-slate-400">{right}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, format, label }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number
  format?: (v: number) => string; label: string
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100))
  const btn = 'h-14 w-14 shrink-0 rounded-2xl text-3xl font-semibold leading-none select-none active:scale-95 transition disabled:opacity-30 ' +
    'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" aria-label={`Decrease ${label}`} className={btn} disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}>−</button>
      <div className="min-w-0 flex-1 text-center text-3xl font-bold tabular-nums">{format ? format(value) : value}</div>
      <button type="button" aria-label={`Increase ${label}`} className={btn} disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}>+</button>
    </div>
  )
}

export function CheckRow({ checked, onChange, label, sub, className }: {
  checked: boolean; onChange: (v: boolean) => void; label: ReactNode; sub?: ReactNode; className?: string
}) {
  return (
    <label className={cx(
      'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-1 py-2 select-none', className)}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={cx(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 text-xl font-bold transition peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500',
        checked ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
          : 'border-slate-300 bg-transparent text-transparent dark:border-slate-600')}>✓</span>
      <span className="min-w-0 flex-1">
        <span className={cx('block text-base', checked && 'font-medium')}>{label}</span>
        {sub && <span className="block text-sm text-slate-500 dark:text-slate-400">{sub}</span>}
      </span>
    </label>
  )
}

export function Chip({ children, onClick, tone = 'default', className }: {
  children: ReactNode; onClick?: () => void; tone?: 'default' | 'active'; className?: string
}) {
  return (
    <button type="button" onClick={onClick} className={cx(
      'min-h-11 rounded-full border px-4 py-2 text-sm font-medium active:scale-95 transition select-none',
      tone === 'active'
        ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
        : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800',
      className)}>{children}</button>
  )
}

export function ProgressBar({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const done = max > 0 && value >= max
  return (
    <div role="progressbar" aria-valuenow={Math.round(value)} aria-valuemax={max}
      className={cx('h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800', className)}>
      <div className={cx('h-full rounded-full transition-all', done ? 'bg-emerald-500' : 'bg-teal-500')} style={{ width: `${pct}%` }} />
    </div>
  )
}

export const inputCls =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-950 ' +
  'focus:outline-none focus:ring-2 focus:ring-teal-500'

export const btnPrimary =
  'min-h-12 rounded-xl bg-teal-600 px-5 py-2 font-semibold text-white active:scale-95 transition dark:bg-teal-500 dark:text-slate-950 disabled:opacity-40'
export const btnGhost =
  'min-h-12 rounded-xl border border-slate-300 px-5 py-2 font-medium active:scale-95 transition dark:border-slate-700'
