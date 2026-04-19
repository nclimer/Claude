import { scoreToRisk, riskBg } from '@/types'
import { cn } from '@/lib/utils'

interface ScoreBadgeProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

export default function ScoreBadge({ score, size = 'md', showLabel = false }: ScoreBadgeProps) {
  const risk = scoreToRisk(score)
  const label = risk === 'low' ? 'Healthy' : risk === 'medium' ? 'Watch' : risk === 'high' ? 'At Risk' : 'Critical'

  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-sm px-2 py-1',
    lg: 'text-base px-3 py-1.5 font-semibold',
  }

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border font-medium', riskBg(risk), sizeClasses[size])}>
      <span className="tabular-nums">{score.toFixed(1)}</span>
      {showLabel && <span className="opacity-70">· {label}</span>}
    </span>
  )
}
