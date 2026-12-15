import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconBack } from '../components/Icons'
import { ScoreBadge } from '../components/ScoreBadge'
import { FoodIconView } from '../components/FoodIconView'
import { FOOD_ICONS } from '../icons/foodIcons'
import { THEMES, currentThemeId, setTheme } from '../theme'
import { goBack } from '../utils/nav'

const SAMPLES = [
  { name: '老張牛肉麵', score: 4.6, date: '12/12（六）' },
  { name: '巷口麵攤', score: 3.5, date: '12/03（四）' },
  { name: '街角拉麵', score: 2.8, date: '11/28（六）' },
]

export default function ThemePage() {
  const navigate = useNavigate()
  const [selected, setSelected] = useState(currentThemeId)
  const sampleIcon = FOOD_ICONS[0]?.name

  function pick(id: string) {
    setSelected(id)
    setTheme(id) // 立即套用到整個 App，預覽也跟著變
  }

  return (
    <div className="full-page settings-page">
      <header className="form-header">
        <button type="button" className="icon-btn" aria-label="返回" onClick={() => goBack(navigate, '/settings')}>
          <IconBack />
        </button>
        <h1>主題色</h1>
        <span className="form-header-spacer" />
      </header>
      <div className="page-scroll settings-body">
        <section className="settings-section">
          <h2 className="section-label">預覽</h2>
          <div className="settings-card theme-preview">
            {SAMPLES.map((s) => (
              <div key={s.name} className="theme-preview-row">
                <ScoreBadge score={s.score} size="s" />
                <span className="list-row-main">
                  <span className="list-row-title">{sampleIcon && <FoodIconView name={sampleIcon} size={22} />}{s.name}</span>
                  <span className="list-row-sub">{s.date}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="settings-note">≥4 主色實心　3–4 淡主色　&lt;3 灰色</p>
        </section>
        <section className="settings-section">
          <h2 className="section-label">選擇色系</h2>
          {THEMES.map((t) => {
            const on = t.id === selected
            return (
              <button
                key={t.id}
                type="button"
                className={`theme-option${on ? ' selected' : ''}`}
                style={on ? { borderColor: t.shades[1] } : undefined}
                aria-pressed={on}
                onClick={() => pick(t.id)}
              >
                <span className="theme-radio" style={on ? { background: t.shades[1], borderColor: t.shades[1] } : undefined}>
                  {on && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7" /></svg>}
                </span>
                <span className="theme-name">{t.name}{t.id === THEMES[0].id && '（預設）'}</span>
                <span className="theme-swatches" aria-hidden="true">
                  {t.shades.map((c) => <span key={c} style={{ background: c }} />)}
                </span>
              </button>
            )
          })}
        </section>
      </div>
    </div>
  )
}
