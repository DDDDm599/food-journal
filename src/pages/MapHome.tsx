import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Map as MapLibreMap,
  GeolocateControl,
  setWorkerUrl,
  type LngLat,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { db, CATEGORY_LABEL } from '../db/schema'
import { addPlace } from '../db/places'
import { computeStats } from '../db/visits'
import { loadView, saveView } from '../utils/mapView'
import { distanceMeters } from '../services/search'
import { emphasizeFoodPois, poiLayerIds, foodPoiAt, categoryFromClass, type FoodPoi } from '../services/mapStyle'
import { addMyPlacesLayers, updateMyPlaces, MY_LAYERS } from '../services/myPlacesLayer'

setWorkerUrl(workerUrl)

const LONG_PRESS_MS = 500
const MOVE_TOLERANCE_PX = 10
const SAME_PLACE_METERS = 50 // 底圖店家和我的紀錄同名、距離在 50 公尺內，就當成同一家

export default function MapHome({ active }: { active: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const navigate = useNavigate()
  const navigateRef = useRef(navigate)
  useEffect(() => {
    navigateRef.current = navigate
  }, [navigate])

  const places = useLiveQuery(() => db.places.toArray(), [])
  const stats = useLiveQuery(async () => computeStats(await db.visits.toArray()), [])
  const placesRef = useRef(places)
  useEffect(() => {
    placesRef.current = places
  }, [places])

  // 點了底圖上、還沒有紀錄的餐廳時，下方顯示的小卡
  const [selectedPoi, setSelectedPoi] = useState<FoodPoi | null>(null)

  // 建立地圖（只做一次）
  useEffect(() => {
    if (!containerRef.current) return

    const saved = loadView()
    const map = new MapLibreMap({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: saved?.center ?? [121.5654, 25.033], // 第一次使用時先顯示台北
      zoom: saved?.zoom ?? 15,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.on('moveend', () => {
      const c = map.getCenter()
      saveView({ center: [c.lng, c.lat], zoom: map.getZoom() }) // 記住位置，下次打開從這裡開始
    })

    const geolocate = new GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
      fitBoundsOptions: { maxZoom: 16, duration: 600 }, // 定位時鏡頭移動得短一點、柔一點
    })
    map.addControl(geolocate, 'bottom-right')
    geolocate.on('error', (e) => console.warn('定位失敗', e.code, e.message))
    let poiLayers: string[] = []
    map.on('load', () => {
      emphasizeFoodPois(map) // 餐廳放大、公車站等縮小
      poiLayers = poiLayerIds(map)
      addMyPlacesLayers(map) // 我的店家（評分圓圈、想去書籤、店名）
      setMapReady(true)
      geolocate.trigger()
    })

    // 點擊位置上是不是我的店家
    const myPlaceIdAt = (point: { x: number; y: number }): string | null => {
      const hit = map.queryRenderedFeatures([point.x, point.y], { layers: MY_LAYERS })[0]
      return hit ? String(hit.properties.id) : null
    }

    // 點我的店家 → 店家頁；點底圖上的餐廳：有紀錄 → 店家頁；沒紀錄 → 顯示小卡
    map.on('click', (e) => {
      const myId = myPlaceIdAt(e.point)
      if (myId) {
        setSelectedPoi(null)
        navigateRef.current(`/place/${myId}`)
        return
      }
      const poi = foodPoiAt(map, e.point, poiLayers)
      if (!poi) {
        setSelectedPoi(null)
        return
      }
      const known = placesRef.current?.find(
        (p) => p.name === poi.name && distanceMeters(p, poi) < SAME_PLACE_METERS,
      )
      if (known) {
        setSelectedPoi(null)
        navigateRef.current(`/place/${known.id}`)
      } else {
        setSelectedPoi(poi)
      }
    })
    // 電腦上滑到餐廳圖示時，游標變成手指，提示可以點
    map.on('mousemove', (e) => {
      const clickable = myPlaceIdAt(e.point) || foodPoiAt(map, e.point, poiLayers)
      map.getCanvas().style.cursor = clickable ? 'pointer' : ''
    })

    // 長按（手機）或按右鍵（電腦）→ 在那個位置新增店家
    let lastFired = 0
    const openNewPlace = (lngLat: LngLat) => {
      const now = Date.now()
      if (now - lastFired < 1000) return // 避免長按與右鍵同時觸發兩次
      lastFired = now
      const lat = lngLat.lat.toFixed(6)
      const lng = lngLat.lng.toFixed(6)
      navigateRef.current(`/place/new?lat=${lat}&lng=${lng}`)
    }

    let timer: number | undefined
    let startPoint: { x: number; y: number } | null = null
    const cancel = () => {
      window.clearTimeout(timer)
      timer = undefined
      startPoint = null
    }

    map.on('touchstart', (e) => {
      cancel()
      if (e.originalEvent.touches.length !== 1) return // 兩指縮放不算
      startPoint = e.point
      const lngLat = e.lngLat
      timer = window.setTimeout(() => {
        cancel()
        openNewPlace(lngLat)
      }, LONG_PRESS_MS)
    })
    map.on('touchmove', (e) => {
      if (!startPoint) return
      const dx = e.point.x - startPoint.x
      const dy = e.point.y - startPoint.y
      if (Math.hypot(dx, dy) > MOVE_TOLERANCE_PX) cancel() // 手指移動了就是拖曳地圖
    })
    map.on('touchend', cancel)
    map.on('touchcancel', cancel)
    map.on('dragstart', cancel)
    map.on('contextmenu', (e) => openNewPlace(e.lngLat))

    return () => {
      cancel()
      map.remove()
      mapRef.current = null
      setMapReady(false)
    }
  }, [])

  // 店家資料變動時，更新地圖上的我的店家
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !places || !stats) return
    updateMyPlaces(map, places, stats)
  }, [places, stats, mapReady])

  async function addPoiAsWant(poi: FoodPoi) {
    const id = await addPlace({
      name: poi.name,
      category: categoryFromClass(poi.cls),
      address: '',
      lat: poi.lat,
      lng: poi.lng,
      status: 'want',
      want_note: '',
    })
    setSelectedPoi(null)
    navigate(`/place/${id}`)
  }

  function recordPoi(poi: FoodPoi) {
    const params = new URLSearchParams({
      lat: poi.lat.toFixed(6),
      lng: poi.lng.toFixed(6),
      name: poi.name,
      category: categoryFromClass(poi.cls),
    })
    setSelectedPoi(null)
    navigate(`/place/new?${params}`)
  }

  return (
    <>
      <div ref={containerRef} className="map-container" style={{ position: 'fixed', inset: 0 }} />
      {active && (
        <div className="map-top">
          <Link to="/search" className="search-bar">
            <span aria-hidden="true">⌕</span> 搜尋店名或我的紀錄
          </Link>
          <div className="map-hint">長按地圖新增店家</div>
        </div>
      )}
      {active && selectedPoi && (
        <div className="poi-card" role="dialog" aria-label={selectedPoi.name}>
          <div className="poi-card-top">
            <div className="result-text">
              <strong>{selectedPoi.name}</strong>
              <span className="hint">{CATEGORY_LABEL[categoryFromClass(selectedPoi.cls)]} · 還沒有紀錄</span>
            </div>
            <button type="button" className="icon-btn small" aria-label="關閉" onClick={() => setSelectedPoi(null)}>
              ✕
            </button>
          </div>
          <div className="poi-card-actions">
            <button type="button" className="small-btn want" onClick={() => addPoiAsWant(selectedPoi)}>
              加入想去
            </button>
            <button type="button" className="small-btn" onClick={() => recordPoi(selectedPoi)}>
              記錄造訪
            </button>
          </div>
        </div>
      )}
    </>
  )
}
