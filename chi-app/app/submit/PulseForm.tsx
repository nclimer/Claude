'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { CHI_DIMENSIONS, ScoreKey } from '@/types'
import { formatWeek } from '@/lib/utils'
import { CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Account {
  id: string
  name: string
  submitted: boolean
}

interface PulseFormProps {
  accounts: Account[]
  weekOf: string
}

type Scores = Record<ScoreKey, number>

const defaultScores: Scores = {
  relationship_score: 7,
  strategic_score: 7,
  delivery_score: 7,
  creative_score: 7,
  team_score: 7,
  value_score: 7,
}

export default function PulseForm({ accounts, weekOf }: PulseFormProps) {
  const router = useRouter()
  const supabase = createClient()

  const unsubmitted = accounts.filter(a => !a.submitted)
  const [selectedAccountId, setSelectedAccountId] = useState(unsubmitted[0]?.id ?? accounts[0]?.id ?? '')
  const [scores, setScores] = useState<Scores>(defaultScores)
  const [openPulse, setOpenPulse] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const selectedAccount = accounts.find(a => a.id === selectedAccountId)
  const overall = Object.values(scores).reduce((a, b) => a + b, 0) / 6

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedAccountId) return
    setSubmitting(true)
    setError('')

    const { error } = await supabase.from('pulses').upsert({
      account_id: selectedAccountId,
      week_of: weekOf,
      ...scores,
      open_pulse: openPulse,
    }, { onConflict: 'account_id,user_id,week_of' })

    if (error) {
      setError(error.message)
      setSubmitting(false)
      return
    }

    // Trigger AI summary generation
    fetch('/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account_id: selectedAccountId, week_of: weekOf }),
    }).catch(() => {})

    setSubmitted(true)
    setSubmitting(false)
  }

  function handleAnother() {
    const next = unsubmitted.find(a => a.id !== selectedAccountId && !accounts.find(ac => ac.id === a.id)?.submitted)
    setSelectedAccountId(next?.id ?? unsubmitted[0]?.id ?? '')
    setScores(defaultScores)
    setOpenPulse('')
    setSubmitted(false)
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <CheckCircle2 size={48} className="text-emerald-500 mb-4" />
        <h2 className="text-xl font-semibold text-white mb-2">Pulse submitted</h2>
        <p className="text-gray-500 text-sm mb-6">
          {selectedAccount?.name} · Week of {formatWeek(weekOf)}
        </p>
        <div className="flex gap-3">
          {unsubmitted.filter(a => a.id !== selectedAccountId).length > 0 && (
            <button
              onClick={handleAnother}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Submit another account
            </button>
          )}
          <button
            onClick={() => router.push('/dashboard')}
            className="bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Back to dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">Weekly Pulse</h1>
        <p className="text-gray-500 text-sm mt-1">Week of {formatWeek(weekOf)} · ~3 minutes</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Account selector */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Account</label>
          <div className="flex flex-wrap gap-2">
            {accounts.map(account => (
              <button
                key={account.id}
                type="button"
                onClick={() => setSelectedAccountId(account.id)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                  selectedAccountId === account.id
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : account.submitted
                    ? 'bg-gray-900 border-gray-700 text-gray-500 line-through'
                    : 'bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-700'
                )}
              >
                {account.name}
                {account.submitted && ' ✓'}
              </button>
            ))}
          </div>
        </div>

        {/* Score sliders */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-gray-400">Six Dimensions</h2>
            <span className="text-sm font-semibold text-white">Overall: {overall.toFixed(1)}</span>
          </div>

          {CHI_DIMENSIONS.map(dim => (
            <div key={dim.key}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-sm font-medium text-white">{dim.label}</span>
                  <span className="text-gray-600 text-xs ml-2">{dim.subtitle}</span>
                </div>
                <span className="text-lg font-bold tabular-nums" style={{ color: dim.color }}>
                  {scores[dim.key]}
                </span>
              </div>
              <p className="text-gray-600 text-xs mb-3">{dim.description}</p>
              <div className="relative">
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={scores[dim.key]}
                  onChange={e => setScores(prev => ({ ...prev, [dim.key]: parseInt(e.target.value) }))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <div className="flex justify-between text-gray-700 text-xs mt-1 select-none">
                  <span>1 Critical</span>
                  <span>5 Neutral</span>
                  <span>10 Excellent</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Open pulse */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">
            Open Pulse
          </label>
          <p className="text-gray-600 text-xs mb-2">
            What are you seeing, feeling, sensing? What&apos;s working, what&apos;s off, what might be emerging?
          </p>
          <textarea
            value={openPulse}
            onChange={e => setOpenPulse(e.target.value)}
            rows={5}
            className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
            placeholder="Be honest. The truth lives in the comments."
          />
        </div>

        {error && (
          <p className="text-red-400 text-sm bg-red-950/50 border border-red-900 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !selectedAccountId}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 rounded-lg text-sm transition-colors"
        >
          {submitting ? 'Submitting…' : 'Submit Pulse'}
        </button>
      </form>
    </div>
  )
}
