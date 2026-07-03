'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { Priority } from '@/types'

export async function addTask(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const title = formData.get('title') as string
  const description = formData.get('description') as string ?? ''
  const priority = (formData.get('priority') as Priority) ?? 'medium'
  const due_date = (formData.get('due_date') as string) || null

  await supabase.from('tasks').insert({
    user_id: user.id,
    title: title.trim(),
    description: description.trim(),
    priority,
    due_date: due_date || null,
  })

  revalidatePath('/tasks')
}

export async function toggleTask(id: string, completed: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase
    .from('tasks')
    .update({ completed_at: completed ? null : new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/tasks')
}

export async function deleteTask(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase.from('tasks').delete().eq('id', id).eq('user_id', user.id)

  revalidatePath('/tasks')
}

export async function updateTaskTitle(id: string, title: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase
    .from('tasks')
    .update({ title: title.trim() })
    .eq('id', id)
    .eq('user_id', user.id)

  revalidatePath('/tasks')
}
