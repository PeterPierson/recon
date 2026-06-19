'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { parseWeightToKg, type UnitPreference } from '@/lib/units'

export async function completeOnboarding(formData: FormData): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const unitPreference = (formData.get('unit_preference') as UnitPreference) || 'imperial'
  const weightRaw = formData.get('weight') as string
  const gearWeightRaw = formData.get('gear_weight') as string
  const ageRaw = formData.get('age') as string
  const ftpRaw = formData.get('ftp') as string
  const experienceLevel = formData.get('experience_level') as string

  const weight_kg = parseWeightToKg(weightRaw, unitPreference)
  const gear_weight_kg = parseWeightToKg(gearWeightRaw, unitPreference)
  const ageNum = ageRaw ? parseInt(ageRaw, 10) : NaN
  const age = !isNaN(ageNum) && ageNum >= 1 && ageNum <= 120 ? ageNum : null
  const ftpNum = ftpRaw ? parseInt(ftpRaw, 10) : NaN
  const ftp = !isNaN(ftpNum) && ftpNum >= 10 && ftpNum <= 2000 ? ftpNum : null

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await supabase.from('profiles').update({
    unit_preference: unitPreference,
    weight_kg,
    gear_weight_kg,
    age,
    ftp,
    experience_level: experienceLevel || null,
    onboarding_complete: true,
  } as any).eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard')
  return {}
}
