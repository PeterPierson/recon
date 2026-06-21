'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export interface RaceDayData {
  id: string
  race_id: string
  user_id: string
  bike_id: string | null
  start_time: string | null
  sleep_hours: number | null
  sleep_quality: number | null
  hrv: number | null
  race_weight_kg: number | null
  checked_at: string | null
  created_at: string
}

// Returns the id of the race_day row for this race, or null if none exists yet.
// race_day is not yet in database.types.ts (added in migration 006), so all queries use `as any`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getRaceDayId(supabase: any, raceId: string, userId: string): Promise<string | null> {
  const { data } = await supabase
    .from('race_day')
    .select('id')
    .eq('race_id', raceId)
    .eq('user_id', userId)
    .maybeSingle()
  return (data as { id: string } | null)?.id ?? null
}

// Saves bike selection and race start time.
// Only writes bike_id and start_time — never touches wake-check fields.
export async function upsertRaceDaySetupAction(
  raceId: string,
  formData: FormData,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any
  const bikeId = (formData.get('bike_id') as string)?.trim() || null
  const startTime = (formData.get('start_time') as string)?.trim() || null

  const existingId = await getRaceDayId(db, raceId, user.id)

  let error
  if (existingId) {
    // Partial update — only bike_id and start_time. Wake-check fields are untouched.
    ;({ error } = await db
      .from('race_day')
      .update({ bike_id: bikeId, start_time: startTime })
      .eq('id', existingId)
      .eq('user_id', user.id))
  } else {
    ;({ error } = await db
      .from('race_day')
      .insert({ race_id: raceId, user_id: user.id, bike_id: bikeId, start_time: startTime }))
  }

  if (error) return { error: (error as { message: string }).message }
  revalidatePath(`/races/${raceId}`)
  return {}
}

// Saves wake-check inputs and race-day body weight.
// Only writes sleep_hours, sleep_quality, hrv, race_weight_kg, checked_at — never touches bike/start_time.
export async function upsertWakeCheckAction(
  raceId: string,
  formData: FormData,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any

  const sleepHours = formData.get('sleep_hours') ? parseFloat(formData.get('sleep_hours') as string) : null
  const sleepQuality = formData.get('sleep_quality') ? parseInt(formData.get('sleep_quality') as string, 10) : null
  const hrv = formData.get('hrv') ? parseFloat(formData.get('hrv') as string) : null
  const raceWeightKg = formData.get('race_weight_kg') ? parseFloat(formData.get('race_weight_kg') as string) : null

  if (sleepQuality !== null && (sleepQuality < 1 || sleepQuality > 5)) {
    return { error: 'Sleep quality must be 1–5.' }
  }

  const wakeFields = {
    sleep_hours: sleepHours,
    sleep_quality: sleepQuality,
    hrv,
    race_weight_kg: raceWeightKg,
    checked_at: new Date().toISOString(),
  }

  const existingId = await getRaceDayId(db, raceId, user.id)

  let error
  if (existingId) {
    // Partial update — only wake-check fields. bike_id and start_time are untouched.
    ;({ error } = await db
      .from('race_day')
      .update(wakeFields)
      .eq('id', existingId)
      .eq('user_id', user.id))
  } else {
    ;({ error } = await db
      .from('race_day')
      .insert({ race_id: raceId, user_id: user.id, ...wakeFields }))
  }

  if (error) return { error: (error as { message: string }).message }
  revalidatePath(`/races/${raceId}`)
  return {}
}
