// 以手機的本地時間取得今天的 YYYY-MM-DD（不能用 toISOString，那是 UTC，早上 8 點前會變成前一天）
export function todayLocal(): string {
  return toDateKey(new Date())
}

export function toDateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number)
  return [y, m, d]
}

export function weekday(date: string): string {
  const [y, m, d] = parts(date)
  return WEEKDAYS[new Date(y, m - 1, d).getDay()]
}

// 12/12（六）
export function formatShort(date: string): string {
  const [, m, d] = parts(date)
  return `${m}/${String(d).padStart(2, '0')}（${weekday(date)}）`
}

// 2026/12/12（六）
export function formatLong(date: string): string {
  return `${date.replaceAll('-', '/')}（${weekday(date)}）`
}

// 12/12
export function formatMonthDay(date: string): string {
  const [, m, d] = parts(date)
  return `${m}/${String(d).padStart(2, '0')}`
}

// 2026-12 → 2026 年 12 月
export function monthKey(date: string): string {
  return date.slice(0, 7)
}
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return `${y} 年 ${m} 月`
}
export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return toDateKey(d).slice(0, 7)
}
