interface StarInputProps {
  value: number
  onChange: (value: number) => void
  size?: 'large' | 'small'
  label: string
}

// 可點選的星等（點同一顆星兩次可以清除，用在菜色的選填評分）
export function StarInput({ value, onChange, size = 'large', label }: StarInputProps) {
  return (
    <div className={`star-input ${size}`} role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} 星`}
          aria-pressed={n <= value}
          className={n <= value ? 'on' : ''}
          onClick={() => onChange(n === value ? 0 : n)}
        >
          ★
        </button>
      ))}
    </div>
  )
}

// 唯讀的星等顯示
export function Stars({ value }: { value: number }) {
  const full = Math.round(value)
  return (
    <span className="stars" aria-label={`${value} 星`}>
      {'★'.repeat(full)}
      <span className="stars-empty">{'★'.repeat(5 - full)}</span>
    </span>
  )
}
