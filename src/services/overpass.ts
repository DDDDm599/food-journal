import type { Place, PlaceInfo } from '../db/schema'
import { escapeRegex } from '../utils/text'
import { addressFromTags, categoryFromTags, infoFromTags } from './osmTags'
import type { SearchResult } from './search'

// Overpass 公用伺服器常常很忙：一台失敗就換下一台，並記住上次成功的那台
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]
let preferred = 0

// [南, 西, 北, 東]
export type BBox = [number, number, number, number]

interface OverpassElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

async function queryOne(endpoint: string, ql: string, timeoutMs: number): Promise<OverpassElement[]> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      body: new URLSearchParams({ data: ql }),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`Overpass ${res.status}`) // 429 太多請求、504 忙碌…
    const data = await res.json()
    return data.elements ?? []
  } finally {
    window.clearTimeout(timer)
  }
}

async function query(ql: string, timeoutMs = 8000): Promise<OverpassElement[]> {
  let lastError: unknown
  for (let i = 0; i < ENDPOINTS.length; i++) {
    const idx = (preferred + i) % ENDPOINTS.length
    try {
      const els = await queryOne(ENDPOINTS[idx], ql, timeoutMs)
      preferred = idx
      return els
    } catch (err) {
      lastError = err // 換下一台
    }
  }
  throw lastError
}

function toResult(el: OverpassElement): SearchResult | null {
  const tags = el.tags ?? {}
  const category = categoryFromTags(tags)
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  if (!category || !tags.name || lat === undefined || lng === undefined) return null
  return {
    key: `${el.type}/${el.id}`,
    osm_type: el.type,
    osm_id: el.id,
    name: tags.name,
    category,
    address: addressFromTags(tags),
    lat,
    lng,
    info: infoFromTags(tags),
  }
}

// 店名「含有」每個關鍵字（部分相符即可；台／臺視為相同）
function nameFilters(q: string): string {
  return q
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `["name"~"${escapeRegex(w).replace(/[台臺]/g, '[台臺]')}",i]`)
    .join('')
}

// 在指定範圍內，找店名含有關鍵字的餐飲店
export async function searchNearby(q: string, bbox: BBox): Promise<SearchResult[]> {
  const f = nameFilters(q)
  if (!f) return []
  const b = bbox.map((x) => x.toFixed(5)).join(',')
  const ql = `[out:json][timeout:15];
(
  nwr["amenity"~"^(restaurant|fast_food|food_court|cafe|ice_cream|bar|pub)$"]${f}(${b});
  nwr["shop"~"^(beverages|tea|coffee|bakery|pastry|confectionery|deli)$"]${f}(${b});
);
out center tags 60;`
  const els = await query(ql)
  return els.map(toResult).filter((r): r is SearchResult => r !== null)
}

// 抓一家店的詳細資料（營業時間、電話…）：有 OSM 編號就用編號，沒有就找附近 50 公尺內同名的店
export async function fetchPlaceInfo(
  place: Pick<Place, 'name' | 'lat' | 'lng' | 'osm_type' | 'osm_id'>,
): Promise<PlaceInfo | null> {
  let ql: string
  if (place.osm_type && place.osm_id) {
    ql = `[out:json][timeout:10];${place.osm_type}(${place.osm_id});out tags center;`
  } else {
    ql = `[out:json][timeout:10];nwr(around:50,${place.lat},${place.lng})["name"="${escapeRegex(place.name)}"];out tags center 1;`
  }
  const els = await query(ql, 12000)
  const tags = els[0]?.tags
  return tags ? infoFromTags(tags) : null
}

// 以某點為中心、半徑 r 公尺的範圍
export function bboxAround(center: { lat: number; lng: number }, meters: number): BBox {
  const dLat = meters / 111320
  const dLng = meters / (111320 * Math.cos((center.lat * Math.PI) / 180))
  return [center.lat - dLat, center.lng - dLng, center.lat + dLat, center.lng + dLng]
}
