import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow'
import type { UnitPreference } from '@/lib/units'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profileRaw } = await supabase
    .from('profiles')
    .select('unit_preference, onboarding_complete')
    .eq('id', user.id)
    .single()

  const profile = profileRaw as { unit_preference?: string | null; onboarding_complete?: boolean | null } | null

  // If already onboarded, skip to dashboard
  if (profile?.onboarding_complete) redirect('/dashboard')

  const defaultUnitPref: UnitPreference =
    (profile?.unit_preference as UnitPreference) ?? 'imperial'

  return <OnboardingFlow defaultUnitPref={defaultUnitPref} />
}
