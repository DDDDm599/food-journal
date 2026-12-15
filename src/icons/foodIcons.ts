// 店名圖示：自動讀取 src/assets/food-icons/ 裡的圖檔
// 檔名格式「01-麵.png」或「01麵.png」：前面的數字決定順序，後面的文字就是分類名稱
const files = import.meta.glob('../assets/food-icons/*.{png,svg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

export interface FoodIcon {
  name: string
  url: string
  order: number
}

export const FOOD_ICONS: FoodIcon[] = Object.entries(files)
  .map(([path, url]) => {
    const file = decodeURIComponent(path.split('/').pop() ?? '').replace(/\.[^.]+$/, '')
    const m = file.match(/^(\d+)[\s._-]*(.+)$/)
    return { name: (m ? m[2] : file).trim(), url, order: m ? Number(m[1]) : 9999 }
  })
  .filter((i) => i.name)
  .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'zh-Hant'))

export const DEFAULT_ICON = '其他'
const byName = new Map(FOOD_ICONS.map((i) => [i.name, i]))

// 店家沒選過、或選的圖示檔案被刪掉時，改用「其他」
export function iconFor(name?: string): FoodIcon | undefined {
  return (name && byName.get(name)) || byName.get(DEFAULT_ICON) || FOOD_ICONS[FOOD_ICONS.length - 1]
}
