import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useJournal, type Journal } from '../hooks/useJournal'
import { saveRecord, type DishInput } from '../db/records'
import { StarInput } from '../components/Stars'
import { FoodIconView } from '../components/FoodIconView'
import { IconPicker } from '../components/IconPicker'
import { DEFAULT_ICON, FOOD_ICONS } from '../icons/foodIcons'
import { IconPlus, IconTrash } from '../components/Icons'
import { todayLocal } from '../utils/date'
import { formatPrice } from '../utils/score'
import { matches, normalize } from '../utils/text'
import { goBack } from '../utils/nav'

interface DishDraft {
  key: string
  dish_name: string
  price: string // 輸入框的文字，存檔時才轉數字
  rating: number
  comment: string
}

function emptyDish(): DishDraft {
  return { key: crypto.randomUUID(), dish_name: '', price: '', rating: 0, comment: '' }
}

function parsePrice(s: string): number | undefined {
  const n = Number(s.replace(/[^\d.]/g, ''))
  return s.trim() && Number.isFinite(n) ? Math.round(n) : undefined
}

interface DishHistory {
  key: string
  name: string
  count: number
  ratingSum: number
  rated: number
  lastPrice?: number
  lastDate: string
}

interface Initial {
  placeName: string
  date: string
  rating: number
  dishes: DishDraft[]
}

// 新增與編輯共用同一個畫面；資料載入好才畫表單，初始值直接放進 state
export default function RecordForm() {
  const { visitId } = useParams()
  const [params] = useSearchParams()
  const journal = useJournal()
  if (!journal) return null

  let initial: Initial
  if (visitId) {
    const r = journal.records.find((x) => x.visit.id === visitId)
    if (!r) return <div className="full-page"><div className="empty"><p>找不到這筆紀錄</p></div></div>
    initial = {
      placeName: r.place.name,
      date: r.visit.date,
      rating: r.visit.overall_rating,
      dishes: r.dishes.length
        ? r.dishes.map((d) => ({
            key: d.id,
            dish_name: d.dish_name,
            price: typeof d.price === 'number' ? String(d.price) : '',
            rating: d.rating,
            comment: d.comment,
          }))
        : [emptyDish()],
    }
  } else {
    const preset = journal.places.find((p) => p.id === params.get('place'))
    initial = { placeName: preset?.name ?? params.get('name') ?? '', date: todayLocal(), rating: 0, dishes: [emptyDish()] }
  }
  return <Form key={visitId ?? 'new'} journal={journal} visitId={visitId} initial={initial} />
}

function Form({ journal, visitId, initial }: { journal: Journal; visitId?: string; initial: Initial }) {
  const navigate = useNavigate()
  const [placeName, setPlaceName] = useState(initial.placeName)
  const [date, setDate] = useState(initial.date)
  const [rating, setRating] = useState(initial.rating)
  const [dishes, setDishes] = useState<DishDraft[]>(initial.dishes)
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [pickedIcon, setPickedIcon] = useState<string | null>(null) // 這次手動選的圖示
  const [pickerOpen, setPickerOpen] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const known = useMemo(() => {
    const key = normalize(placeName)
    return key ? [...journal.byPlace.values()].find((s) => normalize(s.place.name) === key) : undefined
  }, [journal, placeName])

  // 這家店點過的菜：依次數排序（同次數時最近點的在前），平均分、最後一次的價格
  const dishHistory = useMemo(() => {
    if (!known) return []
    const map = new Map<string, DishHistory>()
    // records 是新 → 舊，所以第一次遇到的就是最後一次點的
    for (const r of known.records) {
      if (r.visit.id === visitId) continue // 編輯中的這筆不算
      for (const d of r.dishes) {
        const key = normalize(d.dish_name)
        if (!key) continue
        let h = map.get(key)
        if (!h) {
          h = { key, name: d.dish_name.trim(), count: 0, ratingSum: 0, rated: 0, lastPrice: undefined, lastDate: r.visit.date }
          map.set(key, h)
        }
        h.count += 1
        if (d.rating > 0) {
          h.ratingSum += d.rating
          h.rated += 1
        }
        if (h.lastPrice === undefined && typeof d.price === 'number') h.lastPrice = d.price
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count || (a.lastDate < b.lastDate ? 1 : -1))
  }, [known, visitId])
  const [dishFocus, setDishFocus] = useState<string | null>(null) // 正在輸入菜名的那一張卡
  const blurTimer = useRef<number | undefined>(undefined)

  const suggestions = useMemo(() => {
    if (!placeName.trim() || known) return []
    return [...journal.byPlace.values()].filter((s) => matches(s.place.name, placeName)).slice(0, 5)
  }, [journal, placeName, known])

  // 記錄過的店沿用它的圖示；新的店預設「其他」
  const icon = pickedIcon ?? known?.place.icon ?? DEFAULT_ICON
  const hasIcons = FOOD_ICONS.length > 0

  const total = dishes.reduce((sum, d) => sum + (parsePrice(d.price) ?? 0), 0)
  const hasPrice = dishes.some((d) => parsePrice(d.price) !== undefined)

  function updateDish(key: string, patch: Partial<DishDraft>) {
    setDishes((list) => list.map((d) => (d.key === key ? { ...d, ...patch } : d)))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!placeName.trim()) return setError('請輸入店名')
    if (!date) return setError('請選擇日期')
    if (rating <= 0) return setError('請給總評分')
    setError('')
    setSaving(true)
    const list: DishInput[] = dishes
      .filter((d) => d.dish_name.trim() || d.price.trim() || d.rating > 0 || d.comment.trim())
      .map((d) => ({ dish_name: d.dish_name, price: parsePrice(d.price), rating: d.rating, comment: d.comment }))
    const { placeId } = await saveRecord({
      visitId,
      placeName,
      date,
      overall_rating: rating,
      dishes: list,
      icon: hasIcons && (pickedIcon || !known) ? icon : undefined,
    })
    if (visitId) goBack(navigate, `/place/${placeId}`)
    else navigate('/', { replace: true })
  }

  return (
    <form className="full-page record-form" onSubmit={submit} noValidate>
      <header className="form-header">
        <button type="button" className="text-btn" onClick={() => goBack(navigate)}>取消</button>
        <h1>{visitId ? '編輯紀錄' : '新增紀錄'}</h1>
        <span className="form-header-spacer" />
      </header>

      <div className="page-scroll form-body">
        <div className="field">
          <label htmlFor="place-name" className="field-label">店名</label>
          <div className="name-row">
          {hasIcons && (
            <button type="button" className="icon-pick-btn" aria-label={`店家圖示：${icon}，點一下更換`} onClick={() => setPickerOpen(true)}>
              <FoodIconView name={icon} size={30} />
            </button>
          )}
          <div className="suggest-wrap">
            <input
              id="place-name"
              className="text-input"
              value={placeName}
              placeholder="輸入店名"
              autoComplete="off"
              onChange={(e) => {
                setPlaceName(e.target.value)
                setSuggestOpen(true)
              }}
              onFocus={() => setSuggestOpen(true)}
              onBlur={() => setTimeout(() => setSuggestOpen(false), 150)}
            />
            {suggestOpen && suggestions.length > 0 && (
              <ul className="suggest-list" role="listbox" aria-label="記錄過的店">
                {suggestions.map((s) => (
                  <li key={s.place.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setPlaceName(s.place.name)
                        setSuggestOpen(false)
                      }}
                    >
                      <span className="suggest-name">{hasIcons && <FoodIconView name={s.place.icon} size={22} />}{s.place.name}</span>
                      <span className="muted small">{s.records.length} 筆 · {s.average.toFixed(1)} 分</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </div>
          {known && (
            <span className="field-hint">
              你記錄過這家店 {known.records.length} 次，上次 {known.records[0].visit.overall_rating.toFixed(1)} 分
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="date" className="field-label">日期</label>
          <input id="date" type="date" className="text-input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="field">
          <span className="field-label">總評分</span>
          <StarInput value={rating} onChange={setRating} label="總評分" />
        </div>

        <div className="field">
          {dishes.map((d, i) => (
            <div key={d.key} className="dish-card">
              <div className="dish-card-top">
                <span className="field-label">第 {i + 1} 道</span>
                {dishes.length > 1 && (
                  <button
                    type="button"
                    className="icon-btn small"
                    aria-label={`刪除第 ${i + 1} 道菜`}
                    onClick={() => setDishes((list) => list.filter((x) => x.key !== d.key))}
                  >
                    <IconTrash />
                  </button>
                )}
              </div>
              <div className="dish-card-row">
                <div className="dish-name-wrap">
                  <input
                    className="text-input"
                    value={d.dish_name}
                    placeholder="菜名"
                    aria-label={`第 ${i + 1} 道菜名`}
                    autoComplete="off"
                    onChange={(e) => updateDish(d.key, { dish_name: e.target.value })}
                    onFocus={() => {
                      window.clearTimeout(blurTimer.current) // 很快又點回來時，不要被剛才的收起動作關掉
                      setDishFocus(d.key)
                    }}
                    onBlur={() => {
                      blurTimer.current = window.setTimeout(() => setDishFocus(null), 150)
                    }}
                  />
                  {dishFocus === d.key && (() => {
                    // 同一筆紀錄已經填過的菜不再列出；邊打字邊篩選
                    const used = new Set(dishes.filter((x) => x.key !== d.key).map((x) => normalize(x.dish_name)))
                    const typed = d.dish_name.trim()
                    const options = dishHistory.filter(
                      (h) => !used.has(h.key) && h.key !== normalize(typed) && (!typed || matches(h.name, typed)),
                    )
                    if (options.length === 0) return null
                    return (
                      <ul className="dish-suggest" role="listbox" aria-label="這家店點過的菜">
                        <li className="dish-suggest-title">這家店點過的菜</li>
                        {options.map((h) => (
                          <li key={h.key}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                updateDish(d.key, {
                                  dish_name: h.name,
                                  // 價格還沒填時，帶入最後一次的價格
                                  ...(d.price.trim() === '' && h.lastPrice !== undefined ? { price: String(h.lastPrice) } : {}),
                                })
                                setDishFocus(null)
                              }}
                            >
                              <span className="dish-suggest-name">{h.name}</span>
                              {(h.rated > 0 || h.lastPrice !== undefined) && (
                                <span className="dish-suggest-meta">
                                  {h.rated > 0 && (
                                    <>
                                      <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" className="star-on" /></svg>
                                      <b>{(h.ratingSum / h.rated).toFixed(1)}</b>
                                    </>
                                  )}
                                  {h.lastPrice !== undefined && <span className="dish-suggest-price">{formatPrice(h.lastPrice)}</span>}
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )
                  })()}
                </div>
                <label className="price-input">
                  <span>NT$</span>
                  <input
                    inputMode="numeric"
                    value={d.price}
                    placeholder="0"
                    aria-label={`第 ${i + 1} 道價格`}
                    onChange={(e) => updateDish(d.key, { price: e.target.value.replace(/[^\d]/g, '') })}
                  />
                </label>
              </div>
              <StarInput value={d.rating} onChange={(v) => updateDish(d.key, { rating: v })} size={26} label={`第 ${i + 1} 道評分`} clearable />
              <textarea
                className="text-input textarea"
                value={d.comment}
                placeholder="評論（選填）"
                aria-label={`第 ${i + 1} 道評論`}
                rows={2}
                onChange={(e) => updateDish(d.key, { comment: e.target.value })}
              />
            </div>
          ))}
          <button type="button" className="add-dish" onClick={() => setDishes((list) => [...list, emptyDish()])}>
            <IconPlus />新增一道菜
          </button>
        </div>
      </div>

      <div className="bottom-bar form-footer">
        <div className="form-total">
          {error ? (
            <span className="form-error" role="alert">{error}</span>
          ) : (
            <>
              <span className="muted small">合計（自動加總）</span>
              <strong>{hasPrice ? formatPrice(total) : '—'}</strong>
            </>
          )}
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>儲存</button>
      </div>
      {pickerOpen && <IconPicker value={icon} onPick={setPickedIcon} onClose={() => setPickerOpen(false)} />}
    </form>
  )
}
