const VIEW_KEY = 'map-view'

export interface MapView {
  center: [number, number] // [lng, lat]
  zoom: number
}

// 讀出上次地圖停留的位置（搜尋時也拿來當「附近」的依據）
export function loadView(): MapView | null {
  try {
    const raw = localStorage.getItem(VIEW_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveView(view: MapView): void {
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify(view))
  } catch {
    // 無痕模式等情況存不進去，忽略即可
  }
}
