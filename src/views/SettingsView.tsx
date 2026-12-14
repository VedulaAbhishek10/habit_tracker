import { useState } from 'react'
import { useFoods, useSupplements } from '../lib/hooks'
import {
  addFood, addSupplement, moveId, removeFood, removeSupplement, reorder, saveSettings, updateFood, updateSupplement,
} from '../lib/db'
import type { Food, Settings, Supplement, TrackerKey } from '../lib/types'
import { btnPrimary, Card, CheckRow, cx, inputCls } from '../components/ui'
import { NumberField } from '../components/NumberField'
import { BackupCard } from './BackupCard'
import { RemindersCard } from './RemindersCard'

const TRACKERS: { key: TrackerKey; label: string; extra?: boolean }[] = [
  { key: 'sleep', label: 'Sleep' }, { key: 'eggs', label: 'Eggs' }, { key: 'protein', label: 'Protein' },
  { key: 'supplements', label: 'Supplements' }, { key: 'fiber', label: 'Fiber' }, { key: 'water', label: 'Water goal' },
  { key: 'exercise', label: 'Exercise' }, { key: 'note', label: 'Daily note' },
  { key: 'calories', label: 'Calories', extra: true }, { key: 'weight', label: 'Weight', extra: true }, { key: 'mood', label: 'Mood', extra: true },
]

export function SettingsView({ settings }: { settings: Settings }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>

      <BackupCard settings={settings} />

      <Card title="Daily targets">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Protein" suffix="g" value={settings.proteinTarget} min={1} onCommit={(v) => saveSettings({ proteinTarget: v })} />
          <NumberField label="Sleep" suffix="h" value={settings.sleepTarget} min={1} max={24} step="0.25" onCommit={(v) => saveSettings({ sleepTarget: v })} />
        </div>
      </Card>

      <Card title="Protein sources">
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Per egg" suffix="g" value={settings.proteinPerEgg} onCommit={(v) => saveSettings({ proteinPerEgg: v })} />
          <NumberField label="Per yeast protein serving" suffix="g" value={settings.yeastProteinG} onCommit={(v) => saveSettings({ yeastProteinG: v })} />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Changes apply to every day’s total, including past days.</p>
      </Card>

      <Card title="Trackers">
        {TRACKERS.map((t) => (
          <CheckRow key={t.key} checked={settings.trackers[t.key]} label={t.label} sub={t.extra ? 'Optional extra' : undefined}
            onChange={(v) => saveSettings({ trackers: { ...settings.trackers, [t.key]: v } })} />
        ))}
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Turning a tracker off hides it; existing data is kept.</p>
      </Card>

      <SupplementsEditor />
      <FoodsEditor />
      <RemindersCard settings={settings} />

      <Card title="Appearance">
        <div className="grid grid-cols-3 gap-2">
          {(['system', 'light', 'dark'] as const).map((th) => (
            <button key={th} onClick={() => saveSettings({ theme: th })}
              className={cx('min-h-12 rounded-xl border text-sm font-medium capitalize',
                settings.theme === th ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950' : 'border-slate-300 dark:border-slate-700')}>{th}</button>
          ))}
        </div>
        <label className="mt-3 block text-sm text-slate-600 dark:text-slate-400">Week starts on
          <select className={cx(inputCls, 'mt-1')} value={settings.weekStart} onChange={(e) => saveSettings({ weekStart: Number(e.target.value) as 0 | 1 })}>
            <option value={1}>Monday</option><option value={0}>Sunday</option>
          </select>
        </label>
      </Card>
    </div>
  )
}

const iconBtn = 'h-11 w-11 shrink-0 rounded-lg border border-slate-300 text-lg active:scale-95 disabled:opacity-30 dark:border-slate-700'

function SupplementsEditor() {
  const list = useSupplements() ?? []
  const [name, setName] = useState('')
  const ids = list.map((s) => s.id)
  const move = (id: string, dir: -1 | 1) => reorder('supplements', moveId(ids, id, dir))
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (name.trim()) { addSupplement(name); setName('') } }
  return (
    <Card title="Supplements">
      <ul className="space-y-3">
        {list.map((s, i) => <SupplementRow key={s.id} s={s} first={i === 0} last={i === list.length - 1} move={move} offerYeast={!list.some((x) => x.special === 'yeast')} />)}
      </ul>
      <form className="mt-4 flex gap-2" onSubmit={submit}>
        <input className={inputCls} placeholder="New supplement name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={btnPrimary} disabled={!name.trim()}>Add</button>
      </form>
    </Card>
  )
}

function SupplementRow({ s, first, last, move, offerYeast }: {
  s: Supplement; first: boolean; last: boolean; move: (id: string, d: -1 | 1) => void; offerYeast: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => { if (draft !== null && draft.trim() && draft !== s.name) updateSupplement(s.id, { name: draft.trim() }); setDraft(null) }
  return (
    <li className="rounded-xl border border-slate-200 p-2 dark:border-slate-800">
      <input className={inputCls} aria-label="Supplement name" value={draft ?? s.name}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} />
      <div className="mt-2 flex items-center gap-2">
        <select className={cx(inputCls, 'h-11 flex-1')} aria-label="Group" value={s.group ?? ''}
          onChange={(e) => updateSupplement(s.id, { group: (e.target.value || null) as Supplement['group'] })}>
          <option value="">No group</option><option value="morning">Morning</option><option value="night">Night</option>
        </select>
        <button className={iconBtn} aria-label="Move up" disabled={first} onClick={() => move(s.id, -1)}>↑</button>
        <button className={iconBtn} aria-label="Move down" disabled={last} onClick={() => move(s.id, 1)}>↓</button>
        <button className={cx(iconBtn, 'text-red-600')} aria-label={`Delete ${s.name}`}
          onClick={() => { if (confirm(`Remove “${s.name}”? Past days keep their data but it won’t appear in totals.`)) removeSupplement(s.id) }}>✕</button>
      </div>
      {(s.special === 'yeast' || offerYeast) && (
        <CheckRow className="min-h-11" checked={s.special === 'yeast'} label="Counts as yeast protein"
          sub={s.special === 'yeast' ? 'Ticking it adds the yeast grams to protein' : undefined}
          onChange={(v) => updateSupplement(s.id, { special: v ? 'yeast' : undefined })} />
      )}
    </li>
  )
}

function FoodsEditor() {
  const list = useFoods() ?? []
  const [name, setName] = useState('')
  const [protein, setProtein] = useState('')
  const ids = list.map((f) => f.id)
  const p = Number(protein)
  return (
    <Card title="Quick-add foods" right="name + protein g">
      <ul className="space-y-2">
        {list.map((f, i) => (
          <FoodRow key={f.id} f={f} first={i === 0} last={i === list.length - 1}
            move={(d) => reorder('foods', moveId(ids, f.id, d))} />
        ))}
      </ul>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim() && p > 0) { addFood(name, p); setName(''); setProtein('') } }}>
        <input className={inputCls} placeholder="Food (e.g. Curd, bowl)" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={cx(inputCls, 'w-24')} inputMode="decimal" placeholder="g" aria-label="Protein grams" value={protein}
          onChange={(e) => setProtein(e.target.value.replace(/[^0-9.]/g, ''))} />
        <button className={btnPrimary} disabled={!name.trim() || !(p > 0)}>Add</button>
      </form>
    </Card>
  )
}

function FoodRow({ f, first, last, move }: { f: Food; first: boolean; last: boolean; move: (d: -1 | 1) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => { if (draft !== null && draft.trim() && draft !== f.name) updateFood(f.id, { name: draft.trim() }); setDraft(null) }
  return (
    <li className="rounded-xl border border-slate-200 p-2 dark:border-slate-800">
      <input className={inputCls} aria-label="Food name" value={draft ?? f.name} onChange={(e) => setDraft(e.target.value)} onBlur={commit} />
      <div className="mt-2 flex items-center gap-2">
        <NumberField className="flex-1" label="" suffix="g protein" value={f.protein} onCommit={(v) => updateFood(f.id, { protein: v })} />
        <button className={iconBtn} aria-label="Move up" disabled={first} onClick={() => move(-1)}>↑</button>
        <button className={iconBtn} aria-label="Move down" disabled={last} onClick={() => move(1)}>↓</button>
        <button className={cx(iconBtn, 'text-red-600')} aria-label={`Delete ${f.name}`} onClick={() => removeFood(f.id)}>✕</button>
      </div>
    </li>
  )
}
