import type { MouseEvent } from 'react'

const PATH = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'

function Star({ fill, size }: { fill: number; size: number }) {
  return (
    <span className="star" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PATH} className="star-off" /></svg>
      {fill > 0 && (
        <span className="star-fill" style={{ width: size * fill }}>
          <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PATH} className="star-on" /></svg>
        </span>
      )}
    </span>
  )
}

function fillOf(value: number, n: number): number {
  if (value >= n) return 1
  if (value >= n - 0.5) return 0.5
  return 0
}

// 唯讀星等（支援半顆）
export function Stars({ value, size = 14, count = 5 }: { value: number; size?: number; count?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} 顆星`}>
      {Array.from({ length: count }, (_, i) => i + 1).map((n) => <Star key={n} fill={fillOf(value, n)} size={size} />)}
    </span>
  )
}

interface StarInputProps {
  value: number
  onChange: (value: number) => void
  size?: number
  label: string
  clearable?: boolean // 再點一次同一個分數可以清除（菜色評分用）
}

// 可點選的星等：點星星左半邊是半顆、右半邊是整顆
export function StarInput({ value, onChange, size = 32, label, clearable }: StarInputProps) {
  function pick(n: number, e: MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    // 用鍵盤按（沒有座標）就算整顆
    const half = e.clientX > 0 && e.clientX - rect.left < rect.width / 2
    const v = half ? n - 0.5 : n
    onChange(clearable && v === value ? 0 : v)
  }
  return (
    <div className="star-input" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} 顆星`}
          aria-pressed={value >= n}
          style={{ width: size + 8 }}
          onClick={(e) => pick(n, e)}
        >
          <Star fill={fillOf(value, n)} size={size} />
        </button>
      ))}
      <span className="star-input-value">{value > 0 ? value.toFixed(1) : '—'}</span>
    </div>
  )
}
