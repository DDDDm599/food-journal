import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useJournal } from '../hooks/useJournal'
import { TabBar } from '../components/TabBar'
import { FoodIconView } from '../components/FoodIconView'
import { IconGear, IconNext, IconPrev } from '../components/Icons'
import { monthKey, monthLabel, shiftMonth, todayLocal } from '../utils/date'
import { formatPrice } from '../utils/score'

// 前 5 名各自一個顏色，其餘合成灰色「其他」
const COLORS = ['#C2410C', '#2563EB', '#0F766E', '#CA8A04', '#9333EA']
const OTHER = '#A8A29E'
const MONTH_KEY = 'analysis-month'

interface Row {
  id: string | null // null = 其他
  name: string
  icon?: string
  spent: number
  visits: number
  color: string
}

export default function AnalysisPage() {
  const journal = useJournal()
  const navigate = useNavigate()
  const [month, setMonthState] = useState(() => sessionStorage.getItem(MONTH_KEY) ?? monthKey(todayLocal()))
  function setMonth(m: string) {
    setMonthState(m)
    sessionStorage.setItem(MONTH_KEY, m)
  }

  const data = useMemo(() => {
    const per = new Map<string, Row>()
    let prevTotal = 0
    const prev = shiftMonth(month, -1)
    for (const r of journal?.records ?? []) {
      const mk = monthKey(r.visit.date)
      if (mk === prev) prevTotal += r.total ?? 0
      if (mk !== month) continue
      const row = per.get(r.place.id) ?? { id: r.place.id, name: r.place.name, icon: r.place.icon, spent: 0, visits: 0, color: OTHER }
      row.spent += r.total ?? 0
      row.visits += 1
      per.set(r.place.id, row)
    }
    const rows = [...per.values()].sort((a, b) => b.spent - a.spent || b.visits - a.visits)
    const total = rows.reduce((s, r) => s + r.spent, 0)
    const visits = rows.reduce((s, r) => s + r.visits, 0)
    rows.forEach((r, i) => (r.color = i < COLORS.length && r.spent > 0 ? COLORS[i] : OTHER))
    // 圓餅圖：前 5 名＋其他
    const slices: Row[] = rows.slice(0, COLORS.length).filter((r) => r.spent > 0)
    const rest = rows.slice(COLORS.length).reduce((s, r) => s + r.spent, 0)
    if (rest > 0) slices.push({ id: null, name: '其他', spent: rest, visits: 0, color: OTHER })
    return { rows, slices, total, visits, prevTotal }
  }, [journal, month])

  const { rows, slices, total, visits, prevTotal } = data
  const diff = total - prevTotal

  return (
    <div className="tab-page">
      <header className="month-header with-action">
        <span className="header-spacer" />
        <div className="month-nav">
          <button type="button" className="icon-btn" aria-label="上個月" onClick={() => setMonth(shiftMonth(month, -1))}><IconPrev /></button>
          <h1>{monthLabel(month)}</h1>
          <button type="button" className="icon-btn" aria-label="下個月" onClick={() => setMonth(shiftMonth(month, 1))}><IconNext /></button>
        </div>
        <Link to="/settings" className="icon-btn" aria-label="設定"><IconGear /></Link>
      </header>
      <p className="month-sub">
        {prevTotal === 0 || total === 0 ? ' ' : diff === 0 ? '和上個月一樣' : `比上個月${diff > 0 ? '多' : '少'} ${formatPrice(Math.abs(diff))}`}
      </p>

      <div className="tab-scroll">
        {rows.length === 0 ? (
          <div className="empty"><p>這個月沒有紀錄</p></div>
        ) : (
          <>
            <div className="donut-wrap">
              <Donut slices={slices} total={total} />
              <div className="donut-center">
                <span className="muted small">本月花費</span>
                <strong>{formatPrice(total)}</strong>
                <span className="muted xsmall">{rows.length} 間店 · {visits} 次</span>
              </div>
            </div>
            <h2 className="section-label">各店花費</h2>
            {rows.map((r) => (
              <button key={r.id} type="button" className="list-row" onClick={() => navigate(`/place/${r.id}`)}>
                <span className="swatch" style={{ background: r.color }} />
                <span className="list-row-main">
                  <span className="list-row-title"><FoodIconView name={r.icon} />{r.name}</span>
                  <span className="list-row-sub">{r.visits} 次</span>
                </span>
                <span className="amount">
                  <strong>{formatPrice(r.spent)}</strong>
                  <span className="list-row-sub">{total > 0 ? `${Math.round((r.spent / total) * 100)}%` : '—'}</span>
                </span>
              </button>
            ))}
          </>
        )}
      </div>
      <TabBar />
    </div>
  )
}

function Donut({ slices, total }: { slices: Row[]; total: number }) {
  const r = 78
  const c = 2 * Math.PI * r
  const label = slices.map((s) => `${s.name} ${formatPrice(s.spent)}`).join('，')
  if (total === 0) {
    return (
      <svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label="這個月沒有填價格">
        <circle cx="110" cy="110" r={r} fill="none" stroke="#E4E1D9" strokeWidth="34" />
      </svg>
    )
  }
  const gap = slices.length > 1 ? 2 : 0
  const lens = slices.map((s) => (c * s.spent) / total)
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label={`各店花費：${label}`}>
      {slices.map((s, i) => (
        <circle
          key={i}
          cx="110"
          cy="110"
          r={r}
          fill="none"
          stroke={s.color}
          strokeWidth="34"
          strokeDasharray={`${Math.max(lens[i] - gap, 0)} ${c - lens[i] + gap}`}
          strokeDashoffset={-starts[i]}
          transform="rotate(-90 110 110)"
        />
      ))}
    </svg>
  )
}
