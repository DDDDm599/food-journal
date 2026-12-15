import { useMemo, useState } from 'react'
import { useJournal, type JournalRecord } from '../hooks/useJournal'
import { RecordCard } from '../components/RecordCard'
import { TabBar } from '../components/TabBar'
import { IconNext, IconPrev } from '../components/Icons'
import { formatShort, monthKey, monthLabel, shiftMonth, todayLocal } from '../utils/date'
import { formatScore, scoreTone } from '../utils/score'

const WEEK = ['日', '一', '二', '三', '四', '五', '六']
const STATE_KEY = 'calendar-state'

function loadState(): { month: string; selected: string | null } {
  try {
    const s = JSON.parse(sessionStorage.getItem(STATE_KEY) ?? '')
    if (typeof s.month === 'string') return s
  } catch {
    // 沒有存過就用今天
  }
  const today = todayLocal()
  return { month: monthKey(today), selected: today }
}

export default function CalendarPage() {
  const journal = useJournal()
  const today = todayLocal()
  const [state, setState] = useState(loadState)
  const [openId, setOpenId] = useState<string | null>(null)
  const { month, selected } = state

  function update(next: { month: string; selected: string | null }) {
    setState(next)
    setOpenId(null)
    sessionStorage.setItem(STATE_KEY, JSON.stringify(next))
  }

  const byDay = useMemo(() => {
    const map = new Map<string, JournalRecord[]>()
    for (const r of journal?.records ?? []) {
      if (monthKey(r.visit.date) !== month) continue
      const list = map.get(r.visit.date)
      if (list) list.push(r)
      else map.set(r.visit.date, [r])
    }
    return map
  }, [journal, month])

  const monthCount = [...byDay.values()].reduce((n, l) => n + l.length, 0)
  const [y, m] = month.split('-').map(Number)
  const firstWeekday = new Date(y, m - 1, 1).getDay()
  const days = new Date(y, m, 0).getDate()
  const dayRecords = selected ? byDay.get(selected) ?? [] : []

  return (
    <div className="tab-page">
      <header className="month-header">
        <button type="button" className="icon-btn" aria-label="上個月" onClick={() => update({ month: shiftMonth(month, -1), selected: null })}>
          <IconPrev />
        </button>
        <h1>{monthLabel(month)}</h1>
        <button type="button" className="icon-btn" aria-label="下個月" onClick={() => update({ month: shiftMonth(month, 1), selected: null })}>
          <IconNext />
        </button>
      </header>
      <p className="month-sub">{monthCount > 0 ? `本月 ${monthCount} 筆紀錄` : '本月沒有紀錄'}</p>

      <div className="cal-grid" role="grid" aria-label={monthLabel(month)}>
        {WEEK.map((w) => <span key={w} className="cal-weekday">{w}</span>)}
        {Array.from({ length: firstWeekday }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1
          const key = `${month}-${String(d).padStart(2, '0')}`
          const list = byDay.get(key)
          const avg = list ? list.reduce((s, r) => s + r.visit.overall_rating, 0) / list.length : 0
          const cls = ['cal-day', key === selected && 'selected', key === today && 'today'].filter(Boolean).join(' ')
          return (
            <button
              key={key}
              type="button"
              className={cls}
              aria-pressed={key === selected}
              aria-label={`${m} 月 ${d} 日${list ? `，${list.length} 筆，平均 ${formatScore(avg)} 分` : ''}${key === today ? '，今天' : ''}`}
              onClick={() => update({ month, selected: key })}
            >
              <span className="cal-num">{d}</span>
              {list ? <span className={`cal-chip ${scoreTone(avg)}`}>{formatScore(avg)}</span> : <span className="cal-chip-space" />}
            </button>
          )
        })}
      </div>

      <div className="tab-scroll day-records">
        {!selected ? (
          <p className="muted small day-hint">點選日期查看當天的紀錄</p>
        ) : (
          <>
            <h2 className="section-label">
              {formatShort(selected)}
              {dayRecords.length > 0 ? ` · ${dayRecords.length} 筆紀錄` : ' · 沒有紀錄'}
            </h2>
            {dayRecords.map((r) => (
              <RecordCard
                key={r.visit.id}
                record={r}
                title={r.place.name}
                showIcon
                expanded={openId === r.visit.id}
                onToggle={() => setOpenId(openId === r.visit.id ? null : r.visit.id)}
              />
            ))}
          </>
        )}
      </div>
      <TabBar />
    </div>
  )
}
