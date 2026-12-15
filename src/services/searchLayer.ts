import type { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl'

// 搜尋結果用紅色編號大頭針；選到的那一家用大的大頭針
const SRC_RESULTS = 'search-results'
const SRC_SELECTED = 'search-selected'
export const LAYER_SEARCH_PINS = 'search-pins'
const LAYER_SELECTED = 'search-selected-pin'
const RED = '#dc2626'

function pinImage(size: number): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = Math.round(size * 1.3)
  const ctx = canvas.getContext('2d')!
  const r = size / 2 - 3
  const cx = size / 2
  const cy = size / 2
  // 水滴形：上面是圓，下面收成尖端
  ctx.beginPath()
  ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 0.2)
  ctx.lineTo(cx, canvas.height - 2)
  ctx.closePath()
  ctx.fillStyle = RED
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = '#ffffff'
  ctx.stroke()
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

export function addSearchLayers(map: MapLibreMap): void {
  map.addImage('search-pin', pinImage(56), { pixelRatio: 2 })
  map.addImage('search-pin-big', pinImage(84), { pixelRatio: 2 })
  const empty = { type: 'FeatureCollection' as const, features: [] }
  map.addSource(SRC_RESULTS, { type: 'geojson', data: empty })
  map.addSource(SRC_SELECTED, { type: 'geojson', data: empty })

  map.addLayer({
    id: LAYER_SEARCH_PINS,
    type: 'symbol',
    source: SRC_RESULTS,
    layout: {
      'icon-image': 'search-pin',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'text-field': ['get', 'label'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 11,
      'text-anchor': 'center',
      'text-offset': [0, -1.75], // 數字放在水滴的圓圈裡
      'text-allow-overlap': true,
      'symbol-sort-key': ['get', 'index'],
    },
    paint: { 'text-color': '#ffffff' },
  })
  map.addLayer({
    id: LAYER_SELECTED,
    type: 'symbol',
    source: SRC_SELECTED,
    layout: {
      'icon-image': 'search-pin-big',
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 13,
      'text-anchor': 'top',
      'text-offset': [0, 0.4],
      'text-allow-overlap': true,
    },
    paint: { 'text-color': '#b91c1c', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
  })
}

// index = 在結果清單裡的順序（大頭針上的數字和清單一致）
export function setSearchResults(
  map: MapLibreMap,
  results: { key: string; lat: number; lng: number; index: number }[],
): void {
  map.getSource<GeoJSONSource>(SRC_RESULTS)?.setData({
    type: 'FeatureCollection',
    features: results.map((r) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
      properties: { key: r.key, index: r.index, label: String(r.index + 1) },
    })),
  })
}

export function setSelectedPin(map: MapLibreMap, pin: { name: string; lat: number; lng: number } | null): void {
  map.getSource<GeoJSONSource>(SRC_SELECTED)?.setData({
    type: 'FeatureCollection',
    features: pin
      ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pin.lng, pin.lat] }, properties: { name: pin.name } }]
      : [],
  })
}
