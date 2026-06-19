'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function archiveRaceAction(raceId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase.from('races') as any)
    .update({ status: 'archived', archived_at: new Date().toISOString() })
    .eq('id', raceId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  return {}
}

export async function unarchiveRaceAction(raceId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase.from('races') as any)
    .update({ status: 'active', archived_at: null })
    .eq('id', raceId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  revalidatePath('/races/archived')
  return {}
}

export async function deleteRaceAction(raceId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  // Delete GPX from storage first (soft failure — don't block on missing file)
  const storagePath = `${user.id}/${raceId}.gpx`
  await supabase.storage.from('gpx-files').remove([storagePath])

  const { error } = await supabase
    .from('races')
    .delete()
    .eq('id', raceId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  redirect('/dashboard')
}
