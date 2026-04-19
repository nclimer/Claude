export const dynamic = 'force-dynamic'

import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CHI_DIMENSIONS, PulseSummary, scoreToRisk, riskBg } from '@/types'
import { formatWeek } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft, PlusCircle } from 'lucide-react'
import TrendChart from './TrendChart'
import { cn } from '@/lib/utils'

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ accountId: string }>
}) {
  const { accountId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Verify access
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'leader' || profile?.role === 'admin'

  if (!isAdmin) {
    const { data: access } = await supabase
      .from('user_accounts')
      .select('account_id')
      .eq('user_id', user.id)
      .eq('account_id', accountId)
      .single()
    if (!access) notFound()
  }

  const { data: account } = await supabase
    .from('accounts')
    .select('*')
    .eq('id', accountId)
    .single()

  if (!account) notFound()

  // Get last 12 weeks of summaries
  const { data: summaries } = await supabase
    .from('pulse_summaries')
    .select('*')
    .eq('account_id', accountId)
    .order('week_of', { ascending: true })
    .limit(12)

  const latest = summaries && summaries.length > 0 ? summaries[summaries.length - 1] as PulseSummary : null

  // Get individual pulses for latest week
  const { data: latestPulses } = latest ? await supabase
    .from('pulses')
    .select('*, profile:profiles(full_name, email)')
    .eq('account_id', accountId)
    .eq('week_of', latest.week_of)
    .order('created_at', { ascending: false }) : { data: [] }

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Link href="/dashboard" className="text-gray-500 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold text-white">{account.name}</h1>
          {latest && (
            <p className="text-gray-500 text-sm mt-0.5">
              Latest: week of {formatWeek(latest.week_of)} · {latest.pulse_count} response{latest.pulse_count !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <Link
          href={`/submit?account=${accountId}`}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
        >
          <PlusCircle size={14} />
          Submit Pulse
        </Link>
      </div>

      {!latest ? (
        <div className="text-center py-16">
          <p className="text-gray-500 text-sm">No pulses submitted yet for this account.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overall score + risk */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 col-span-2 md:col-span-1">
              <p className="text-gray-500 text-xs mb-1">Overall Score</p>
              <div className="flex items-end gap-2">
                <span className="text-4xl font-bold text-white tabular-nums">
                  {latest.avg_overall.toFixed(1)}
                </span>
                <span className={cn('mb-1 inline-flex items-center rounded-md border text-xs font-medium px-2 py-0.5', riskBg(scoreToRisk(latest.avg_overall)))}>
                  {scoreToRisk(latest.avg_overall)}
                </span>
              </div>
            </div>

            {CHI_DIMENSIONS.slice(0, 5).map(dim => {
              const avg = latest[`avg_${dim.key.replace('_score', '')}` as keyof PulseSummary] as number
              return (
                <div key={dim.key} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                  <p className="text-gray-500 text-xs mb-1">{dim.label}</p>
                  <span className="text-2xl font-bold tabular-nums" style={{ color: dim.color }}>
                    {avg.toFixed(1)}
                  </span>
                </div>
              )
            })}
          </div>

          {/* AI Summary */}
          {latest.ai_summary && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-5 h-5 rounded bg-indigo-900 flex items-center justify-center">
                  <span className="text-indigo-400 text-xs font-bold">AI</span>
                </div>
                <span className="text-sm font-medium text-gray-400">Pulse Summary</span>
                <span className={cn('ml-auto inline-flex items-center rounded-md border text-xs font-medium px-2 py-0.5', riskBg(latest.sentiment))}>
                  {latest.sentiment}
                </span>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed">{latest.ai_summary}</p>
            </div>
          )}

          {/* Trend chart */}
          {summaries && summaries.length > 1 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Trend (last {summaries.length} weeks)</h3>
              <TrendChart summaries={summaries as PulseSummary[]} />
            </div>
          )}

          {/* Individual responses */}
          {latestPulses && latestPulses.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-medium text-gray-400 mb-4">
                Individual Responses · Week of {formatWeek(latest.week_of)}
              </h3>
              <div className="space-y-4">
                {latestPulses.map((pulse: {
                  id: string
                  relationship_score: number
                  strategic_score: number
                  delivery_score: number
                  creative_score: number
                  team_score: number
                  value_score: number
                  open_pulse: string
                  profile?: { full_name?: string; email: string }
                }) => (
                  <div key={pulse.id} className="border-t border-gray-800 pt-4 first:border-0 first:pt-0">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-gray-300">
                        {pulse.profile?.full_name || pulse.profile?.email || 'Anonymous'}
                      </span>
                      <div className="flex gap-2">
                        {CHI_DIMENSIONS.map(dim => (
                          <span
                            key={dim.key}
                            className="text-xs tabular-nums font-medium"
                            style={{ color: dim.color }}
                            title={dim.label}
                          >
                            {pulse[dim.key as keyof typeof pulse] as number}
                          </span>
                        ))}
                      </div>
                    </div>
                    {pulse.open_pulse && (
                      <p className="text-gray-500 text-sm italic">&ldquo;{pulse.open_pulse}&rdquo;</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
