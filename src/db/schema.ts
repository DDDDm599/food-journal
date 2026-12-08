import Dexie, { type EntityTable } from 'dexie'

export type Category = 'restaurant' | 'fast_food' | 'cafe' | 'drinks'
export type PlaceStatus = 'visited' | 'want'
export type OsmUpload = 'none' | 'pending' | 'done'

export interface Place {
  id: string
  name: string
  category: Category
  address: string
  lat: number
  lng: number
  osm_type?: string
  osm_id?: number
  status: PlaceStatus // visited = 吃過, want = 想去
  want_note: string
  osm_upload: OsmUpload
  created_at: string
  updated_at: string
}

export interface Visit {
  id: string
  place_id: string
  date: string // YYYY-MM-DD
  overall_rating: number // 1–5
  comment: string
  created_at: string
  updated_at: string
}

export interface DishLog {
  id: string
  visit_id: string
  place_id: string
  dish_name: string
  rating: number // 1–5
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

export const CATEGORY_LABEL: Record<Category, string> = {
  restaurant: '餐廳',
  fast_food: '小吃',
  cafe: '咖啡廳',
  drinks: '飲料店',
}
