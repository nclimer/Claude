export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PulseForm from './PulseForm'
import { getCurrentWeekMonday } from '@/lib/utils'

export default async function SubmitPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const currentWeek = getCurrentWeekMonday()

  const { data: userAccounts } = await supabase
    .from('user_accounts')
    .select('account_id, account:accounts(id, name)')
    .eq('user_id', user.id)

  if (!userAccounts || userAccounts.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">No accounts assigned yet. Contact your admin.</p>
      </div>
    )
  }

  // Find which accounts already have a pulse this week
  const { data: submitted } = await supabase
    .from('pulses')
    .select('account_id')
    .eq('user_id', user.id)
    .eq('week_of', currentWeek)

  const submittedIds = new Set(submitted?.map(p => p.account_id) ?? [])

  const accounts = userAccounts.map(ua => ({
    id: ua.account_id,
    name: (ua.account as unknown as { id: string; name: string }).name,
    submitted: submittedIds.has(ua.account_id),
  }))

  return <PulseForm accounts={accounts} weekOf={currentWeek} />
}
