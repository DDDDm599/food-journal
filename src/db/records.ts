import { db, type DishLog, type Visit } from './schema'
import { createPlace, findPlaceByName } from './places'

export interface DishInput {
  dish_name: string
  price?: number
  rating: number // 0 = 沒評分
  comment: string
}

export interface RecordInput {
  visitId?: string // 有值 = 編輯既有紀錄
  placeName: string
  date: string
  overall_rating: number
  dishes: DishInput[]
  icon?: string // 有值就更新這家店的圖示
}

// 存一筆用餐紀錄。店名和記錄過的店相同時歸到同一家店，否則新增一家
export async function saveRecord(input: RecordInput): Promise<{ visitId: string; placeId: string }> {
  const now = new Date().toISOString()
  const id = input.visitId ?? crypto.randomUUID()
  let placeId = ''

  await db.transaction('rw', [db.places, db.visits, db.dish_logs], async () => {
    const found = await findPlaceByName(input.placeName)
    placeId = found?.id ?? (await createPlace(input.placeName, input.icon))

    const existing = input.visitId ? await db.visits.get(input.visitId) : undefined
    const visit: Visit = {
      id,
      place_id: placeId,
      date: input.date,
      overall_rating: input.overall_rating,
      comment: existing?.comment ?? '', // 舊版的整體評論：編輯時保留
      created_at: existing?.created_at ?? now,
      updated_at: now,
    }
    await db.visits.put(visit)

    // 菜色：先刪掉這筆紀錄原本的，再整批寫入
    await db.dish_logs.where('visit_id').equals(id).delete()
    const dishes: DishLog[] = input.dishes.map((d, i) => ({
      id: crypto.randomUUID(),
      visit_id: id,
      place_id: placeId,
      dish_name: d.dish_name.trim(),
      price: d.price,
      position: i,
      rating: d.rating,
      comment: d.comment.trim(),
      created_at: now,
      updated_at: now,
    }))
    await db.dish_logs.bulkAdd(dishes)
    await db.places.update(placeId, { status: 'visited', updated_at: now, ...(input.icon ? { icon: input.icon } : {}) })
  })

  return { visitId: id, placeId }
}

export async function deleteRecord(id: string): Promise<void> {
  await db.transaction('rw', [db.visits, db.dish_logs], async () => {
    await db.dish_logs.where('visit_id').equals(id).delete()
    await db.visits.delete(id)
  })
}
