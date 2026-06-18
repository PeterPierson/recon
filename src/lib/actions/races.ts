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

  const { data: race, error } = await supabase
    .from('races')
    .insert({
      user_id: user.id,
      name,
      race_date: input.raceDate || null,
      location: input.location?.trim() || null,
      distance_km,
      elevation_gain_m,
      discipline: input.discipline || null,
      race_description: input.raceDescription?.trim() || null,
      // source_url + fetch_status: set when the race originates from a failed URL import
      // (user was routed to manual entry after the fetcher couldn't read the page).
      // A successful import sets these in confirmImportAction instead.
      source_url: input.sourceUrl?.trim() || null,
      fetch_status: input.sourceUrl?.trim() ? 'manual' : null,
      manual_entry: true,
    })
    .select('id')
    .single()

  if (error || !race) return { error: error?.message ?? 'Failed to create race.' }

  revalidatePath('/dashboard')
  return { raceId: race.id, userId: user.id }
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
