'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { parseDistanceToKm, parseElevationToM, type UnitPreference } from '@/lib/units'

export async function createRaceAction(input: {
  name: string
  raceDate: string | null
  location: string | null
  distanceRaw: string
  elevationRaw: string
  discipline: 'mtb' | 'gravel' | null
  raceDescription: string | null
  sourceUrl?: string | null
  lapCount?: number | null
  lapMode?: 'per_lap' | 'total' | null
}): Promise<{ raceId: string; userId: string } | { error: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('unit_preference')
    .eq('id', user.id)
    .single()

  const unitPreference: UnitPreference = (profile?.unit_preference as UnitPreference) || 'imperial'
  const name = input.name.trim()

  if (!name) return { error: 'Race name is required.' }

  const distance_km = parseDistanceToKm(input.distanceRaw, unitPreference)
  const elevation_gain_m = parseElevationToM(input.elevationRaw, unitPreference)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: race, error } = await (supabase.from('races') as any)
    .insert({
      user_id: user.id,
      name,
      race_date: input.raceDate || null,
      location: input.location?.trim() || null,
      distance_km,
      elevation_gain_m,
      discipline: input.discipline || null,
      race_description: input.raceDescription?.trim() || null,
      source_url: input.sourceUrl?.trim() || null,
      fetch_status: input.sourceUrl?.trim() ? 'manual' : null,
      manual_entry: true,
      lap_count: input.lapCount ?? null,
      lap_mode: input.lapMode ?? null,
    })
    .select('id')
    .single()

  if (error || !race) return { error: error?.message ?? 'Failed to create race.' }

  revalidatePath('/dashboard')
  return { raceId: race.id, userId: user.id }
}

export async function updateRaceAction(input: {
  raceId: string
  name: string
  raceDate: string | null
  location: string | null
  distanceRaw: string
  elevationRaw: string
  discipline: 'mtb' | 'gravel' | null
  raceDescription: string | null
  lapCount?: number | null
  lapMode?: 'per_lap' | 'total' | null
}): Promise<{ success: true } | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  // Ownership check
  const { data: existing } = await supabase
    .from('races')
    .select('id')
    .eq('id', input.raceId)
    .eq('user_id', user.id)
    .single()
  if (!existing) return { error: 'Race not found or access denied.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('unit_preference')
    .eq('id', user.id)
    .single()
  const unitPreference: UnitPreference = (profile?.unit_preference as UnitPreference) || 'imperial'

  const name = input.name.trim()
  if (!name) return { error: 'Race name is required.' }

  const distance_km = parseDistanceToKm(input.distanceRaw, unitPreference)
  const elevation_gain_m = parseElevationToM(input.elevationRaw, unitPreference)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase.from('races') as any).update({
    name,
    race_date: input.raceDate || null,
    location: input.location?.trim() || null,
    distance_km,
    elevation_gain_m,
    discipline: input.discipline || null,
    race_description: input.raceDescription?.trim() || null,
    lap_count: input.lapCount ?? null,
    lap_mode: input.lapMode ?? null,
  }).eq('id', input.raceId).eq('user_id', user.id)

  if (error) return { error: error.message }

  revalidatePath(`/races/${input.raceId}`)
  revalidatePath('/dashboard')
  return { success: true }
}

export async function createRace(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Read the user's unit preference to correctly convert inputs
  const { data: profile } = await supabase
    .from('profiles')
    .select('unit_preference')
    .eq('id', user.id)
    .single()

  const unitPreference: UnitPreference = (profile?.unit_preference as UnitPreference) || 'imperial'

  const name = (formData.get('name') as string).trim()
  const raceDate = formData.get('race_date') as string
  const location = (formData.get('location') as string).trim()
  const distanceRaw = formData.get('distance') as string
  const elevationRaw = formData.get('elevation_gain') as string
  const discipline = formData.get('discipline') as 'mtb' | 'gravel' | null

  if (!name) {
    redirect('/races/new?error=Race+name+is+required')
  }

  const distance_km = parseDistanceToKm(distanceRaw, unitPreference)
  const elevation_gain_m = parseElevationToM(elevationRaw, unitPreference)

  const { error } = await supabase.from('races').insert({
    user_id: user.id,
    name,
    race_date: raceDate || null,
    location: location || null,
    distance_km,
    elevation_gain_m,
    discipline: discipline || null,
    manual_entry: true,
  })

  if (error) {
    redirect(`/races/new?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/dashboard')
  redirect('/dashboard')
}
