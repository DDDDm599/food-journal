import { db, type DishLog, type Place, type Visit } from './schema'

const APP_ID = 'food-journal'
const FORMAT = 1
const LAST_BACKUP_KEY = 'last-backup-at'

export interface BackupFile {
  app: typeof APP_ID
  format: number
  exported_at: string
  places: Place[]
  visits: Visit[]
  dish_logs: DishLog[]
}

export function lastBackupAt(): string | null {
  return localStorage.getItem(LAST_BACKUP_KEY)
}

// 產生備份檔。iPhone 上用分享選單（可以「儲存到檔案」或傳給自己），其他裝置直接下載
export async function exportBackup(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const [places, visits, dish_logs] = await Promise.all([db.places.toArray(), db.visits.toArray(), db.dish_logs.toArray()])
  const now = new Date()
  const data: BackupFile = { app: APP_ID, format: FORMAT, exported_at: now.toISOString(), places, visits, dish_logs }
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const name = `美食記錄備份-${stamp}.json`
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      throw e
    }
    localStorage.setItem(LAST_BACKUP_KEY, now.toISOString())
    return 'shared'
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  localStorage.setItem(LAST_BACKUP_KEY, now.toISOString())
  return 'downloaded'
}

// 讀取並檢查備份檔；格式不對就丟出看得懂的錯誤
export async function readBackup(file: File): Promise<BackupFile> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('這不是備份檔（無法讀取內容）')
  }
  const d = data as Partial<BackupFile>
  if (d?.app !== APP_ID || !Array.isArray(d.places) || !Array.isArray(d.visits) || !Array.isArray(d.dish_logs)) {
    throw new Error('這不是美食記錄的備份檔')
  }
  if ((d.format ?? 0) > FORMAT) throw new Error('這個備份檔來自較新的版本，請先更新 App')
  return d as BackupFile
}

// merge：備份裡的資料加進來，同一筆（相同 id）以備份為準，不會重複
// replace：先清空手機裡的資料，再放入備份
export async function importBackup(data: BackupFile, mode: 'merge' | 'replace'): Promise<void> {
  await db.transaction('rw', [db.places, db.visits, db.dish_logs], async () => {
    if (mode === 'replace') {
      await Promise.all([db.places.clear(), db.visits.clear(), db.dish_logs.clear()])
    }
    await db.places.bulkPut(data.places)
    await db.visits.bulkPut(data.visits)
    await db.dish_logs.bulkPut(data.dish_logs)
  })
}
