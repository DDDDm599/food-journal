import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, CATEGORY_LABEL } from '../db/schema'
import { addPlace } from '../db/places'
import { computeStats } from '../db/visits'
import { searchOsm, distanceMeters, formatDistance, type OsmResult } from '../services/search'
import { loadView } from '../utils/mapView'

type OsmState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; query: string; results: OsmResult[] }

export default function Search() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [osm, setOsm] = useState<OsmState>({ kind: 'idle' })

  const view = loadView()
  const center = view ? { lng: view.center[0], lat: view.center[1] } : { lat: 25.033, lng: 121.5654 }

  const places = useLiveQuery(() => db.places.toArray(), [])
  const stats = useLiveQuery(async () => computeStats(await db.visits.toArray()), [])

  // 我的紀錄：邊打字邊篩選（資料在手機裡，不用連網）
  const q = query.trim().toLowerCase()
  const mine = q && places ? places.filter((p) => p.name.toLowerCase().includes(q)) : []

  // 已經在我的紀錄裡的 OSM 店家不重複列出
  const knownOsm = new Set((places ?? []).filter((p) => p.osm_id).map((p) => `${p.osm_type}/${p.osm_id}`))
  const osmResults =
    osm.kind === 'done' ? osm.results.filter((r) => !knownOsm.has(`${r.osm_type}/${r.osm_id}`)) : []

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault()
    const text = query.trim()
    if (!text || osm.kind === 'loading') return
    setOsm({ kind: 'loading' })
    try {
      const results = await searchOsm(text, center)
      results.sort((a, b) => distanceMeters(center, a) - distanceMeters(center, b))
      setOsm({ kind: 'done', query: text, results })
    } catch {
      setOsm({ kind: 'error', message: '搜尋失敗，請確認網路後再試一次' })
    }
  }

  async function addAsWant(r: OsmResult) {
    const id = await addPlace({
      name: r.name,
      category: r.category,
      address: r.address,
      lat: r.lat,
      lng: r.lng,
      status: 'want',
      want_note: '',
      osm_type: r.osm_type,
      osm_id: r.osm_id,
    })
    navigate(`/place/${id}`, { replace: true })
  }

  function recordVisit(r: OsmResult) {
    const params = new URLSearchParams({
      lat: r.lat.toFixed(6),
      lng: r.lng.toFixed(6),
      name: r.name,
      category: r.category,
      address: r.address,
      osm_type: r.osm_type,
      osm_id: String(r.osm_id),
    })
    navigate(`/place/new?${params}`)
  }

  return (
    <div className="page">
      <form className="page-header search-header" onSubmit={handleSubmit}>
        <button type="button" className="icon-btn" aria-label="返回地圖" onClick={() => navigate('/')}>
          ←
        </button>
        <input
          type="search"
          enterKeyHint="search"
          className="search-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOsm({ kind: 'idle' })
          }}
          placeholder="店名"
          aria-label="搜尋店名"
          autoFocus
        />
      </form>

      <div className="page-body">
        {q && (
          <section className="result-section">
            <h2 className="section-title">我的紀錄</h2>
            {mine.length === 0 ? (
              <p className="hint">沒有符合的紀錄</p>
            ) : (
              <div className="result-list">
                {mine.map((p) => {
                  const s = stats?.get(p.id)
                  return (
                    <Link key={p.id} to={`/place/${p.id}`} className="result-row">
                      <span className={`result-badge ${p.status}`}>
                        {p.status === 'want' ? '想去' : s ? s.average.toFixed(1) : '—'}
                      </span>
                      <span className="result-text">
                        <strong>{p.name}</strong>
                        <span className="hint">
                          {CATEGORY_LABEL[p.category]}
                          {s && ` · 來過 ${s.count} 次`}
                          {` · ${formatDistance(distanceMeters(center, p))}`}
                        </span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {q && (
          <section className="result-section">
            <h2 className="section-title">OpenStreetMap</h2>
            {osm.kind === 'idle' && (
              <button type="button" className="dashed-btn" onClick={() => handleSubmit()}>
                在 OpenStreetMap 搜尋「{query.trim()}」
              </button>
            )}
            {osm.kind === 'loading' && <p className="hint">搜尋中…</p>}
            {osm.kind === 'error' && <p className="field-error">{osm.message}</p>}
            {osm.kind === 'done' &&
              (osmResults.length === 0 ? (
                <p className="hint">
                  OSM 上找不到「{osm.query}」。可以回地圖，在店家位置長按自己新增。
                </p>
              ) : (
                <div className="result-list">
                  {osmResults.map((r) => (
                    <div key={`${r.osm_type}/${r.osm_id}`} className="result-row">
                      <span className="result-text">
                        <strong>{r.name}</strong>
                        <span className="hint">
                          {CATEGORY_LABEL[r.category]}
                          {r.address && ` · ${r.address}`}
                          {` · ${formatDistance(distanceMeters(center, r))}`}
                        </span>
                      </span>
                      <span className="result-actions">
                        <button type="button" className="small-btn want" onClick={() => addAsWant(r)}>
                          想去
                        </button>
                        <button type="button" className="small-btn" onClick={() => recordVisit(r)}>
                          記錄
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              ))}
          </section>
        )}

        {!q && <p className="hint">輸入店名：會即時搜尋你的紀錄；按下搜尋鍵再找 OpenStreetMap 上的店家。</p>}
      </div>
    </div>
  )
}
