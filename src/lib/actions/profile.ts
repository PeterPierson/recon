'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { parseWeightToKg, type UnitPreference } from '@/lib/units'

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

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
  const { error } = await supabase
    .from('profiles')
    .update({
      weight_kg,
      gear_weight_kg,
      age,
      ftp,
      experience_level: experienceLevel || null,
      unit_preference: unitPreference,
    } as any)
    .eq('id', user.id)

  if (error) {
    redirect(`/profile?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/profile')
  revalidatePath('/dashboard')
  redirect('/profile?saved=1')
}
