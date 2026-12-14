import { useState } from 'react'
import { saveSettings } from '../lib/db'
import { notificationSupport, showNotification } from '../lib/reminders'
import type { Settings } from '../lib/types'
import { btnGhost, Card, CheckRow, cx, inputCls } from '../components/ui'

export function RemindersCard({ settings }: { settings: Settings }) {
  const [, force] = useState(0)
  const support = notificationSupport()
  const r = settings.reminders

  const toggle = async (v: boolean) => {
    if (v && support.state === 'default') await Notification.requestPermission()
    await saveSettings({ reminders: { ...r, enabled: v } })
    force((n) => n + 1)
  }
  const test = async () => {
    if (support.state === 'default') await Notification.requestPermission()
    if ('Notification' in window && Notification.permission === 'granted') await showNotification('Test reminder', 'Notifications are working 🎉', 'test')
    force((n) => n + 1)
  }

  return (
    <Card title="Reminders">
      <CheckRow checked={r.enabled} onChange={toggle} label="Remind me to take supplements and log my day" />
      {r.enabled && (
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="text-sm text-slate-600 dark:text-slate-400">Supplements at
            <input type="time" className={cx(inputCls, 'mt-1')} value={r.supplementTime} onChange={(e) => e.target.value && saveSettings({ reminders: { ...r, supplementTime: e.target.value } })} /></label>
          <label className="text-sm text-slate-600 dark:text-slate-400">Log my day at
            <input type="time" className={cx(inputCls, 'mt-1')} value={r.logTime} onChange={(e) => e.target.value && saveSettings({ reminders: { ...r, logTime: e.target.value } })} /></label>
        </div>
      )}
      <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
        {support.state === 'ios-needs-install' && <p><b>iPhone/iPad:</b> notifications only work once the app is installed. Tap Share → “Add to Home Screen”, then open it from the home screen and turn this on.</p>}
        {support.state === 'unsupported' && <p>This browser doesn’t support notifications. You’ll still see an in-app reminder on the Today screen after the times above.</p>}
        {support.state === 'denied' && <p>Notifications are blocked for this app. Allow them in your browser/site settings to get alerts. Meanwhile you’ll see an in-app reminder on the Today screen.</p>}
        {support.state === 'granted' && <button className={btnGhost} onClick={test}>Send a test notification</button>}
        {support.state === 'default' && r.enabled && <button className={btnGhost} onClick={test}>Allow notifications</button>}
        <p className="text-xs">Heads-up: with no server, a web app can’t reliably wake itself while fully closed. Reminders fire while the app is open or running in the background (most reliable when installed), and an in-app reminder always appears on Today once the time has passed.</p>
      </div>
    </Card>
  )
}
