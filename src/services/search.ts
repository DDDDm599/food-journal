import type { Category } from '../db/schema'
import { formatAddress } from './geocode'

export interface OsmResult {
  osm_type: string // node / way / relation
  osm_id: number
  name: string
  category: Category
  address: string
  lat: number
  lng: number
}

// OSM 標籤 → App 的店家類型；不在清單裡的（道路、學校…）不算餐飲，不顯示
const FOOD_TYPES: Record<string, Record<string, Category>> = {
  amenity: {
    restaurant: 'restaurant',
    fast_food: 'fast_food',
    food_court: 'fast_food',
    cafe: 'cafe',
    ice_cream: 'drinks',
    bar: 'restaurant',
    pub: 'restaurant',
  },
  shop: {
    beverages: 'drinks',
    tea: 'drinks',
    coffee: 'cafe',
    bakery: 'cafe',
    pastry: 'cafe',
    confectionery: 'cafe',
    deli: 'fast_food',
  },
}

// 在 OSM 搜尋餐飲店家。按下搜尋才呼叫，符合 Nominatim 不得做即時自動完成的規範
export async function searchOsm(query: string, center: { lat: number; lng: number }): Promise<OsmResult[]> {
  const d = 0.1 // 以目前地圖中心 ±0.1 度（約 10 公里）為優先範圍
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('q', query)
  url.searchParams.set('countrycodes', 'tw')
  url.searchParams.set('accept-language', 'zh-TW')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('limit', '20')
  url.searchParams.set('viewbox', [center.lng - d, center.lat + d, center.lng + d, center.lat - d].join(','))
  url.searchParams.set('bounded', '0') // 範圍外的結果也可以出現，只是排後面

  const res = await fetch(url)
  if (!res.ok) throw new Error(`搜尋失敗（${res.status}）`)
  const data = await res.json()

  const results: OsmResult[] = []
  for (const item of data) {
    const category = FOOD_TYPES[item.category]?.[item.type]
    if (!category || !item.name) continue
    results.push({
      osm_type: item.osm_type,
      osm_id: Number(item.osm_id),
      name: item.name,
      category,
      address: formatAddress(item.address),
      lat: Number(item.lat),
      lng: Number(item.lon),
    })
  }
  return results
}

// 兩點距離（公尺）
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`
}
