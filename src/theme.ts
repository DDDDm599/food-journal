// 主題色：每個色系 5 個深淺（深 → 淺），[1] 是主色
export interface Theme {
  id: string
  name: string
  shades: [string, string, string, string, string]
}

export const THEMES: Theme[] = [
  { id: 'orange', name: '橘', shades: ['#7C2D12', '#C2410C', '#EA580C', '#FDBA74', '#FFEDD5'] },
  { id: 'red', name: '紅', shades: ['#7F1D1D', '#B91C1C', '#EF4444', '#FCA5A5', '#FEE2E2'] },
  { id: 'green', name: '綠', shades: ['#14532D', '#15803D', '#22C55E', '#86EFAC', '#DCFCE7'] },
  { id: 'blue', name: '藍', shades: ['#1E3A8A', '#1D4ED8', '#3B82F6', '#93C5FD', '#DBEAFE'] },
  { id: 'purple', name: '紫', shades: ['#581C87', '#7E22CE', '#A855F7', '#D8B4FE', '#F3E8FF'] },
  { id: 'brown', name: '棕', shades: ['#4A2C17', '#8B5E34', '#B07A4A', '#DDBB97', '#F5EBDD'] },
]

const KEY = 'theme'

export function currentThemeId(): string {
  try {
    const id = localStorage.getItem(KEY)
    if (id && THEMES.some((t) => t.id === id)) return id
  } catch {
    // 讀不到就用預設
  }
  return THEMES[0].id
}

export function applyTheme(id: string): void {
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0]
  const root = document.documentElement.style
  root.setProperty('--accent', t.shades[1])
  root.setProperty('--accent-dark', t.shades[0])
  root.setProperty('--accent-light', t.shades[3])
  root.setProperty('--accent-soft', t.shades[4])
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.shades[1])
}

export function setTheme(id: string): void {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // 存不了也照樣套用這一次
  }
  applyTheme(id)
}
