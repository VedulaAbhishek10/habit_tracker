import { useState } from 'react'
import { cx, inputCls } from './ui'

/** Numeric text field: edits freely, commits a valid number on blur/Enter. */
export function NumberField({ value, onCommit, min = 0, max = 100000, step = 'any', label, suffix, className }: {
  value: number; onCommit: (v: number) => void; min?: number; max?: number; step?: string
  label: string; suffix?: string; className?: string
}) {
  const [draft, setDraft] = useState<{ base: number; text: string } | null>(null)
  const text = draft && draft.base === value ? draft.text : String(value)
  const commit = () => {
    if (!draft) return
    const n = Number(draft.text)
    if (draft.text.trim() !== '' && Number.isFinite(n) && n >= min && n <= max) onCommit(n)
    setDraft(null)
  }
  return (
    <label className={cx('block text-sm text-slate-600 dark:text-slate-400', className)}>
      {label}
      <span className={cx("flex items-center gap-2", label && "mt-1")}>
        <input className={inputCls} type="number" inputMode="decimal" step={step} min={min} max={max} value={text}
          onChange={(e) => setDraft({ base: value, text: e.target.value })}
          onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
        {suffix && <span className="shrink-0">{suffix}</span>}
      </span>
    </label>
  )
}
