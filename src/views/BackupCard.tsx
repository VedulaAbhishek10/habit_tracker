import { useEffect, useRef, useState } from 'react'
import { saveSettings } from '../lib/db'
import { collectBackup, downloadFile, parseBackup, restoreBackup, shareFile, stamp, toCsv } from '../lib/backup'
import type { Settings } from '../lib/types'
import { btnGhost, btnPrimary, Card } from '../components/ui'

export async function exportJson(share = false): Promise<boolean> {
  const data = await collectBackup()
  const name = `health-tracker-backup-${stamp()}.json`
  const text = JSON.stringify(data, null, 2)
  const shared = share && (await shareFile(name, text, 'application/json'))
  if (!shared) downloadFile(name, text, 'application/json')
  await saveSettings({ lastBackupAt: Date.now() })
  return true
}

export function lastBackupText(ts?: number): string {
  if (!ts) return 'Never backed up'
  const days = Math.floor((Date.now() - ts) / 86400000)
  return days <= 0 ? 'Last backup: today' : `Last backup: ${days} day${days === 1 ? '' : 's'} ago`
}

export function BackupCard({ settings }: { settings: Settings }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => {}) }, [])

  const exportCsv = async () => {
    const data = await collectBackup()
    downloadFile(`health-tracker-${stamp()}.csv`, toCsv(data), 'text/csv;charset=utf-8')
    setMsg({ ok: true, text: 'CSV downloaded.' })
  }

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      const data = parseBackup(await file.text())
      if (!confirm(`Restore ${data.days.length} days from this backup?\n\nThis REPLACES all data currently on this device.`)) return
      await restoreBackup(data)
      setMsg({ ok: true, text: `Restored ${data.days.length} days.` })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not read that file.' })
    } finally { if (fileRef.current) fileRef.current.value = '' }
  }

  return (
    <Card title="Your data & backup">
      <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        🔒 Everything is stored <b>only on this device</b>, in this browser. There is no account and no server. Clearing
        browser data or uninstalling the app deletes it, so back up regularly.
      </div>
      <p className="mt-3 text-sm font-medium">{lastBackupText(settings.lastBackupAt)}</p>
      <div className="mt-2 grid gap-2">
        <button className={btnPrimary} onClick={async () => { await exportJson(true); setMsg({ ok: true, text: 'Backup saved.' }) }}>Back up now (JSON)</button>
        <div className="grid grid-cols-2 gap-2">
          <button className={btnGhost} onClick={exportCsv}>Export CSV</button>
          <button className={btnGhost} onClick={() => fileRef.current?.click()}>Restore JSON…</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      {msg && <p role="status" className={`mt-2 text-sm ${msg.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600'}`}>{msg.text}</p>}
      {persisted === false && (
        <button className="mt-3 text-sm underline text-slate-500" onClick={async () => setPersisted(await navigator.storage.persist())}>
          Ask the browser to protect this data from automatic cleanup
        </button>
      )}
      {persisted === true && <p className="mt-3 text-xs text-slate-500">Storage is protected from automatic cleanup.</p>}
    </Card>
  )
}
