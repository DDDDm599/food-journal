import { useEffect, useRef } from 'react'
import { Map as MapLibreMap, GeolocateControl, setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

// 告訴 MapLibre 打包後的 worker 檔案在哪裡（整個 App 只需設定一次）
setWorkerUrl(workerUrl)

export default function MapHome() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const map = new MapLibreMap({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [121.5654, 25.033],
      zoom: 15,
      attributionControl: { compact: true },
    })

    const geolocate = new GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
    })
    map.addControl(geolocate, 'bottom-right')
    map.on('load', () => geolocate.trigger())

    return () => map.remove()
  }, [])

  return <div ref={containerRef} style={{ position: 'fixed', inset: 0 }} />
}