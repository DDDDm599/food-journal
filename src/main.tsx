import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyTheme, currentThemeId } from './theme'

// 開啟時先套用上次選的主題色，畫面才不會閃一下預設色
applyTheme(currentThemeId())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
