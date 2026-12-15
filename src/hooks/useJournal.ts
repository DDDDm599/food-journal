import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type DishLog, type Place, type Visit } from '../db/schema'

// 一筆用餐紀錄＝一次造訪＋店家＋點的菜
export interface JournalRecord {
  visit: Visit
  place: Place
  dishes: DishLog[]
  total: number | null // 各道菜價格加總；一道都沒填價格時是 null
}

export interface PlaceSummary {
  place: Place
  records: JournalRecord[] // 新 → 舊
  average: number
  spent: number
  pricedCount: number // 有價格的紀錄筆數（算平均花費用）
}

export interface Journal {
  records: JournalRecord[] // 新 → 舊
  byPlace: Map<string, PlaceSummary>
  places: Place[]
}

export function newestFirst(a: JournalRecord, b: JournalRecord): number {
  if (a.visit.date !== b.visit.date) return a.visit.date < b.visit.date ? 1 : -1
  return a.visit.created_at < b.visit.created_at ? 1 : -1
}

// 資料都在手機裡、量也不大，整包讀進記憶體，搜尋和統計都直接算
export function useJournal(): Journal | undefined {
  const raw = useLiveQuery(async () => {
    const [places, visits, dishes] = await Promise.all([
      db.places.toArray(),
      db.visits.toArray(),
      db.dish_logs.toArray(),
    ])
    return { places, visits, dishes }
  })

  return useMemo(() => {
    if (!raw) return undefined
    const placeMap = new Map(raw.places.map((p) => [p.id, p]))
    const dishMap = new Map<string, DishLog[]>()
    for (const d of raw.dishes) {
      const list = dishMap.get(d.visit_id)
      if (list) list.push(d)
      else dishMap.set(d.visit_id, [d])
    }
    const records: JournalRecord[] = []
    for (const visit of raw.visits) {
      const place = placeMap.get(visit.place_id)
      if (!place) continue
      const dishes = (dishMap.get(visit.id) ?? []).sort(
        (a, b) => (a.position ?? 0) - (b.position ?? 0) || (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0),
      )
      const priced = dishes.filter((d) => typeof d.price === 'number')
      const total = priced.length ? priced.reduce((s, d) => s + (d.price ?? 0), 0) : null
      records.push({ visit, place, dishes, total })
    }
    records.sort(newestFirst)

    const byPlace = new Map<string, PlaceSummary>()
    for (const r of records) {
      let s = byPlace.get(r.place.id)
      if (!s) {
        s = { place: r.place, records: [], average: 0, spent: 0, pricedCount: 0 }
        byPlace.set(r.place.id, s)
      }
      s.records.push(r)
      if (r.total !== null) {
        s.spent += r.total
        s.pricedCount += 1
      }
    }
    for (const s of byPlace.values()) {
      s.average = s.records.reduce((sum, r) => sum + r.visit.overall_rating, 0) / s.records.length
    }
    return { records, byPlace, places: raw.places }
  }, [raw])
}
