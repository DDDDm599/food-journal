import { FOOD_ICONS, iconFor } from '../icons/foodIcons'
import { FoodIconView } from './FoodIconView'

interface Props {
  value?: string
  onPick: (name: string) => void
  onClose: () => void
}

// 從下方滑出的圖示選單
export function IconPicker({ value, onPick, onClose }: Props) {
  const current = iconFor(value)?.name
  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <div className="dialog icon-picker" role="dialog" aria-modal="true" aria-labelledby="icon-picker-title" onClick={(e) => e.stopPropagation()}>
        <div className="icon-picker-head">
          <h2 id="icon-picker-title">選擇圖示</h2>
          <button type="button" className="text-btn" onClick={onClose}>完成</button>
        </div>
        <div className="icon-grid">
          {FOOD_ICONS.map((i) => (
            <button
              key={i.name}
              type="button"
              className={`icon-cell${i.name === current ? ' selected' : ''}`}
              aria-pressed={i.name === current}
              onClick={() => {
                onPick(i.name)
                onClose()
              }}
            >
              <FoodIconView name={i.name} size={32} />
              <span>{i.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
