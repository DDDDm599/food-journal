// 以手機的本地時間取得今天的 YYYY-MM-DD（不能用 toISOString，那是 UTC，早上 8 點前會變成前一天）
export function todayLocal(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// 2026-12-09 → 2026/12/09
export function formatDate(date: string): string {
  return date.replaceAll('-', '/')
}
