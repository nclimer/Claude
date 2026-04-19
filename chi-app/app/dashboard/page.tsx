export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AccountCard from '@/components/AccountCard'
import { AccountWithLatestPulse, PulseSummary, scoreToRisk } from '@/types'
import Link from 'next/link'
import { PlusCircle } from 'lucide-react'
import { getCurrentWeekMonday } from '@/lib/utils'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const currentWeek = getCurrentWeekMonday()

  // Get accounts for this user
  const { data: userAccounts } = await supabase
    .from('user_accounts')
    .select('account_id, account:accounts(id, name, created_at)')
    .eq('user_id', user.id)

  if (!userAccounts || userAccounts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="text-gray-600 text-4xl mb-4">📋</div>
        <h2 className="text-xl font-semibold text-white mb-2">No accounts yet</h2>
        <p className="text-gray-500 text-sm max-w-xs">
          Ask your admin to assign you to client accounts so you can start submitting pulses.
        </p>
      </div>
    )
  }

  const accountIds = userAccounts.map(ua => ua.account_id)

  // Get latest summaries for each account
  const { data: summaries } = await supabase
    .from('pulse_summaries')
    .select('*')
    .in('account_id', accountIds)
    .order('week_of', { ascending: false })

  // Get previous week summaries for trend
  const latestByAccount = new Map<string, PulseSummary>()
  const prevByAccount = new Map<string, PulseSummary>()

  summaries?.forEach(s => {
    if (!latestByAccount.has(s.account_id)) {
      latestByAccount.set(s.account_id, s as PulseSummary)
    } else if (!prevByAccount.has(s.account_id)) {
      prevByAccount.set(s.account_id, s as PulseSummary)
    }
  })

  // Check which accounts user has already submitted this week
  const { data: thisWeekPulses } = await supabase
    .from('pulses')
    .select('account_id')
    .eq('user_id', user.id)
    .eq('week_of', currentWeek)

  const submittedThisWeek = new Set(thisWeekPulses?.map(p => p.account_id) ?? [])

  const accountsData: AccountWithLatestPulse[] = userAccounts.map(ua => {
    const account = ua.account as unknown as { id: string; name: string; created_at: string }
    const latest = latestByAccount.get(ua.account_id) ?? null
    const prev = prevByAccount.get(ua.account_id) ?? null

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

  const pendingSubmissions = accountsData.filter(a => !submittedThisWeek.has(a.account.id))

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">My Accounts</h1>
          <p className="text-gray-500 text-sm mt-1">
            {accountsData.length} account{accountsData.length !== 1 ? 's' : ''} assigned
          </p>
        </div>
        <Link
          href="/submit"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <PlusCircle size={16} />
          Submit Pulse
        </Link>
      </div>

      {pendingSubmissions.length > 0 && (
        <div className="mb-6 bg-amber-950/40 border border-amber-800/50 rounded-xl px-4 py-3 flex items-center justify-between">
          <p className="text-amber-400 text-sm">
            <span className="font-semibold">{pendingSubmissions.length} account{pendingSubmissions.length !== 1 ? 's' : ''}</span>
            {' '}still need{pendingSubmissions.length === 1 ? 's' : ''} a pulse this week
          </p>
          <Link href="/submit" className="text-amber-400 hover:text-amber-300 text-sm font-medium transition-colors">
            Submit now →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accountsData.map(data => (
          <div key={data.account.id} className="relative">
            {submittedThisWeek.has(data.account.id) && (
              <span className="absolute -top-2 -right-2 z-10 bg-emerald-600 text-white text-xs font-medium px-2 py-0.5 rounded-full">
                ✓ This week
              </span>
            )}
            <AccountCard
              data={data}
              href={`/dashboard/${data.account.id}`}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
