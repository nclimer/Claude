export type HiveStatus = 'active' | 'dead' | 'swarmed' | 'sold' | 'combined'
export type BroodPattern = 'solid' | 'spotty' | 'none'
export type Temperament = 'calm' | 'normal' | 'aggressive'
export type Stores = 'low' | 'moderate' | 'full'
export type TaskType = 'inspection' | 'treatment' | 'feeding' | 'equipment' | 'other'

export interface Apiary {
  id: string
  user_id: string
  name: string
  location: string | null
  notes: string | null
  created_at: string
}

export interface Hive {
  id: string
  apiary_id: string
  user_id: string
  name: string
  queen_color: string | null
  queen_year: number | null
  source: string | null
  status: HiveStatus
  notes: string | null
  created_at: string
}

export interface Inspection {
  id: string
  hive_id: string
  user_id: string
  inspected_at: string
  queen_seen: boolean | null
  eggs_seen: boolean | null
  brood_pattern: BroodPattern | null
  temperament: Temperament | null
  stores: Stores | null
  mite_count: number | null
  treatment: string | null
  weather: string | null
  notes: string | null
  created_at: string
}

export interface Task {
  id: string
  hive_id: string
  user_id: string
  title: string
  task_type: TaskType
  due_date: string | null
  done: boolean
  done_at: string | null
  notes: string | null
  created_at: string
}
