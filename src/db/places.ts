import { db, type Place } from './schema'
import { normalize } from '../utils/text'

// 用店名找已記錄過的店（忽略大小寫、空白，「臺」「台」視為相同）
export async function findPlaceByName(name: string): Promise<Place | undefined> {
  const key = normalize(name)
  if (!key) return undefined
  const all = await db.places.toArray()
  return all.find((p) => normalize(p.name) === key)
}

export async function createPlace(name: string, icon?: string): Promise<string> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await db.places.add({
    id,
    name: name.trim(),
    category: 'restaurant',
    address: '',
    status: 'visited',
    icon,
    want_note: '',
    osm_upload: 'none',
    created_at: now,
    updated_at: now,
  })
  return id
}

export async function updatePlaceIcon(id: string, icon: string): Promise<void> {
  await db.places.update(id, { icon, updated_at: new Date().toISOString() })
}
