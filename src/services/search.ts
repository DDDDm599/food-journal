import type { Category, PlaceInfo } from '../db/schema'
import { formatAddress, type NominatimAddress } from './geocode'
import { FOOD_TYPES } from './osmTags'
import { bboxAround, searchNearby, type BBox } from './overpass'
import { relevance } from '../utils/text'

export interface SearchResult {
  key: string // osm_type/osm_id
  osm_type: string // node / way / relation
  osm_id: number
  name: string
  category: Category
  address: string
  lat: number
  lng: number
  info?: PlaceInfo
}

type LatLng = { lat: number; lng: number }

// 兩點距離（公尺）
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`
}

// ---------- Nominatim（全台搜尋、找地名） ----------
// 規範：每秒最多 1 次、不得做即時自動完成，所以只在按下搜尋時呼叫

interface NominatimItem {
  osm_type: string
  osm_id: number | string
  lat: string
  lon: string
  category: string
  type: string
  name?: string
  address?: NominatimAddress
  boundingbox?: [string, string, string, string]
  display_name?: string
}

async function nominatim(params: Record<string, string>): Promise<NominatimItem[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    format: 'jsonv2',
    countrycodes: 'tw',
    'accept-language': 'zh-TW',
    ...params,
  }).toString()
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Nominatim ${res.status}`)
  return res.json()
}

// 全台搜尋：要打比較完整的店名
export async function searchNationwide(q: string, center: LatLng): Promise<SearchResult[]> {
  const d = 0.1
  const items = await nominatim({
    q,
    addressdetails: '1',
    limit: '20',
    viewbox: [center.lng - d, center.lat + d, center.lng + d, center.lat - d].join(','),
    bounded: '0',
  })
  const results: SearchResult[] = []
  for (const item of items) {
    const category = FOOD_TYPES[item.category]?.[item.type]
    if (!category || !item.name) continue
    results.push({
      key: `${item.osm_type}/${item.osm_id}`,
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

// 找地名（例如「高雄」「淡水」）的範圍
export async function findArea(name: string): Promise<{ name: string; bbox: BBox; center: LatLng } | null> {
  const items = await nominatim({ q: name, featureType: 'settlement', limit: '1' })
  const it = items[0]
  if (!it?.boundingbox) return null
  const [s, n, w, e] = it.boundingbox.map(Number)
  return { name: it.name ?? name, bbox: [s, w, n, e], center: { lat: Number(it.lat), lng: Number(it.lon) } }
}

// ---------- 整合的搜尋流程 ----------

export interface SearchOutcome {
  query: string
  nearby: SearchResult[] // 附近（或指定地區）部分字相符的店
  others: SearchResult[] // 其他地區（全台搜尋找到、但不在附近的店）
  areaName?: string // 搜尋字裡有地名時，實際搜尋的地區
  areaCenter?: LatLng
  nearbyFailed?: boolean // 附近搜尋的伺服器全部連不上（全台搜尋的結果還是會顯示）
}

const NEARBY_RADIUS = 5000 // 畫面內沒結果時，擴大到周圍 5 公里

export function rank(results: SearchResult[], q: string, center: LatLng): SearchResult[] {
  const seen = new Set<string>()
  return results
    .filter((r) => (seen.has(r.key) ? false : (seen.add(r.key), true)))
    .sort((a, b) => relevance(b.name, q) - relevance(a.name, q) || distanceMeters(center, a) - distanceMeters(center, b))
}

export async function runSearch(q: string, view: BBox, center: LatLng): Promise<SearchOutcome> {
  const query = q.trim()
  const words = query.split(/\s+/)

  // 「高雄 鴨肉珍」「鴨肉珍 高雄」：先找地名，再到那個地區做部分字搜尋
  if (words.length > 1) {
    for (const [areaWord, rest] of [
      [words[0], words.slice(1).join(' ')],
      [words[words.length - 1], words.slice(0, -1).join(' ')],
    ]) {
      const area = await findArea(areaWord).catch(() => null)
      if (area) {
        try {
          const found = await searchNearby(rest, area.bbox)
          return { query, nearby: rank(found, rest, area.center), others: [], areaName: area.name, areaCenter: area.center }
        } catch {
          return { query, nearby: [], others: [], areaName: area.name, areaCenter: area.center, nearbyFailed: true }
        }
      }
    }
  }

  // 附近搜尋與全台搜尋同時進行
  const nationwideP = searchNationwide(query, center).catch(() => [] as SearchResult[])
  let nearby: SearchResult[] = []
  let nearbyFailed = false
  try {
    // 搜尋範圍：目前畫面，但至少涵蓋周圍 2 公里，減少「畫面內沒有 → 再查一次」的等待
    nearby = await searchNearby(query, unionBBox(view, bboxAround(center, 2000)))
    if (nearby.length === 0) nearby = await searchNearby(query, bboxAround(center, NEARBY_RADIUS))
  } catch {
    nearbyFailed = true
  }
  nearby = rank(nearby, query, center)

  const nearbyKeys = new Set(nearby.map((r) => r.key))
  const others = (await nationwideP).filter(
    (r) => !nearbyKeys.has(r.key) && distanceMeters(center, r) > NEARBY_RADIUS,
  )
  return { query, nearby, others: rank(others, query, center), nearbyFailed }
}

function unionBBox(a: BBox, b: BBox): BBox {
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]
}
