// 分數顏色：≥4 深橘、3–4 琥珀、<3 灰
export function scoreTone(score: number): 'high' | 'mid' | 'low' {
  if (score >= 4) return 'high'
  if (score >= 3) return 'mid'
  return 'low'
}

export function formatScore(score: number): string {
  return (Math.round(score * 10) / 10).toFixed(1)
}

export function formatPrice(n: number): string {
  return `NT$ ${n.toLocaleString('zh-TW')}`
}
