import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { CHI_DIMENSIONS } from '@/types'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { account_id, week_of } = await req.json()

  if (!account_id || !week_of) {
    return NextResponse.json({ error: 'Missing account_id or week_of' }, { status: 400 })
  }

  const supabase = await createClient()

  // Fetch all pulses for this account/week
  const { data: pulses, error: pulseError } = await supabase
    .from('pulses')
    .select('*')
    .eq('account_id', account_id)
    .eq('week_of', week_of)

  if (pulseError || !pulses || pulses.length === 0) {
    return NextResponse.json({ error: 'No pulses found' }, { status: 404 })
  }

  // Compute averages
  const count = pulses.length
  const avgs = {
    avg_relationship: pulses.reduce((s, p) => s + p.relationship_score, 0) / count,
    avg_strategic: pulses.reduce((s, p) => s + p.strategic_score, 0) / count,
    avg_delivery: pulses.reduce((s, p) => s + p.delivery_score, 0) / count,
    avg_creative: pulses.reduce((s, p) => s + p.creative_score, 0) / count,
    avg_team: pulses.reduce((s, p) => s + p.team_score, 0) / count,
    avg_value: pulses.reduce((s, p) => s + p.value_score, 0) / count,
  }
  const avg_overall = Object.values(avgs).reduce((a, b) => a + b, 0) / 6

  // Build prompt for Claude
  const openPulses = pulses
    .filter(p => p.open_pulse?.trim())
    .map(p => `- "${p.open_pulse.trim()}"`)
    .join('\n')

  const scoreLines = CHI_DIMENSIONS.map(dim => {
    const key = `avg_${dim.key.replace('_score', '')}` as keyof typeof avgs
    return `${dim.label} (${dim.subtitle}): ${avgs[key].toFixed(1)}/10`
  }).join('\n')

  const prompt = `You are an account health analyst at a creative agency. Analyze the following weekly pulse data for a client account and provide a concise, honest assessment.

SCORES (${count} response${count !== 1 ? 's' : ''}):
${scoreLines}
Overall: ${avg_overall.toFixed(1)}/10

OPEN PULSE RESPONSES:
${openPulses || '(No open pulse responses this week)'}

Write a 2-3 sentence summary that:
1. Identifies the most important signal (good or bad) from this week
2. Notes any patterns or tensions across the scores and open responses
3. Flags anything leadership should pay attention to

Be direct and honest. Do not sugarcoat. Use plain language, not agency jargon.
Also classify the overall sentiment as one of: positive, neutral, concerning, or critical.

Respond in JSON format:
{
  "summary": "...",
  "sentiment": "positive|neutral|concerning|critical"
}`

  let ai_summary = ''
  let sentiment: 'positive' | 'neutral' | 'concerning' | 'critical' = 'neutral'

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 400,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : ''
    const parsed = JSON.parse(text)
    ai_summary = parsed.summary ?? ''
    sentiment = parsed.sentiment ?? 'neutral'
  } catch {
    ai_summary = `${count} pulse${count !== 1 ? 's' : ''} submitted. Overall score: ${avg_overall.toFixed(1)}/10.`
    sentiment = avg_overall >= 7.5 ? 'positive' : avg_overall >= 6 ? 'neutral' : avg_overall >= 4.5 ? 'concerning' : 'critical'
  }

  // Upsert summary
  const { error: upsertError } = await supabase
    .from('pulse_summaries')
    .upsert({
      account_id,
      week_of,
      ai_summary,
      sentiment,
      ...avgs,
      avg_overall: parseFloat(avg_overall.toFixed(2)),
      pulse_count: count,
    }, { onConflict: 'account_id,week_of' })

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, avg_overall, sentiment })
}
