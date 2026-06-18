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
  const ftpRaw = formData.get('ftp') as string
  const experienceLevel = formData.get('experience_level') as string

  const weight_kg = parseWeightToKg(weightRaw, unitPreference)
  const ftp = ftpRaw ? parseInt(ftpRaw, 10) || null : null

  const { error } = await supabase
    .from('profiles')
    .update({
      weight_kg,
      ftp,
      experience_level: experienceLevel || null,
      unit_preference: unitPreference,
    })
    .eq('id', user.id)

  if (error) {
    redirect(`/profile?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/profile')
  revalidatePath('/dashboard')
  redirect('/profile?saved=1')
}
