import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { THEMES, currentThemeId } from '../theme'
import { useJournal } from '../hooks/useJournal'
import { exportBackup, importBackup, lastBackupAt, readBackup, type BackupFile } from '../db/backup'
import { IconBack, IconChevronRight, IconDownload, IconUpload } from '../components/Icons'
import { formatLong, toDateKey } from '../utils/date'
import { goBack } from '../utils/nav'
import { APP_VERSION } from '../version'

function daysAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  const date = formatLong(toDateKey(new Date(iso))).replace(/（.）/, '')
  return days <= 0 ? `${date}（今天）` : `${date}（${days} 天前）`
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const journal = useJournal()
  const fileRef = useRef<HTMLInputElement>(null)
  const [lastBackup, setLastBackup] = useState(lastBackupAt)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  const recordCount = journal?.records.length ?? 0
  const placeCount = journal?.byPlace.size ?? 0
  const first = journal?.records[journal.records.length - 1]?.visit.date

  async function onExport() {
    setMessage(null)
    try {
      const result = await exportBackup()
      if (result === 'cancelled') return
      setLastBackup(lastBackupAt())
      setMessage({ text: result === 'shared' ? '備份檔已產生' : '備份檔已下載' })
    } catch {
      setMessage({ text: '匯出失敗，請再試一次', error: true })
    }
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // 同一個檔案可以再選一次
    if (!file) return
    setMessage(null)
    try {
      setPending(await readBackup(file))
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : '無法讀取這個檔案', error: true })
    }
  }

  async function onImport(mode: 'merge' | 'replace') {
    if (!pending) return
    if (mode === 'replace' && !window.confirm('手機裡目前的所有紀錄都會被刪除，換成備份檔的內容。確定要取代嗎？')) return
    setBusy(true)
    try {
      await importBackup(pending, mode)
      setMessage({ text: `已匯入 ${pending.visits.length} 筆紀錄` })
      setPending(null)
    } catch {
      setMessage({ text: '匯入失敗，手機裡的資料沒有改變', error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="full-page settings-page">
      <header className="form-header">
        <button type="button" className="icon-btn" aria-label="返回" onClick={() => goBack(navigate, '/analysis')}>
          <IconBack />
        </button>
        <h1>設定</h1>
        <span className="form-header-spacer" />
      </header>

      <div className="page-scroll settings-body">
        <Section title="資料">
          <InfoRow label="紀錄" value={`${recordCount} 筆`} />
          <InfoRow label="店家" value={`${placeCount} 間`} />
          <InfoRow label="第一筆紀錄" value={first ? first.replaceAll('-', '/') : '—'} />
        </Section>

        <Section title="外觀">
          <ThemeRow />
        </Section>

        <Section title="備份" note="資料只存在這支手機裡。換手機或清除 Safari 資料前，記得先匯出備份。">
          <ActionRow icon={<IconUpload />} label="匯出備份" sub={lastBackup ? `上次備份：${daysAgo(lastBackup)}` : '還沒有備份過'} onClick={onExport} />
          <ActionRow icon={<IconDownload />} label="匯入備份" sub="從備份檔還原紀錄" onClick={() => fileRef.current?.click()} />
        </Section>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onPick} />
        {message && <p className={`settings-message${message.error ? ' error' : ''}`} role="status">{message.text}</p>}

        <Section title="關於">
          <InfoRow label="版本" value={APP_VERSION} />
        </Section>
      </div>

      {pending && (
        <div className="dialog-backdrop" role="presentation">
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="import-title">
            <h2 id="import-title">匯入備份</h2>
            <p className="muted">
              備份檔有 {pending.visits.length} 筆紀錄（{formatLong(toDateKey(new Date(pending.exported_at)))} 匯出）。要怎麼匯入？
            </p>
            <button type="button" className="dialog-option" disabled={busy} onClick={() => onImport('merge')}>
              <strong>合併</strong>
              <span>加進手機裡現有的紀錄，相同的紀錄不會重複</span>
            </button>
            <button type="button" className="dialog-option" disabled={busy} onClick={() => onImport('replace')}>
              <strong>取代</strong>
              <span>先刪除手機裡的所有紀錄，換成備份檔的內容</span>
            </button>
            <button type="button" className="text-btn dialog-cancel" disabled={busy} onClick={() => setPending(null)}>取消</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="settings-section">
      <h2 className="section-label">{title}</h2>
      {note && <p className="settings-note">{note}</p>}
      <div className="settings-card">{children}</div>
    </section>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="settings-row">
      <span>{label}</span>
      <span className="muted">{value}</span>
    </div>
  )
}

function ActionRow({ icon, label, sub, onClick }: { icon: ReactNode; label: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" className="settings-row action" onClick={onClick}>
      <span className="settings-icon">{icon}</span>
      <span className="list-row-main">
        <span className="settings-action-label">{label}</span>
        <span className="list-row-sub">{sub}</span>
      </span>
      <IconChevronRight />
    </button>
  )
}

function ThemeRow() {
  const theme = THEMES.find((t) => t.id === currentThemeId()) ?? THEMES[0]
  return (
    <Link to="/settings/theme" className="settings-row action theme-row">
      <span className="settings-action-label theme-row-label">主題色</span>
      <span className="muted">{theme.name}</span>
      <span className="theme-swatches mini" aria-hidden="true">
        {theme.shades.map((c) => <span key={c} style={{ background: c }} />)}
      </span>
      <IconChevronRight />
    </Link>
  )
}
