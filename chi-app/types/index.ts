export type Priority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  user_id: string
  title: string
  description: string
  priority: Priority
  due_date: string | null
  completed_at: string | null
  created_at: string
}

export type Role = 'submitter' | 'leader' | 'admin'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: Role
  created_at: string
}

export interface Account {
  id: string
  name: string
  created_at: string
}

export interface UserAccount {
  user_id: string
  account_id: string
  account: Account
}

export interface Pulse {
  id: string
  account_id: string
  user_id: string
  week_of: string // ISO date string, Monday of the week
  relationship_score: number
  strategic_score: number
  delivery_score: number
  creative_score: number
  team_score: number
  value_score: number
  open_pulse: string
  created_at: string
  profile?: Profile
  account?: Account
}

export interface PulseSummary {
  id: string
  account_id: string
  week_of: string
  ai_summary: string
  sentiment: 'positive' | 'neutral' | 'concerning' | 'critical'
  avg_relationship: number
  avg_strategic: number
  avg_delivery: number
  avg_creative: number
  avg_team: number
  avg_value: number
  avg_overall: number
  pulse_count: number
  created_at: string
}

export interface AccountWithLatestPulse {
  account: Account
  latest_summary: PulseSummary | null
  trend: 'up' | 'down' | 'stable' | 'no_data'
  risk_level: 'low' | 'medium' | 'high' | 'critical' | 'no_data'
}

export const CHI_DIMENSIONS = [
  {
    key: 'relationship_score' as const,
    label: 'Relationship Health',
    subtitle: 'Trust & Access',
    description: 'Strength of stakeholder relationships and access to key conversations',
    color: '#6366f1',
  },
  {
    key: 'strategic_score' as const,
    label: 'Strategic Health',
    subtitle: 'Are We Shaping?',
    description: 'Whether we are actively shaping direction or simply responding',
    color: '#8b5cf6',
  },
  {
    key: 'delivery_score' as const,
    label: 'Delivery Health',
    subtitle: 'Execution Confidence',
    description: 'Team\'s ability to deliver — timelines, dependencies, reactive vs. proactive',
    color: '#06b6d4',
  },
  {
    key: 'creative_score' as const,
    label: 'Creative Health',
    subtitle: 'Quality & Impact',
    description: 'Quality, clarity, and impact of the work we put into the world',
    color: '#10b981',
  },
  {
    key: 'team_score' as const,
    label: 'Team Health',
    subtitle: 'Strength & Alignment',
    description: 'Capacity, alignment, and sustainability of the people doing the work',
    color: '#f59e0b',
  },
  {
    key: 'value_score' as const,
    label: 'Value Health',
    subtitle: 'Perception of Our Role',
    description: 'Whether the client sees us as a strategic partner or a vendor',
    color: '#ef4444',
  },
] as const

export type ScoreKey = typeof CHI_DIMENSIONS[number]['key']

export function scoreToRisk(score: number): 'low' | 'medium' | 'high' | 'critical' {
  if (score >= 7.5) return 'low'
  if (score >= 6) return 'medium'
  if (score >= 4.5) return 'high'
  return 'critical'
}

export function riskColor(risk: string) {
  switch (risk) {
    case 'low': return 'text-emerald-600'
    case 'medium': return 'text-amber-500'
    case 'high': return 'text-orange-500'
    case 'critical': return 'text-red-600'
    default: return 'text-gray-400'
  }
}

export function riskBg(risk: string) {
  switch (risk) {
    case 'low': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'medium': return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'high': return 'bg-orange-50 text-orange-700 border-orange-200'
    case 'critical': return 'bg-red-50 text-red-700 border-red-200'
    default: return 'bg-gray-50 text-gray-400 border-gray-200'
  }
}
