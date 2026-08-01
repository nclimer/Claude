'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { HiveStatus, TaskType } from '@/types'

function optionalString(formData: FormData, key: string): string | null {
  const value = String(formData.get(key) ?? '').trim()
  return value || null
}

export async function addInspection(hiveId: string, formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const mite = optionalString(formData, 'mite_count')

  const { error } = await supabase.from('inspections').insert({
    hive_id: hiveId,
    user_id: user.id,
    inspected_at: String(formData.get('inspected_at') || new Date().toISOString().slice(0, 10)),
    queen_seen: formData.get('queen_seen') === 'on',
    eggs_seen: formData.get('eggs_seen') === 'on',
    brood_pattern: optionalString(formData, 'brood_pattern'),
    temperament: optionalString(formData, 'temperament'),
    stores: optionalString(formData, 'stores'),
    mite_count: mite ? Number(mite) : null,
    treatment: optionalString(formData, 'treatment'),
    weather: optionalString(formData, 'weather'),
    notes: optionalString(formData, 'notes'),
  })

  if (error) throw new Error(error.message)

  revalidatePath(`/hives/${hiveId}`)
  revalidatePath('/dashboard')
}

export async function addTask(hiveId: string, formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const title = String(formData.get('title') ?? '').trim()
  if (!title) throw new Error('Title is required')

  const { error } = await supabase.from('tasks').insert({
    hive_id: hiveId,
    user_id: user.id,
    title,
    task_type: (optionalString(formData, 'task_type') ?? 'other') as TaskType,
    due_date: optionalString(formData, 'due_date'),
  })

  if (error) throw new Error(error.message)

  revalidatePath(`/hives/${hiveId}`)
  revalidatePath('/dashboard')
}

export async function toggleTask(hiveId: string, taskId: string, done: boolean) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('tasks')
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq('id', taskId)

  if (error) throw new Error(error.message)

  revalidatePath(`/hives/${hiveId}`)
  revalidatePath('/dashboard')
}

export async function updateHiveStatus(hiveId: string, formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const status = String(formData.get('status') ?? '') as HiveStatus

  const { error } = await supabase.from('hives').update({ status }).eq('id', hiveId)
  if (error) throw new Error(error.message)

  revalidatePath(`/hives/${hiveId}`)
  revalidatePath('/dashboard')
}
