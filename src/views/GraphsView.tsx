import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { addDays, addMonths, monthRange, parseDate, weekRange } from '../lib/dates'
import { useAllDays, useSupplements } from '../lib/hooks'
import { buildSeries, seriesAverage, type MetricKey } from '../lib/logic'
import { formatHours } from '../lib/sleep'
import type { DateStr, Settings } from '../lib/types'
import { Card, cx } from '../components/ui'

type Period = 'week' | 'month'

const COLORS = { sleep: '#6366f1', protein: '#0d9488', eggs: '#f59e0b', mag: '#8b5cf6', yeast: '#ec4899', o3: '#0ea5e9', fiber: '#22c55e', water: '#06b6d4', exercise: '#f97316' }
const SUPP_COLORS = ['#8b5cf6', '#ec4899', '#0ea5e9', '#14b8a6', '#eab308', '#f43f5e']

function usePeriod(today: DateStr) {
  const [period, setPeriod] = useState<Period>('week')
  const [anchor, setAnchor] = useState<DateStr>(today)
  return { period, anchor, setPeriod, setAnchor }
}

function rangeFor(period: Period, anchor: DateStr, weekStart: 0 | 1) {
  return period === 'week' ? weekRange(anchor, weekStart) : monthRange(anchor)
}

function rangeLabel(dates: DateStr[], period: Period) {
  const a = parseDate(dates[0]), b = parseDate(dates[dates.length - 1])
  if (period === 'month') return a.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const f = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  return `${f(a)} – ${f(b)}`
}

interface ChartCardProps {
  title: string
  today: DateStr
  settings: Settings
  metric: MetricKey
  color: string
  kind: 'value' | 'binary'
  target?: number
  unit?: string
  fmtAvg?: (v: number) => string
  decimals?: number
  yMax?: number
}

function ChartCard(p: ChartCardProps) {
  const logs = useAllDays()
  const supplements = useSupplements() ?? []
  const { period, anchor, setPeriod, setAnchor } = usePeriod(p.today)
  const dates = rangeFor(period, anchor, p.settings.weekStart)
  const points = buildSeries(dates, logs ?? new Map(), p.metric, { settings: p.settings, supplements })
  const avg = seriesAverage(points)
  const binary = p.kind === 'binary'
  const shift = (n: number) => setAnchor(period === 'week' ? addDays(anchor, 7 * n) : addMonths(anchor, n))
  const isCurrent = dates.includes(p.today)
  const data = points.map((pt) => ({ date: pt.date, v: pt.value }))
  const loggedCount = points.filter((x) => x.value !== null).length

  const avgText = avg === null ? '–' : binary ? `${Math.round(avg * 100)}%` : p.fmtAvg ? p.fmtAvg(avg) : `${Math.round(avg * 10) / 10}${p.unit ?? ''}`

  return (
    <Card className="!p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{p.title}</h2>
          <div className="text-xs text-slate-500 dark:text-slate-400">{rangeLabel(dates, period)}</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold tabular-nums leading-none" style={{ color: p.color }}>{avgText}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{binary ? 'completion' : 'average'} · {loggedCount}d logged</div>
        </div>
      </div>

      <div className={binary ? 'mt-1 h-28' : 'mt-2 h-44'}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: binary ? 0 : -18 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-200 dark:stroke-slate-800" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8"
              interval={period === 'week' ? 0 : 'preserveStartEnd'} minTickGap={12}
              tickFormatter={(d: string) => period === 'week' ? parseDate(d).toLocaleDateString(undefined, { weekday: 'narrow' }) : String(Number(d.slice(8)))} />
            {binary
              ? <YAxis domain={[0, 1]} ticks={[0, 1]} width={22} tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />
              : <YAxis domain={[0, (max: number) => Math.ceil(Math.max(max, p.target ?? 0, p.yMax ?? 0) * 1.1)]} allowDecimals={false}
                  tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />}
            <Tooltip
              formatter={(v) => binary ? (v === 1 ? 'Done' : 'Not done') : p.metric.kind === 'sleep' ? formatHours(Number(v)) : `${v}${p.unit ?? ''}`}
              labelFormatter={(d) => parseDate(String(d)).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
              contentStyle={{ borderRadius: 12, fontSize: 12 }} />
            {p.target !== undefined && (
              <ReferenceLine y={p.target} stroke={p.color} strokeDasharray="6 4" strokeOpacity={0.7}
                label={{ value: `target ${p.target}${p.unit ?? ''}`, position: 'insideTopRight', fontSize: 10, fill: p.color }} />
            )}
            <Line name={p.title} dataKey="v" type={binary ? 'stepAfter' : 'linear'} stroke={p.color} strokeWidth={2.5}
              connectNulls={false} dot={{ r: period === 'week' ? 4 : 2.5, fill: p.color }} activeDot={{ r: 6 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <div className="flex rounded-xl border border-slate-300 p-0.5 dark:border-slate-700" role="group" aria-label="Period">
          {(['week', 'month'] as const).map((x) => (
            <button key={x} onClick={() => { setPeriod(x); setAnchor(p.today) }}
              className={cx('min-h-10 rounded-lg px-3 text-sm font-medium capitalize',
                period === x ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950' : 'text-slate-600 dark:text-slate-300')}>{x}</button>
          ))}
        </div>
        <div className="flex-1" />
        <button className="h-10 w-10 rounded-xl border border-slate-300 text-xl dark:border-slate-700" aria-label={`Previous ${period}`} onClick={() => shift(-1)}>‹</button>
        <button className="h-10 w-10 rounded-xl border border-slate-300 text-xl disabled:opacity-30 dark:border-slate-700" aria-label={`Next ${period}`} disabled={isCurrent} onClick={() => shift(1)}>›</button>
      </div>
    </Card>
  )
}

export function GraphsView({ settings, today }: { settings: Settings; today: DateStr }) {
  const supplements = useSupplements() ?? []
  const t = settings.trackers
  const common = { today, settings }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Graphs</h1>
      {t.sleep && <ChartCard {...common} title="Sleep hours" metric={{ kind: 'sleep' }} color={COLORS.sleep} kind="value"
        target={settings.sleepTarget} unit="h" fmtAvg={formatHours} />}
      {t.protein && <ChartCard {...common} title="Protein" metric={{ kind: 'protein' }} color={COLORS.protein} kind="value"
        target={settings.proteinTarget} unit=" g" />}
      {t.eggs && <ChartCard {...common} title="Eggs" metric={{ kind: 'eggs' }} color={COLORS.eggs} kind="value" yMax={4} />}
      {t.supplements && supplements.map((s, i) => (
        <ChartCard key={s.id} {...common} title={s.name} metric={{ kind: 'supplement', id: s.id }} color={SUPP_COLORS[i % SUPP_COLORS.length]} kind="binary" />
      ))}
      {t.fiber && <ChartCard {...common} title="Fiber" metric={{ kind: 'flag', field: 'fiber' }} color={COLORS.fiber} kind="binary" />}
      {t.water && <ChartCard {...common} title="Water goal" metric={{ kind: 'flag', field: 'water' }} color={COLORS.water} kind="binary" />}
      {t.exercise && <ChartCard {...common} title="Exercise" metric={{ kind: 'flag', field: 'exercise' }} color={COLORS.exercise} kind="binary" />}
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">Days with nothing logged leave a gap in the line; they are not counted as zero.</p>
    </div>
  )
}
