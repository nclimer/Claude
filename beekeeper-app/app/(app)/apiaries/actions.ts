'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function createApiary(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const name = String(formData.get('name') ?? '').trim()
  const location = String(formData.get('location') ?? '').trim()
  if (!name) throw new Error('Name is required')

  const { data, error } = await supabase
    .from('apiaries')
    .insert({ name, location: location || null, user_id: user.id })
    .select('id')
    .single()

  if (error) throw new Error(error.message)

  revalidatePath('/apiaries')
  redirect(`/apiaries/${data.id}`)
}
