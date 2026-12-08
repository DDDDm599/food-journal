import type { Map as MapLibreMap, MapGeoJSONFeature, ExpressionSpecification } from 'maplibre-gl'
import type { Category } from '../db/schema'

// OpenMapTiles 底圖裡，餐飲類 POI 的 class
export const FOOD_CLASSES = ['restaurant', 'fast_food', 'food_court', 'cafe', 'bakery', 'ice_cream', 'bar', 'beer']

const CLASS_TO_CATEGORY: Record<string, Category> = {
  restaurant: 'restaurant',
  bar: 'restaurant',
  beer: 'restaurant',
  fast_food: 'fast_food',
  food_court: 'fast_food',
  cafe: 'cafe',
  bakery: 'cafe',
  ice_cream: 'drinks',
}

export function categoryFromClass(cls: string): Category {
  return CLASS_TO_CATEGORY[cls] ?? 'fast_food'
}

// 底圖中所有畫 POI（店家、公車站…）的圖層
export function poiLayerIds(map: MapLibreMap): string[] {
  return (map.getStyle().layers ?? [])
    .filter((l) => l.type === 'symbol' && 'source-layer' in l && l['source-layer'] === 'poi')
    .map((l) => l.id)
}

// 依 class 是不是餐飲，給不同的值
const byFood = (food: number | string, other: number | string): ExpressionSpecification =>
  ['match', ['get', 'class'], FOOD_CLASSES, food, other]

// 餐飲 POI 放大、店名改橘色、優先顯示；其他 POI（公車站等）縮小、變淡
export function emphasizeFoodPois(map: MapLibreMap): void {
  for (const id of poiLayerIds(map)) {
    try {
      map.setLayoutProperty(id, 'icon-size', byFood(1.3, 0.7))
      map.setLayoutProperty(id, 'text-size', byFood(13, 10))
      map.setLayoutProperty(id, 'symbol-sort-key', byFood(0, 1)) // 數字小的先畫、重疊時優先保留
      map.setPaintProperty(id, 'icon-opacity', byFood(1, 0.5))
      map.setPaintProperty(id, 'text-opacity', byFood(1, 0.6))
      map.setPaintProperty(id, 'text-color', byFood('#9a3412', '#6b675f'))
    } catch (err) {
      console.warn('調整底圖圖層失敗', id, err) // 單一圖層失敗不影響其他圖層與地圖顯示
    }
  }
}

export interface FoodPoi {
  name: string
  cls: string
  lat: number
  lng: number
}

// 找出點擊位置上的餐飲 POI
export function foodPoiAt(map: MapLibreMap, point: { x: number; y: number }, layerIds: string[]): FoodPoi | null {
  if (layerIds.length === 0) return null
  const features: MapGeoJSONFeature[] = map.queryRenderedFeatures([point.x, point.y], { layers: layerIds })
  const f = features.find((x) => FOOD_CLASSES.includes(String(x.properties?.class)) && x.properties?.name)
  if (!f || f.geometry.type !== 'Point') return null
  const [lng, lat] = f.geometry.coordinates
  return { name: String(f.properties.name), cls: String(f.properties.class), lat, lng }
}
