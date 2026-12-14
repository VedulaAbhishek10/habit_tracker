import { useEffect } from 'react'
import { db, normalizeSettings } from './db'
import { parseTime } from './sleep'
import { allSupplementsTaken, isLogged } from './logic'
import { todayStr } from './dates'
import type { DayLog, Settings, Supplement } from './types'

export type ReminderKind = 'supplements' | 'log'
export interface DueReminder { kind: ReminderKind; title: string; body: string }

const minutesNow = (d: Date) => d.getHours() * 60 + d.getMinutes()

/**
 * Which reminders are due right now? A reminder is due once its time of day has passed and the
 * thing it nags about is still undone. Pure so it can be unit tested.
 */
export function dueReminders(now: Date, settings: Settings, log: DayLog | undefined, supplements: Supplement[]): DueReminder[] {
  if (!settings.reminders.enabled) return []
  const out: DueReminder[] = []
  const m = minutesNow(now)
  const sT = parseTime(settings.reminders.supplementTime)
  const lT = parseTime(settings.reminders.logTime)
  if (settings.trackers.supplements && sT !== null && m >= sT && supplements.length > 0 && !allSupplementsTaken(log, supplements))
    out.push({ kind: 'supplements', title: 'Supplements', body: 'You haven’t ticked all your supplements today.' })
  if (lT !== null && m >= lT && !isLogged(log))
    out.push({ kind: 'log', title: 'Log your day', body: 'Nothing logged yet today. It takes a minute.' })
  return out
}

// ---------- capability detection ----------

export type NotifSupport =
  | { state: 'unsupported' }
  | { state: 'ios-needs-install' }
  | { state: 'denied' }
  | { state: 'default' }
  | { state: 'granted' }

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function notificationSupport(): NotifSupport {
  if (isIOS() && !isStandalone()) return { state: 'ios-needs-install' }
  if (!('Notification' in window)) return { state: 'unsupported' }
  return { state: Notification.permission as 'default' | 'denied' | 'granted' }
}

export async function showNotification(title: string, body: string, tag: string) {
  const opts: NotificationOptions = { body, tag, icon: './icon-192.png', badge: './icon-192.png' }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return await reg.showNotification(title, opts)
  } catch { /* fall through */ }
  new Notification(title, opts)
}

const firedKey = (kind: ReminderKind, date: string) => `reminder-fired:${kind}:${date}`

/** While the app is open (or backgrounded), check once a minute and notify at most once per kind per day. */
export function useReminderScheduler(settings: Settings | undefined) {
  useEffect(() => {
    if (!settings?.reminders.enabled) return
    const tick = async () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return
      const now = new Date(), date = todayStr(now)
      const s = normalizeSettings(await db.settings.get('main'))
      const [log, supplements] = await Promise.all([db.days.get(date), db.supplements.toArray()])
      for (const r of dueReminders(now, s, log, supplements)) {
        if (localStorage.getItem(firedKey(r.kind, date))) continue
        localStorage.setItem(firedKey(r.kind, date), '1')
        await showNotification(r.title, r.body, r.kind)
      }
    }
    tick()
    const id = window.setInterval(tick, 60_000)
    const onVis = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [settings?.reminders.enabled, settings?.reminders.supplementTime, settings?.reminders.logTime])
}
