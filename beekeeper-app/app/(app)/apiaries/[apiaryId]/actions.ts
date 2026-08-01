'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function createHive(apiaryId: string, formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const name = String(formData.get('name') ?? '').trim()
  if (!name) throw new Error('Name is required')
  const queenColor = String(formData.get('queen_color') ?? '').trim()
  const queenYearRaw = String(formData.get('queen_year') ?? '').trim()
  const source = String(formData.get('source') ?? '').trim()

  const { error } = await supabase.from('hives').insert({
    apiary_id: apiaryId,
    user_id: user.id,
    name,
    queen_color: queenColor || null,
    queen_year: queenYearRaw ? Number(queenYearRaw) : null,
    source: source || null,
  })

  if (error) throw new Error(error.message)

  revalidatePath(`/apiaries/${apiaryId}`)
}
