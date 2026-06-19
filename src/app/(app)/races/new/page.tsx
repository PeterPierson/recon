import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NewRaceForm } from './NewRaceForm'
import type { UnitPreference } from '@/lib/units'


export default async function NewRacePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: profile }, { url: sourceUrl }] = await Promise.all([
    supabase.from('profiles').select('unit_preference').eq('id', user.id).single(),
    searchParams,
  ])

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
          {sourceUrl
            ? 'The page couldn’t be read automatically. Fill in what you know — the URL is saved.'
            : 'Fill in what you know. GPX and description are optional — both can be added from the race brief later.'}
        </p>
        {!sourceUrl && (
          <p className="mt-3 text-sm text-[#707070]">
            Have a URL?{' '}
            <Link href="/races/import" className="text-[#707070] underline decoration-[#4a4a4a] hover:text-[#b8b8b8]">
              Import automatically →
            </Link>
          </p>
        )}
      </div>

      {sourceUrl && (
        <div className="mb-6 border border-[#2e2e2e] px-4 py-3">
          <div className="label mb-1">Source URL</div>
          <div className="mono truncate text-xs text-[#707070]">{sourceUrl}</div>
        </div>
      )}

      <NewRaceForm unitPref={unitPref} userId={user.id} sourceUrl={sourceUrl ?? null} />
    </div>
  )
}
