// 搜尋用的文字正規化：忽略大小寫、空白，「臺」「台」視為相同
export function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, '').replaceAll('臺', '台')
}

export function matches(text: string, query: string): boolean {
  const q = normalize(query)
  return q.length > 0 && normalize(text).includes(q)
}

// 標出所有符合的地方（不只第一個），畫面上標色用
export function highlightAll(text: string, query: string): { text: string; hit: boolean }[] {
  const q = query.trim().replaceAll('臺', '台').toLowerCase()
  if (!q) return [{ text, hit: false }]
  const n = text.replaceAll('臺', '台').toLowerCase()
  const out: { text: string; hit: boolean }[] = []
  let from = 0
  for (;;) {
    const i = n.indexOf(q, from)
    if (i < 0) break
    if (i > from) out.push({ text: text.slice(from, i), hit: false })
    out.push({ text: text.slice(i, i + q.length), hit: true })
    from = i + q.length
  }
  if (from < text.length) out.push({ text: text.slice(from), hit: false })
  return out
}
