import { useState } from 'react'
import { FoodIconView } from '../components/FoodIconView'
import { IconPicker } from '../components/IconPicker'
import { FOOD_ICONS } from '../icons/foodIcons'
import { updatePlaceIcon } from '../db/places'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useJournal } from '../hooks/useJournal'
import { RecordCard } from '../components/RecordCard'
import { ScoreBadge } from '../components/ScoreBadge'
import { IconBack, IconPlus } from '../components/Icons'
import { formatLong } from '../utils/date'
import { formatPrice } from '../utils/score'
import { goBack } from '../utils/nav'

export default function StorePage() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const journal = useJournal()
  const [openId, setOpenId] = useState<string | null>(params.get('open'))
  const [pickerOpen, setPickerOpen] = useState(false)

  if (!journal) return null
  const summary = journal.byPlace.get(id)
  const place = summary?.place ?? journal.places.find((p) => p.id === id)

  return (
    <div className="full-page store-page">
      <header className="store-header">
        <button type="button" className="icon-btn back-btn" aria-label="返回" onClick={() => goBack(navigate)}>
          <IconBack />
        </button>
        {place && (
          <div className="store-header-main">
            {summary && <ScoreBadge score={summary.average} size="l" />}
            <div className="store-header-text">
              <h1 className="store-name">
                {FOOD_ICONS.length > 0 && (
                  <button type="button" className="icon-pick-btn small" aria-label="更換店家圖示" onClick={() => setPickerOpen(true)}>
                    <FoodIconView name={place.icon} size={22} />
                  </button>
                )}
                {place.name}
              </h1>
              {summary && (
                <span className="list-row-sub">
                  總評分 {summary.average.toFixed(1)} · 共 {summary.records.length} 筆記錄
                  {summary.pricedCount > 0 && ` · 平均每次 ${formatPrice(Math.round(summary.spent / summary.pricedCount))}`}
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      <div className="page-scroll store-records">
        {!place ? (
          <div className="empty"><p>找不到這家店</p></div>
        ) : !summary ? (
          <div className="empty"><p>這家店還沒有紀錄</p></div>
        ) : (
          <>
            <h2 className="section-label">所有紀錄</h2>
            {summary.records.map((r) => (
              <RecordCard
                key={r.visit.id}
                record={r}
                title={formatLong(r.visit.date)}
                expanded={openId === r.visit.id}
                onToggle={() => setOpenId(openId === r.visit.id ? null : r.visit.id)}
              />
            ))}
          </>
        )}
      </div>

      {place && pickerOpen && (
        <IconPicker value={place.icon} onPick={(name) => updatePlaceIcon(place.id, name)} onClose={() => setPickerOpen(false)} />
      )}
      {place && (
        <div className="bottom-bar">
          <Link to={`/record/new?place=${encodeURIComponent(place.id)}`} className="btn-primary btn-block">
            <IconPlus />新增紀錄
          </Link>
        </div>
      )}
    </div>
  )
}
