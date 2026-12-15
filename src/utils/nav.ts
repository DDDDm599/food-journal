import type { NavigateFunction } from 'react-router-dom'

// 回上一頁；直接打開這頁（沒有上一頁）時改去 fallback
export function goBack(navigate: NavigateFunction, fallback = '/') {
  if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
  else navigate(fallback, { replace: true })
}
