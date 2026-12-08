import { db, type DishLog, type Visit } from './schema'

export interface DishInput {
  dish_name: string
  rating: number // 0 = 沒評分
  comment: string
}

export interface VisitInput {
  visitId?: string // 有值 = 編輯既有造訪
  placeId: string
  date: string
  overall_rating: number
  comment: string
  dishes: DishInput[]
}

export async function saveVisit(input: VisitInput): Promise<string> {
  const now = new Date().toISOString()
  const id = input.visitId ?? crypto.randomUUID()

  await db.transaction('rw', [db.places, db.visits, db.dish_logs], async () => {
    const existing = input.visitId ? await db.visits.get(input.visitId) : undefined
    const visit: Visit = {
      id,
      place_id: input.placeId,
      date: input.date,
      overall_rating: input.overall_rating,
      comment: input.comment,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    }
    await db.visits.put(visit)

    // 菜色：先刪掉這次造訪原本的，再整批寫入（編輯時最簡單、不會漏）
    await db.dish_logs.where('visit_id').equals(id).delete()
    const dishes: DishLog[] = input.dishes.map((d) => ({
      id: crypto.randomUUID(),
      visit_id: id,
      place_id: input.placeId,
      dish_name: d.dish_name,
      rating: d.rating,
      comment: d.comment,
      created_at: now,
      updated_at: now,
    }))
    await db.dish_logs.bulkAdd(dishes)

    // 想去的店吃過一次，就自動移到「吃過」
    await db.places.update(input.placeId, { status: 'visited', updated_at: now })
  })

  return id
}

export async function deleteVisit(id: string): Promise<void> {
  await db.transaction('rw', [db.visits, db.dish_logs], async () => {
    await db.dish_logs.where('visit_id').equals(id).delete()
    await db.visits.delete(id)
  })
}

// 每家店的平均分與造訪次數
export interface PlaceStats {
  average: number
  count: number
}

export function computeStats(visits: Visit[]): Map<string, PlaceStats> {
  const sums = new Map<string, { total: number; count: number }>()
  for (const v of visits) {
    const s = sums.get(v.place_id) ?? { total: 0, count: 0 }
    s.total += v.overall_rating
    s.count += 1
    sums.set(v.place_id, s)
  }
  const result = new Map<string, PlaceStats>()
  for (const [placeId, s] of sums) {
    result.set(placeId, { average: s.total / s.count, count: s.count })
  }
  return result
}
