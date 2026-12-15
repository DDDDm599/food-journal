import Dexie, { type EntityTable } from 'dexie'

export type Category = 'restaurant' | 'fast_food' | 'cafe' | 'drinks'
export type PlaceStatus = 'visited' | 'want'
export type OsmUpload = 'none' | 'pending' | 'done'

// 一天的營業時段，例如 [{ open: '11:00', close: '14:00' }, { open: '17:00', close: '21:00' }]
export interface TimeRange {
  open: string // HH:MM
  close: string // HH:MM（比 open 早代表營業到隔天，例如 18:00–02:00）
}
export interface DayHours {
  closed: boolean
  ranges: TimeRange[]
}
// 週一到週日（索引 0 = 週一）；null = 不知道那天的時間
export type WeekHours = (DayHours | null)[]

// 店家資訊：從 OSM 帶入，之後可以自己修改
export interface PlaceInfo {
  hours?: WeekHours
  hours_raw?: string // OSM 原始的 opening_hours（看不懂的格式就直接顯示這個）
  phone?: string
  website?: string
  cuisine?: string
  source: 'osm' | 'user'
  fetched_at?: string // 上次向 OSM 查詢的時間（查不到也會記，避免一直重查）
}

export interface Place {
  id: string
  name: string
  category: Category
  address: string
  // 舊版地圖時代存的位置，現在不顯示，但保留著
  lat?: number
  lng?: number
  osm_type?: string
  osm_id?: number
  status: PlaceStatus // visited = 已記錄, want = 收藏
  want_note: string
  osm_upload: OsmUpload
  info?: PlaceInfo
  icon?: string // 店名前的圖示：food-icons 資料夾裡的分類名稱（例如「麵」）
  created_at: string
  updated_at: string
}

export interface Visit {
  id: string
  place_id: string
  date: string // YYYY-MM-DD
  overall_rating: number // 0.5–5（可以給半顆星）
  comment: string
  created_at: string
  updated_at: string
}

export interface DishLog {
  id: string
  visit_id: string
  place_id: string
  dish_name: string
  price?: number // 這道菜的價格（新台幣）；舊資料沒有
  position?: number // 在這筆紀錄裡的順序（0 開始）
  rating: number // 0.5–5，0 = 沒評分
  comment: string
  created_at: string
  updated_at: string
}

export const db = new Dexie('food-journal') as Dexie & {
  places: EntityTable<Place, 'id'>
  visits: EntityTable<Visit, 'id'>
  dish_logs: EntityTable<DishLog, 'id'>
}

// 只列出需要查詢或排序的欄位；其他欄位照樣會存
db.version(1).stores({
  places: 'id, name, status, updated_at',
  visits: 'id, place_id, date, updated_at',
  dish_logs: 'id, visit_id, place_id, dish_name, updated_at',
})

export const STATUS_LABEL: Record<PlaceStatus, string> = {
  visited: '已記錄',
  want: '收藏',
}

export const CATEGORY_LABEL: Record<Category, string> = {
  restaurant: '餐廳',
  fast_food: '小吃',
  cafe: '咖啡廳',
  drinks: '飲料店',
}
