import { db, type Category, type PlaceStatus } from './schema'

export interface NewPlaceInput {
  name: string
  category: Category
  address: string
  lat: number
  lng: number
  status: PlaceStatus
  want_note: string
  osm_type?: string
  osm_id?: number
}

export async function addPlace(input: NewPlaceInput): Promise<string> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await db.places.add({
    ...input,
    id,
    osm_upload: 'none',
    created_at: now,
    updated_at: now,
  })
  return id
}

// 刪除店家時，連同它的造訪與菜色紀錄一起刪掉
export async function deletePlace(id: string): Promise<void> {
  await db.transaction('rw', [db.places, db.visits, db.dish_logs], async () => {
    await db.dish_logs.where('place_id').equals(id).delete()
    await db.visits.where('place_id').equals(id).delete()
    await db.places.delete(id)
  })
}
