import { highlightAll } from '../utils/text'

export function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightAll(text, query).map((p, i) => (p.hit ? <b key={i} className="hit">{p.text}</b> : <span key={i}>{p.text}</span>))}
    </>
  )
}
