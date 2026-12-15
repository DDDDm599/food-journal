import { formatScore, scoreTone } from '../utils/score'

export function ScoreBadge({ score, size = 'm' }: { score: number; size?: 's' | 'm' | 'l' }) {
  return (
    <span className={`score-badge ${size} ${scoreTone(score)}`} aria-label={`${formatScore(score)} 分`}>
      {formatScore(score)}
    </span>
  )
}

export function ScoreText({ score }: { score: number }) {
  return <span className={`score-text ${scoreTone(score)}`}>{formatScore(score)}</span>
}
