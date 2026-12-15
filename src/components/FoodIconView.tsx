import { iconFor } from '../icons/foodIcons'

// 用圖檔當遮罩、塗上主色：換主色時圖示跟著變色。圖檔需要透明背景
export function FoodIconView({ name, size = 26, className = '' }: { name?: string; size?: number; className?: string }) {
  const icon = iconFor(name)
  if (!icon) return null
  const mask = `url("${icon.url}") center / contain no-repeat`
  return (
    <span
      className={`food-icon ${className}`}
      role="img"
      aria-label={icon.name}
      style={{ width: size, height: size, WebkitMask: mask, mask }}
    />
  )
}
