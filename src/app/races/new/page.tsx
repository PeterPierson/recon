import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NewRaceForm } from './NewRaceForm'
import type { UnitPreference } from '@/lib/units'

export default async function NewRacePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('unit_preference')
    .eq('id', user.id)
    .single()

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'

  return (
    <div className="max-w-2xl">
      <div className="mb-4 flex items-center gap-3 text-sm">
        <Link href="/dashboard" className="link-muted flex items-center gap-2">
          <span>←</span>
          <span>Races</span>
        </Link>
        <span className="text-[#6e6e6e]">/</span>
        <span className="mono text-xs text-[#9a9a9a]">NEW RACE</span>
      </div>

      <div className="mb-12">
        <div className="label mb-4">Manual entry</div>
        <h1 className="display mb-4 text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
          Add a race.
        </h1>
        <p className="leading-relaxed text-[#c8c8c8]">
          Fill in what you know. GPX and description are optional — both can be added from the race brief later.
        </p>
      </div>

      <NewRaceForm unitPref={unitPref} userId={user.id} />
    </div>
  )
}
