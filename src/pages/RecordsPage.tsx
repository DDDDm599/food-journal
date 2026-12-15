import { useDeferredValue, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useJournal, type Journal, type JournalRecord, type PlaceSummary } from '../hooks/useJournal'
import { ScoreBadge, ScoreText } from '../components/ScoreBadge'
import { Highlight } from '../components/Highlight'
import { FoodIconView } from '../components/FoodIconView'
import { IconClose, IconPlus, IconSearch } from '../components/Icons'
import { TabBar } from '../components/TabBar'
import { formatMonthDay, formatShort, monthKey, monthLabel } from '../utils/date'
import { formatPrice } from '../utils/score'
import { matches } from '../utils/text'

const SEARCH_KEY = 'records-search'

interface Hit {
  summary: PlaceSummary
  quotes: Map<string, string> // visitId → 符合的評論
}

// 店名、菜名、評論只要有一個符合就算；結果以店為單位
function search(journal: Journal, q: string): Hit[] {
  const hits: Hit[] = []
  for (const summary of journal.byPlace.values()) {
    let hit = matches(summary.place.name, q)
    const quotes = new Map<string, string>()
    for (const r of summary.records) {
      if (r.dishes.some((d) => matches(d.dish_name, q))) hit = true
      const comment = [r.visit.comment, ...r.dishes.map((d) => d.comment)].find((c) => c && matches(c, q))
      if (comment) {
        hit = true
        quotes.set(r.visit.id, comment)
      }
    }
    if (hit) hits.push({ summary, quotes })
  }
  // 最近去過的店排前面（records 已經是新 → 舊）
  return hits.sort((a, b) => (a.summary.records[0].visit.date < b.summary.records[0].visit.date ? 1 : -1))
}

export default function RecordsPage() {
  const journal = useJournal()
  const navigate = useNavigate()
  // 搜尋字留在這次開啟期間，從店家頁返回時還在
  const [text, setText] = useState(() => sessionStorage.getItem(SEARCH_KEY) ?? '')
  const [composing, setComposing] = useState(false)
  const [committed, setCommitted] = useState(text)
  // 注音／倉頡選字中不搜尋，選好字才更新；搜尋本身延後一點點算，打字不會卡
  const query = useDeferredValue(composing ? committed : text).trim()

  function update(v: string, isComposing: boolean) {
    setText(v)
    if (!isComposing) {
      setCommitted(v)
      sessionStorage.setItem(SEARCH_KEY, v)
    }
  }

  const hits = useMemo(() => (journal && query ? search(journal, query) : []), [journal, query])

  return (
    <div className="tab-page">
      <div className="search-row">
        <label className="search-box">
          <IconSearch />
          <input
            type="search"
            value={text}
            placeholder="搜尋店名、菜名、評論"
            aria-label="搜尋記錄"
            enterKeyHint="search"
            onChange={(e) => update(e.target.value, composing || (e.nativeEvent as InputEvent).isComposing === true)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={(e) => {
              setComposing(false)
              update(e.currentTarget.value, false)
            }}
          />
          {text && (
            <button type="button" className="search-clear" aria-label="清除搜尋" onClick={() => update('', false)}>
              <IconClose />
            </button>
          )}
        </label>
        <Link
          // 搜尋欄有字時，直接當成店名帶進新增頁
          to={text.trim() ? `/record/new?name=${encodeURIComponent(text.trim())}` : '/record/new'}
          className="btn-primary add-btn"
        ><IconPlus />新增紀錄</Link>
      </div>

      <div className="tab-scroll">
        {!journal ? null : query ? (
          <SearchResults hits={hits} query={query} onOpen={(id) => navigate(`/place/${id}`)} />
        ) : journal.records.length === 0 ? (
          <div className="empty">
            <p>還沒有任何紀錄</p>
            <p className="muted small">按右上角「新增紀錄」記下第一餐</p>
          </div>
        ) : (
          <RecordList records={journal.records} onOpen={(r) => navigate(`/place/${r.place.id}?open=${r.visit.id}`)} />
        )}
      </div>
      <TabBar />
    </div>
  )
}

function RecordList({ records, onOpen }: { records: JournalRecord[]; onOpen: (r: JournalRecord) => void }) {
  const groups: { key: string; items: JournalRecord[] }[] = []
  for (const r of records) {
    const key = monthKey(r.visit.date)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.items.push(r)
    else groups.push({ key, items: [r] })
  }
  return (
    <>
      {groups.map((g) => (
        <section key={g.key}>
          <h2 className="section-label">{monthLabel(g.key)}</h2>
          {g.items.map((r) => (
            <button key={r.visit.id} type="button" className="list-row" onClick={() => onOpen(r)}>
              <ScoreBadge score={r.visit.overall_rating} />
              <span className="list-row-main">
                <span className="list-row-title"><FoodIconView name={r.place.icon} />{r.place.name}</span>
                <span className="list-row-sub">
                  {formatShort(r.visit.date)}
                  {r.dishes.length > 0 && ` · ${r.dishes.length} 道菜`}
                </span>
              </span>
              {r.total !== null && <span className="list-row-price">{formatPrice(r.total)}</span>}
            </button>
          ))}
        </section>
      ))}
    </>
  )
}

const SHOW_RECENT = 3

function SearchResults({ hits, query, onOpen }: { hits: Hit[]; query: string; onOpen: (placeId: string) => void }) {
  if (hits.length === 0) {
    return (
      <div className="empty">
        <p>找不到「{query}」</p>
        <p className="muted small">店名、菜名、評論裡都沒有這幾個字</p>
      </div>
    )
  }
  return (
    <>
      <p className="result-count">找到 {hits.length} 間店</p>
      {hits.map(({ summary, quotes }) => {
        const { place, records, average } = summary
        return (
          <button key={place.id} type="button" className="store-hit" onClick={() => onOpen(place.id)}>
            <span className="store-hit-head">
              <ScoreBadge score={average} />
              <span className="list-row-main">
                <span className="store-hit-name"><FoodIconView name={place.icon} /><Highlight text={place.name} query={query} /></span>
                <span className="list-row-sub">平均 {average.toFixed(1)} 分 · 共 {records.length} 筆記錄</span>
              </span>
            </span>
            <span className="store-hit-records">
              {records.slice(0, SHOW_RECENT).map((r) => {
                const quote = quotes.get(r.visit.id)
                return (
                  <span key={r.visit.id} className="mini-record">
                    <span className="mini-record-date">{formatMonthDay(r.visit.date)}</span>
                    <span className="mini-record-main">
                      <span className="mini-record-dishes">
                        <Highlight text={r.dishes.map((d) => d.dish_name).join('、') || '—'} query={query} />
                      </span>
                      {quote && <span className="mini-record-quote">「<Highlight text={quote} query={query} />」</span>}
                    </span>
                    <ScoreText score={r.visit.overall_rating} />
                    <span className="mini-record-price">{r.total !== null ? formatPrice(r.total) : ''}</span>
                  </span>
                )
              })}
            </span>
            {records.length > SHOW_RECENT && <span className="store-hit-more">查看全部 {records.length} 筆 ›</span>}
          </button>
        )
      })}
    </>
  )
}
