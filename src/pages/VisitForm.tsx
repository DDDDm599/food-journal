import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { saveVisit, deleteVisit } from '../db/visits'
import { StarInput } from '../components/Stars'
import { todayLocal } from '../utils/date'

interface DishRow {
  key: string // 只給 React 列表用
  dish_name: string
  rating: number
  comment: string
}

const newRow = (dish_name = ''): DishRow => ({
  key: crypto.randomUUID(),
  dish_name,
  rating: 0,
  comment: '',
})

// 同一個畫面處理「新增」（/place/:placeId/visit/new）與「編輯」（/visit/:visitId/edit）
export default function VisitForm() {
  const { placeId: placeIdParam, visitId } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(visitId)

  const [placeId, setPlaceId] = useState(placeIdParam ?? '')
  const [loaded, setLoaded] = useState(!isEdit)
  const [date, setDate] = useState(todayLocal())
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [dishes, setDishes] = useState<DishRow[]>([newRow()])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // 編輯模式：讀出原本的資料
  useEffect(() => {
    if (!visitId) return
    let cancelled = false
    ;(async () => {
      const visit = await db.visits.get(visitId)
      if (!visit || cancelled) {
        setLoaded(true)
        return
      }
      const logs = await db.dish_logs.where('visit_id').equals(visitId).sortBy('created_at')
      if (cancelled) return
      setPlaceId(visit.place_id)
      setDate(visit.date)
      setRating(visit.overall_rating)
      setComment(visit.comment)
      setDishes(
        logs.length > 0
          ? logs.map((l) => ({ key: l.id, dish_name: l.dish_name, rating: l.rating, comment: l.comment }))
          : [newRow()],
      )
      setLoaded(true)
    })()
    return () => {
      cancelled = true
    }
  }, [visitId])

  const place = useLiveQuery(async () => (placeId ? ((await db.places.get(placeId)) ?? null) : null), [placeId])

  // 這家店以前點過的菜名（給提示用）
  const pastDishNames = useLiveQuery(async () => {
    if (!placeId) return []
    const logs = await db.dish_logs.where('place_id').equals(placeId).toArray()
    return [...new Set(logs.map((l) => l.dish_name))]
  }, [placeId])

  const usedNames = new Set(dishes.map((d) => d.dish_name.trim()))
  const suggestions = (pastDishNames ?? []).filter((n) => !usedNames.has(n)).slice(0, 8)

  function updateDish(key: string, patch: Partial<DishRow>) {
    setDishes((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function addSuggestion(name: string) {
    setDishes((rows) => {
      // 有空白的列就填進去，沒有就新增一列
      const empty = rows.find((r) => !r.dish_name.trim())
      if (empty) return rows.map((r) => (r === empty ? { ...r, dish_name: name } : r))
      return [...rows, newRow(name)]
    })
  }

  async function handleSave() {
    if (rating === 0) {
      setError('請給整體評分')
      return
    }
    setSaving(true)
    await saveVisit({
      visitId,
      placeId,
      date,
      overall_rating: rating,
      comment: comment.trim(),
      dishes: dishes
        .filter((d) => d.dish_name.trim()) // 沒填菜名的列不存
        .map((d) => ({ dish_name: d.dish_name.trim(), rating: d.rating, comment: d.comment.trim() })),
    })
    navigate(`/place/${placeId}`, { replace: true })
  }

  async function handleDelete() {
    if (!visitId) return
    if (!window.confirm('確定要刪除這次造訪紀錄？無法復原。')) return
    await deleteVisit(visitId)
    navigate(`/place/${placeId}`, { replace: true })
  }

  if (!loaded || place === undefined) return null

  if (place === null) {
    return (
      <div className="page">
        <header className="page-header">
          <button type="button" className="icon-btn" aria-label="返回地圖" onClick={() => navigate('/')}>
            ←
          </button>
          <h1>找不到紀錄</h1>
        </header>
        <p className="page-body">這筆紀錄或店家可能已經被刪除了。</p>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="icon-btn" aria-label="取消" onClick={() => navigate(-1)}>
          ✕
        </button>
        <div className="header-titles">
          <h1>{isEdit ? '編輯造訪' : '新增造訪'}</h1>
          <span className="hint">{place.name}</span>
        </div>
      </header>

      <div className="page-body">
        <label className="field">
          <span>日期</span>
          <input type="date" value={date} max={todayLocal()} onChange={(e) => setDate(e.target.value)} />
        </label>

        <div className="field">
          <span>
            整體評分 <span className="required">*</span>
          </span>
          <StarInput
            value={rating}
            onChange={(v) => {
              setRating(v)
              setError('')
            }}
            label="整體評分"
          />
          {error && <span className="field-error">{error}</span>}
        </div>

        <label className="field">
          <span>整體評論</span>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="這次整體如何？" />
        </label>

        <div className="field">
          <span>
            吃了什麼 <span className="hint">（每道菜各自評分、評論）</span>
          </span>

          {dishes.map((d, i) => (
            <div key={d.key} className="dish-card">
              <div className="dish-card-top">
                <input
                  value={d.dish_name}
                  onChange={(e) => updateDish(d.key, { dish_name: e.target.value })}
                  placeholder={`菜名 ${i + 1}`}
                  aria-label={`菜名 ${i + 1}`}
                />
                <button
                  type="button"
                  className="icon-btn small"
                  aria-label="移除這道菜"
                  onClick={() => setDishes((rows) => (rows.length > 1 ? rows.filter((r) => r.key !== d.key) : [newRow()]))}
                >
                  ✕
                </button>
              </div>
              <StarInput
                value={d.rating}
                onChange={(v) => updateDish(d.key, { rating: v })}
                size="small"
                label={`${d.dish_name || `菜名 ${i + 1}`} 的評分`}
              />
              <input
                value={d.comment}
                onChange={(e) => updateDish(d.key, { comment: e.target.value })}
                placeholder="這道菜的評論"
                aria-label={`${d.dish_name || `菜名 ${i + 1}`} 的評論`}
              />
            </div>
          ))}

          {suggestions.length > 0 && (
            <div className="suggestions">
              <span className="hint">以前點過：</span>
              {suggestions.map((n) => (
                <button key={n} type="button" className="chip small" onClick={() => addSuggestion(n)}>
                  {n}
                </button>
              ))}
            </div>
          )}

          <button type="button" className="dashed-btn" onClick={() => setDishes((rows) => [...rows, newRow()])}>
            ＋ 新增菜色
          </button>
        </div>

        {isEdit && (
          <button type="button" className="danger-btn" onClick={handleDelete}>
            刪除這次造訪
          </button>
        )}
      </div>

      <footer className="page-footer">
        <button type="button" className="primary-btn" onClick={handleSave} disabled={saving}>
          {saving ? '儲存中…' : '儲存'}
        </button>
      </footer>
    </div>
  )
}
