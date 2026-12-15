import { useNavigate } from 'react-router-dom'
import type { JournalRecord } from '../hooks/useJournal'
import { deleteRecord } from '../db/records'
import { formatPrice } from '../utils/score'
import { ScoreBadge, ScoreText } from './ScoreBadge'
import { Stars } from './Stars'
import { IconChevron } from './Icons'
import { FoodIconView } from './FoodIconView'

interface Props {
  record: JournalRecord
  title: string // 店家頁顯示日期、月曆顯示店名
  showIcon?: boolean // 標題是店名時，前面加上店家圖示
  expanded: boolean
  onToggle: () => void
  onDeleted?: () => void
}

// 可展開的紀錄卡片：收合時一行摘要，展開看每道菜的細項
export function RecordCard({ record, title, showIcon, expanded, onToggle, onDeleted }: Props) {
  const navigate = useNavigate()
  const { visit, dishes, total } = record
  const names = dishes.map((d) => d.dish_name).filter(Boolean).join('、')
  const panelId = `record-${visit.id}`

  async function remove() {
    if (!window.confirm('確定要刪除這筆紀錄嗎？刪除後無法復原。')) return
    await deleteRecord(visit.id)
    onDeleted?.()
  }

  return (
    <div className={`record-card${expanded ? ' open' : ''}`}>
      <button type="button" className="record-card-head" aria-expanded={expanded} aria-controls={panelId} onClick={onToggle}>
        <ScoreBadge score={visit.overall_rating} size="s" />
        <span className="record-card-main">
          <span className="record-card-title">{showIcon && <FoodIconView name={record.place.icon} size={22} />}{title}</span>
          {names && <span className="record-card-sub">{names}</span>}
        </span>
        {total !== null && <span className="record-card-price">{formatPrice(total)}</span>}
        <IconChevron up={expanded} />
      </button>
      {expanded && (
        <div className="record-card-body" id={panelId}>
          {dishes.length === 0 && <p className="muted small">沒有記錄菜色</p>}
          {dishes.map((d) => (
            <div key={d.id} className="dish-detail">
              <div className="dish-detail-row">
                <span className="dish-detail-name">{d.dish_name || '（未命名）'}</span>
                {typeof d.price === 'number' && <span>{formatPrice(d.price)}</span>}
              </div>
              {d.rating > 0 && (
                <div className="dish-detail-rating"><Stars value={d.rating} /><ScoreText score={d.rating} /></div>
              )}
              {d.comment && <p className="dish-detail-comment">{d.comment}</p>}
            </div>
          ))}
          {visit.comment && <p className="dish-detail-comment visit-comment">{visit.comment}</p>}
          <div className="record-card-actions">
            <button type="button" className="btn-outline" onClick={() => navigate(`/record/${visit.id}/edit`)}>編輯</button>
            <button type="button" className="btn-outline danger" onClick={remove}>刪除</button>
          </div>
        </div>
      )}
    </div>
  )
}
