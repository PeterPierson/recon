'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { parsePressureToKpa, parseWeightToKg, type UnitPreference } from '@/lib/units'

const VALID_TYPES = ['mtb', 'gravel'] as const

function parseBikeForm(formData: FormData): { error: string } | {
  name: string
  type: 'mtb' | 'gravel'
  fork_model: string | null
  shock_model: string | null
  tire_size_front: string | null
  tire_size_rear: string | null
  tire_pressure_front_kpa: number | null
  tire_pressure_rear_kpa: number | null
  weight_kg: number | null
} {
  const name = (formData.get('name') as string)?.trim()
  const type = formData.get('type') as string
  const forkModel = (formData.get('fork_model') as string)?.trim() || null
  const shockModel = (formData.get('shock_model') as string)?.trim() || null
  const tireSizeFront = (formData.get('tire_size_front') as string)?.trim() || null
  const tireSizeRear = (formData.get('tire_size_rear') as string)?.trim() || null
  const pressureFrontRaw = (formData.get('tire_pressure_front') as string)?.trim()
  const pressureRearRaw = (formData.get('tire_pressure_rear') as string)?.trim()
  const bikeWeightRaw = (formData.get('bike_weight') as string)?.trim()
  const unitPref = ((formData.get('unit_preference') as string) || 'imperial') as UnitPreference

  if (!name) return { error: 'Bike name is required.' }
  if (!VALID_TYPES.includes(type as typeof VALID_TYPES[number])) {
    return { error: 'Bike type must be mtb or gravel.' }
  }

  return {
    name,
    type: type as 'mtb' | 'gravel',
    fork_model: forkModel,
    shock_model: shockModel,
    tire_size_front: tireSizeFront,
    tire_size_rear: tireSizeRear,
    tire_pressure_front_kpa: pressureFrontRaw ? parsePressureToKpa(pressureFrontRaw) : null,
    tire_pressure_rear_kpa: pressureRearRaw ? parsePressureToKpa(pressureRearRaw) : null,
    weight_kg: bikeWeightRaw ? parseWeightToKg(bikeWeightRaw, unitPref) : null,
  }
}

// The bikes table is added in migration 005 and not yet in generated database.types.ts.
// Use (supabase as any) until types are regenerated post-migration.

export async function createBikeAction(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const parsed = parseBikeForm(formData)
  if ('error' in parsed) redirect(`/garage/new?error=${encodeURIComponent(parsed.error)}`)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from('bikes').insert({ ...parsed, user_id: user.id })
  if (error) redirect(`/garage/new?error=${encodeURIComponent(error.message)}`)

  revalidatePath('/garage')
  redirect('/garage?saved=1')
}

export async function updateBikeAction(id: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const parsed = parseBikeForm(formData)
  if ('error' in parsed) redirect(`/garage/${id}/edit?error=${encodeURIComponent(parsed.error)}`)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from('bikes')
    .update(parsed)
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) redirect(`/garage/${id}/edit?error=${encodeURIComponent(error.message)}`)

  revalidatePath('/garage')
  redirect(`/garage/${id}/edit?saved=1`)
}

export async function deleteBikeAction(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from('bikes').delete().eq('id', id).eq('user_id', user.id)

  revalidatePath('/garage')
  redirect('/garage?deleted=1')
}
