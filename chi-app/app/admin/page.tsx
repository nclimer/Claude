export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import AccountCard from '@/components/AccountCard'
import { AccountWithLatestPulse, PulseSummary, scoreToRisk } from '@/types'

export default async function AdminPage() {
  const supabase = await createClient()

  const { data: accounts } = await supabase
    .from('accounts')
    .select('*')
    .order('name')

  const { data: summaries } = await supabase
    .from('pulse_summaries')
    .select('*')
    .order('week_of', { ascending: false })

  const latestByAccount = new Map<string, PulseSummary>()
  const prevByAccount = new Map<string, PulseSummary>()

  summaries?.forEach(s => {
    if (!latestByAccount.has(s.account_id)) {
      latestByAccount.set(s.account_id, s as PulseSummary)
    } else if (!prevByAccount.has(s.account_id)) {
      prevByAccount.set(s.account_id, s as PulseSummary)
    }
  })

  const accountsData: AccountWithLatestPulse[] = (accounts ?? []).map(account => {
    const latest = latestByAccount.get(account.id) ?? null
    const prev = prevByAccount.get(account.id) ?? null

    let trend: AccountWithLatestPulse['trend'] = 'no_data'
    if (latest && prev) {
      const diff = latest.avg_overall - prev.avg_overall
      trend = diff > 0.3 ? 'up' : diff < -0.3 ? 'down' : 'stable'
    } else if (latest) {
      trend = 'stable'
    }

    const risk_level = latest ? scoreToRisk(latest.avg_overall) : 'no_data'
    return { account, latest_summary: latest, trend, risk_level }
  })

  // Sort: critical first, then high, then by score ascending
  const riskOrder = { critical: 0, high: 1, medium: 2, low: 3, no_data: 4 }
  const sorted = [...accountsData].sort((a, b) => {
    const ra = riskOrder[a.risk_level as keyof typeof riskOrder]
    const rb = riskOrder[b.risk_level as keyof typeof riskOrder]
    if (ra !== rb) return ra - rb
    const sa = a.latest_summary?.avg_overall ?? 99
    const sb = b.latest_summary?.avg_overall ?? 99
    return sa - sb
  })

  const critical = sorted.filter(a => a.risk_level === 'critical')
  const atRisk = sorted.filter(a => a.risk_level === 'high')
  const watching = sorted.filter(a => a.risk_level === 'medium')
  const healthy = sorted.filter(a => a.risk_level === 'low')
  const noData = sorted.filter(a => a.risk_level === 'no_data')

  function Section({ title, items, color }: { title: string; items: AccountWithLatestPulse[]; color: string }) {
    if (items.length === 0) return null
    return (
      <div className="mb-8">
        <h2 className={`text-sm font-semibold mb-3 ${color}`}>{title} · {items.length}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(data => (
            <AccountCard key={data.account.id} data={data} href={`/dashboard/${data.account.id}`} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">All Accounts</h1>
        <p className="text-gray-500 text-sm mt-1">
          {accounts?.length ?? 0} accounts · sorted by risk
        </p>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {[
          { label: 'Critical', count: critical.length, color: 'border-red-800 bg-red-950/30 text-red-400' },
          { label: 'At Risk', count: atRisk.length, color: 'border-orange-800 bg-orange-950/30 text-orange-400' },
          { label: 'Watch', count: watching.length, color: 'border-amber-800 bg-amber-950/30 text-amber-400' },
          { label: 'Healthy', count: healthy.length, color: 'border-emerald-800 bg-emerald-950/30 text-emerald-400' },
        ].map(({ label, count, color }) => (
          <div key={label} className={`rounded-xl border px-4 py-3 ${color}`}>
            <div className="text-2xl font-bold">{count}</div>
            <div className="text-xs opacity-70 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      <Section title="Critical" items={critical} color="text-red-400" />
      <Section title="At Risk" items={atRisk} color="text-orange-400" />
      <Section title="Watch" items={watching} color="text-amber-400" />
      <Section title="Healthy" items={healthy} color="text-emerald-400" />
      <Section title="No Data" items={noData} color="text-gray-500" />
    </div>
  )
}
