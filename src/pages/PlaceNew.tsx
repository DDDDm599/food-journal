import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { addPlace } from '../db/places'
import { CATEGORY_LABEL, type Category, type PlaceStatus } from '../db/schema'
import { reverseGeocode } from '../services/geocode'

const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[]

export default function PlaceNew() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const lat = Number(params.get('lat'))
  const lng = Number(params.get('lng'))
  const hasLocation = params.has('lat') && params.has('lng') && !isNaN(lat) && !isNaN(lng)

  // 從搜尋結果進來時，OSM 的資料會放在網址參數裡帶入
  const osmType = params.get('osm_type') ?? undefined
  const osmId = params.has('osm_id') ? Number(params.get('osm_id')) : undefined
  const presetCategory = params.get('category') as Category | null
  const presetAddress = params.get('address') ?? ''

  const [status, setStatus] = useState<PlaceStatus>('visited')
  const [name, setName] = useState(params.get('name') ?? '')
  const [category, setCategory] = useState<Category>(
    presetCategory && presetCategory in CATEGORY_LABEL ? presetCategory : 'fast_food',
  )
  const [address, setAddress] = useState(presetAddress)
  const needGeocode = hasLocation && !presetAddress
  const [addressLoading, setAddressLoading] = useState(needGeocode)
  const [wantNote, setWantNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // 依位置自動帶入地址（使用者已經自己填了就不覆蓋）
  useEffect(() => {
    if (!needGeocode) return
    let cancelled = false
    reverseGeocode(lat, lng).then((result) => {
      if (cancelled) return
      setAddress((current) => current || result)
      setAddressLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [needGeocode, lat, lng])

  async function handleSave() {
    if (!name.trim()) {
      setError('請輸入店名')
      return
    }
    setSaving(true)
    const id = await addPlace({
      name: name.trim(),
      category,
      address: address.trim(),
      lat,
      lng,
      status,
      want_note: status === 'want' ? wantNote.trim() : '',
      osm_type: osmType,
      osm_id: osmId,
    })
    // 吃過的店直接接著記錄這次造訪；想去的店進店家頁
    // replace：按返回不會回到這個表單
    navigate(status === 'visited' ? `/place/${id}/visit/new` : `/place/${id}`, { replace: true })
  }

  if (!hasLocation) {
    return (
      <div className="page">
        <header className="page-header">
          <button type="button" className="icon-btn" aria-label="返回" onClick={() => navigate('/')}>
            ←
          </button>
          <h1>新增店家</h1>
        </header>
        <p className="page-body">缺少位置資訊，請回到地圖長按要新增的位置。</p>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="icon-btn" aria-label="取消" onClick={() => navigate(-1)}>
          ✕
        </button>
        <h1>新增店家</h1>
      </header>

      <div className="page-body">
        <div className="segmented" role="group" aria-label="狀態">
          <button
            type="button"
            className={status === 'visited' ? 'selected' : ''}
            onClick={() => setStatus('visited')}
          >
            我吃過了
          </button>
          <button
            type="button"
            className={status === 'want' ? 'selected' : ''}
            onClick={() => setStatus('want')}
          >
            想去
          </button>
        </div>

        <label className="field">
          <span>
            店名 <span className="required">*</span>
          </span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="例如：阿婆麵線"
            autoFocus
          />
          {error && <span className="field-error">{error}</span>}
        </label>

        <div className="field">
          <span>類型</span>
          <div className="chips">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip ${category === c ? 'selected' : ''}`}
                onClick={() => setCategory(c)}
              >
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span>
            地址 <span className="hint">（依位置自動帶入）</span>
          </span>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={addressLoading ? '正在查詢地址…' : '可留空'}
          />
        </label>

        {status === 'want' && (
          <label className="field">
            <span>備註</span>
            <input
              value={wantNote}
              onChange={(e) => setWantNote(e.target.value)}
              placeholder="例如：小明推薦"
            />
          </label>
        )}

        <p className="hint">
          位置：{lat.toFixed(5)}, {lng.toFixed(5)}
        </p>
      </div>

      <footer className="page-footer">
        <button type="button" className="primary-btn" onClick={handleSave} disabled={saving}>
          {saving ? '儲存中…' : '儲存'}
        </button>
      </footer>
    </div>
  )
}
