import type { Map as MapLibreMap, GeoJSONSource, ExpressionSpecification } from 'maplibre-gl'
import type { Place } from '../db/schema'
import type { PlaceStats } from '../db/visits'
import { poiLayerIds } from './mapStyle'

// 「我的店家」用地圖圖層來畫（不是疊在上面的網頁元素），
// 好處是大小、字體跟底圖一致，而且擠的時候地圖會自動讓店名避開、不互相遮住
const SOURCE = 'my-places'
export const LAYER_WANT_ICON = 'my-want-icon' // 收藏：藍色書籤，永遠顯示
export const LAYER_RATED_ICON = 'my-rated-icon' // 評過分：分數圓圈
export const LAYER_NAMES = 'my-place-names' // 店名（收藏的是藍色）
export const MY_LAYERS = [LAYER_WANT_ICON, LAYER_RATED_ICON, LAYER_NAMES]

const WANT_BLUE = '#1d4ed8'
const NAME_COLOR = '#9a3412' // 和底圖餐飲店名同色（mapStyle.ts）

// 分數區間 → 圓圈顏色、分數文字顏色（顏色深淺也不同，色弱也分得出來）
const BANDS = {
  high: { fill: '#c2410c', text: '#ffffff' }, // 4 分以上
  mid: { fill: '#f59e0b', text: '#1c1b19' }, // 3～4 分
  low: { fill: '#6b7280', text: '#ffffff' }, // 3 分以下（踩雷）
  none: { fill: '#c2410c', text: '#ffffff' }, // 吃過但沒有評分紀錄
} as const
type Band = keyof typeof BANDS

function bandOf(score: number | undefined): Band {
  if (score === undefined) return 'none'
  if (score >= 4) return 'high'
  if (score >= 3) return 'mid'
  return 'low'
}

// 用 canvas 畫出圖示（2 倍解析度，手機上才清楚）
function makeImage(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  draw(ctx, size)
  return ctx.getImageData(0, 0, size, size)
}

function circleImage(fill: string): ImageData {
  return makeImage(52, (ctx, s) => {
    ctx.beginPath()
    ctx.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
  })
}

function bookmarkImage(): ImageData {
  return makeImage(52, (ctx, s) => {
    ctx.beginPath()
    ctx.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = WANT_BLUE
    ctx.stroke()
    // 書籤形狀
    ctx.beginPath()
    ctx.moveTo(18, 14)
    ctx.lineTo(34, 14)
    ctx.lineTo(34, 38)
    ctx.lineTo(26, 31)
    ctx.lineTo(18, 38)
    ctx.closePath()
    ctx.fillStyle = WANT_BLUE
    ctx.fill()
  })
}

// 底圖的餐廳從第幾級開始出現；我的店家再早一級
function earlyZoom(map: MapLibreMap): number {
  const zooms = poiLayerIds(map)
    .map((id) => map.getLayer(id)?.minzoom)
    .filter((z): z is number => typeof z === 'number' && z > 0)
  const base = zooms.length > 0 ? Math.min(...zooms) : 15
  return Math.max(base - 1, 0)
}

// 沿用底圖店名的字型與外框，看起來才一致
function basemapTextStyle(map: MapLibreMap) {
  const ref = poiLayerIds(map)[0]
  const font = (ref && map.getLayoutProperty(ref, 'text-font')) || ['Noto Sans Regular']
  const halo = (ref && map.getPaintProperty(ref, 'text-halo-color')) || '#ffffff'
  const haloWidth = (ref && map.getPaintProperty(ref, 'text-halo-width')) || 1
  return { font, halo, haloWidth }
}

export function addMyPlacesLayers(map: MapLibreMap): void {
  for (const [band, c] of Object.entries(BANDS)) {
    map.addImage(`my-circle-${band}`, circleImage(c.fill), { pixelRatio: 2 })
  }
  map.addImage('my-bookmark', bookmarkImage(), { pixelRatio: 2 })

  map.addSource(SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })

  const zoom = earlyZoom(map)
  const text = basemapTextStyle(map)
  const isWant: ExpressionSpecification = ['==', ['get', 'status'], 'want']

  // 店名放最下層，避讓時讓給圖示；和別的字或圖示重疊時就先隱藏
  map.addLayer({
    id: LAYER_NAMES,
    type: 'symbol',
    source: SOURCE,
    minzoom: zoom,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': text.font,
      'text-size': 13,
      'text-anchor': 'top',
      'text-offset': [0, 1.6], // 放在圖示下方，不和圖示重疊（重疊的話店名會被避讓掉）
      'text-max-width': 8,
    },
    paint: {
      'text-color': ['case', isWant, WANT_BLUE, NAME_COLOR],
      'text-halo-color': text.halo,
      'text-halo-width': text.haloWidth,
    },
  })

  // 評過分：圓圈 + 分數，比底圖餐廳早一級出現
  map.addLayer({
    id: LAYER_RATED_ICON,
    type: 'symbol',
    source: SOURCE,
    minzoom: zoom,
    filter: ['!', isWant],
    layout: {
      'icon-image': ['concat', 'my-circle-', ['get', 'band']],
      'icon-allow-overlap': true, // 圖示一律顯示
      'text-field': ['get', 'score'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 10,
      'text-allow-overlap': true,
    },
    paint: {
      'text-color': ['get', 'scoreColor'],
    },
  })

  // 收藏：藍色書籤，任何縮放等級都顯示
  map.addLayer({
    id: LAYER_WANT_ICON,
    type: 'symbol',
    source: SOURCE,
    filter: isWant,
    layout: {
      'icon-image': 'my-bookmark',
      'icon-allow-overlap': true,
    },
  })
}

export type FilterMode = 'all' | 'visited' | 'want'

const IS_WANT: ExpressionSpecification = ['==', ['get', 'status'], 'want']

// 地圖篩選：全部／已記錄／收藏
export function applyFilter(map: MapLibreMap, mode: FilterMode): void {
  if (!map.getLayer(LAYER_NAMES)) return
  map.setLayoutProperty(LAYER_WANT_ICON, 'visibility', mode === 'visited' ? 'none' : 'visible')
  map.setLayoutProperty(LAYER_RATED_ICON, 'visibility', mode === 'want' ? 'none' : 'visible')
  // 只看吃過時，評過分的店不受縮放限制，遠看也能看到全部
  map.setLayerZoomRange(LAYER_RATED_ICON, mode === 'visited' ? 0 : earlyZoom(map), 24)
  map.setFilter(LAYER_NAMES, mode === 'all' ? null : mode === 'want' ? IS_WANT : ['!', IS_WANT])
}

export function updateMyPlaces(map: MapLibreMap, places: Place[], stats: Map<string, PlaceStats>): void {
  const source = map.getSource<GeoJSONSource>(SOURCE)
  if (!source) return
  source.setData({
    type: 'FeatureCollection',
    features: places.map((p) => {
      const avg = stats.get(p.id)?.average
      const band = bandOf(p.status === 'visited' ? avg : undefined)
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: {
          id: p.id,
          name: p.name,
          status: p.status,
          band,
          score: avg !== undefined ? avg.toFixed(1) : '',
          scoreColor: BANDS[band].text,
        },
      }
    }),
  })
}
