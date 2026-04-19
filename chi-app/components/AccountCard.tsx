import Link from 'next/link'
import { AccountWithLatestPulse, CHI_DIMENSIONS, riskBg, scoreToRisk } from '@/types'
import { formatWeek } from '@/lib/utils'
import { TrendingDown, TrendingUp, Minus, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AccountCardProps {
  data: AccountWithLatestPulse
  href: string
}

export default function AccountCard({ data, href }: AccountCardProps) {
  const { account, latest_summary, trend, risk_level } = data

  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus
  const trendColor = trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-gray-500'

  return (
    <Link href={href} className="block group">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-semibold text-white group-hover:text-indigo-400 transition-colors">
              {account.name}
            </h3>
            {latest_summary ? (
              <p className="text-gray-500 text-xs mt-0.5">
                Week of {formatWeek(latest_summary.week_of)} · {latest_summary.pulse_count} response{latest_summary.pulse_count !== 1 ? 's' : ''}
              </p>
            ) : (
              <p className="text-gray-600 text-xs mt-0.5">No pulses yet</p>
            )}
          </div>

          {latest_summary ? (
            <div className="flex items-center gap-2">
              <TrendIcon size={16} className={trendColor} />
              <span className={cn('inline-flex items-center rounded-md border text-xs font-medium px-2 py-0.5', riskBg(risk_level))}>
                {latest_summary.avg_overall.toFixed(1)}
              </span>
            </div>
          ) : (
            <span className="text-gray-600 text-xs">—</span>
          )}
        </div>

        {latest_summary ? (
          <div className="grid grid-cols-6 gap-1">
            {CHI_DIMENSIONS.map(dim => {
              const score = latest_summary[`avg_${dim.key.replace('_score', '')}` as keyof typeof latest_summary] as number
              const risk = scoreToRisk(score)
              return (
                <div key={dim.key} className="text-center">
                  <div
                    className="h-1 rounded-full mb-1"
                    style={{ backgroundColor: dim.color, opacity: score / 10 + 0.2 }}
                  />
                  <span className="text-xs tabular-nums" style={{ color: dim.color }}>
                    {score.toFixed(0)}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-gray-600 text-xs">
            <AlertTriangle size={12} />
            <span>Submit the first pulse for this account</span>
          </div>
        )}

        {latest_summary?.ai_summary && (
          <p className="mt-3 text-gray-500 text-xs line-clamp-2 border-t border-gray-800 pt-3">
            {latest_summary.ai_summary}
          </p>
        )}
      </div>
    </Link>
  )
}
