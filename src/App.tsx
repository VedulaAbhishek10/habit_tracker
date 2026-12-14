import { useEffect, useState } from 'react'
import { useSettings, useSupplements, useFoods, useToday } from './lib/hooks'
import type { DateStr, Settings } from './lib/types'
import { TodayView } from './views/TodayView'
import { GraphsView } from './views/GraphsView'
import { HistoryView } from './views/HistoryView'
import { SettingsView } from './views/SettingsView'
import { cx } from './components/ui'
import { useReminderScheduler } from './lib/reminders'

type Tab = 'today' | 'graphs' | 'history' | 'settings'
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: '✓' },
  { id: 'graphs', label: 'Graphs', icon: '📈' },
  { id: 'history', label: 'History', icon: '📅' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
]

function useTheme(theme: Settings['theme'] | undefined) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || ((theme ?? 'system') === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#0f766e')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

export default function App() {
  const settings = useSettings()
  const supplements = useSupplements()
  const foods = useFoods()
  const today = useToday()
  const [tab, setTab] = useState<Tab>('today')
  const [selected, setSelected] = useState<DateStr | null>(null)
  useTheme(settings?.theme)
  useReminderScheduler(settings)

  // Follow "today" unless the user picked another date explicitly.
  const date = selected ?? today
  const ready = settings && supplements && foods

  const openDay = (d: DateStr) => { setSelected(d === today ? null : d); setTab('today') }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <main className="flex-1 px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
        {ready && (
          <>
            {tab === 'today' && <TodayView date={date} today={today} settings={settings}
              onDateChange={(d) => setSelected(d === today ? null : d)} />}
            {tab === 'settings' && <SettingsView settings={settings} />}
            {tab === 'graphs' && <GraphsView settings={settings} today={today} />}
            {tab === 'history' && <HistoryView settings={settings} today={today} onOpen={openDay} />}
          </>
        )}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto grid max-w-xl grid-cols-4">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
              className={cx('flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium',
                tab === t.id ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400')}>
              <span className="text-xl leading-none">{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
