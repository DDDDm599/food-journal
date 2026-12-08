import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, CATEGORY_LABEL, type DishLog } from '../db/schema'
import { deletePlace } from '../db/places'
import { Stars } from '../components/Stars'
import { formatDate } from '../utils/date'

export default function PlaceDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()

  // undefined = 讀取中；null = 找不到這家店
  const place = useLiveQuery(async () => (await db.places.get(id)) ?? null, [id])
  // 新的在上面：先比日期，同一天再比建立時間
  const visits = useLiveQuery(async () => {
    const list = await db.visits.where('place_id').equals(id).toArray()
    return list.sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  }, [id])
  const dishesByVisit = useLiveQuery(async () => {
    const logs = await db.dish_logs.where('place_id').equals(id).sortBy('created_at')
    const map = new Map<string, DishLog[]>()
    for (const l of logs) map.set(l.visit_id, [...(map.get(l.visit_id) ?? []), l])
    return map
  }, [id])

  if (place === undefined || visits === undefined) return null

  if (place === null) {
    return (
      <div className="page">
        <header className="page-header">
          <button type="button" className="icon-btn" aria-label="返回地圖" onClick={() => navigate('/')}>
            ←
          </button>
          <h1>找不到店家</h1>
        </header>
        <p className="page-body">這家店可能已經被刪除了。</p>
      </div>
    )
  }

  const average = visits.length > 0 ? visits.reduce((s, v) => s + v.overall_rating, 0) / visits.length : null

  async function handleDelete() {
    if (!place) return
    if (!window.confirm(`確定要刪除「${place.name}」？所有造訪紀錄也會一起刪除，無法復原。`)) return
    await deletePlace(place.id)
    navigate('/', { replace: true })
  }

  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="icon-btn" aria-label="返回地圖" onClick={() => navigate('/')}>
          ←
        </button>
        <h1>{place.name}</h1>
      </header>

      <div className="place-hero">
        <div>
          <div className="place-summary">
            <span className={`badge ${place.status}`}>{place.status === 'want' ? '想去' : '吃過'}</span>
            <span>{CATEGORY_LABEL[place.category]}</span>
          </div>
          {place.address && <p className="hint">{place.address}</p>}
          {place.status === 'want' && place.want_note && <p className="hint">備註：{place.want_note}</p>}
        </div>
        {average !== null && (
          <div className="place-score">
            <strong>{average.toFixed(1)}</strong>
            <span className="hint">平均 · 來過 {visits.length} 次</span>
          </div>
        )}
      </div>

      <div className="page-body">
        {visits.length === 0 ? (
          <section className="placeholder">還沒有造訪紀錄，吃過之後按下方按鈕記錄。</section>
        ) : (
          <>
            <h2 className="section-title">造訪紀錄</h2>
            {visits.map((v) => (
              <Link key={v.id} to={`/visit/${v.id}/edit`} className="visit-card">
                <div className="visit-card-top">
                  <strong>{formatDate(v.date)}</strong>
                  <Stars value={v.overall_rating} />
                </div>
                {v.comment && <p className="visit-comment">{v.comment}</p>}
                {(dishesByVisit?.get(v.id) ?? []).map((d) => (
                  <div key={d.id} className="dish-line">
                    <div className="dish-line-top">
                      <span>{d.dish_name}</span>
                      {d.rating > 0 && <span className="dish-rating">★{d.rating}</span>}
                    </div>
                    {d.comment && <div className="dish-comment">{d.comment}</div>}
                  </div>
                ))}
              </Link>
            ))}
          </>
        )}

        <button type="button" className="danger-btn" onClick={handleDelete}>
          刪除這家店
        </button>
      </div>

      <footer className="page-footer sticky">
        <Link to={`/place/${place.id}/visit/new`} className="primary-btn">
          ＋ 新增造訪
        </Link>
      </footer>
    </div>
  )
}
