import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { displayDistance, displayElevation, type UnitPreference } from '@/lib/units'
import { UnarchiveButton } from './UnarchiveButton'

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default async function ArchivedRacesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profileRaw } = await supabase
    .from('profiles')
    .select('unit_preference')
    .eq('id', user.id)
    .single()

  const unitPref: UnitPreference =
    ((profileRaw as { unit_preference?: string | null } | null)?.unit_preference as UnitPreference) ?? 'imperial'

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: races } = await (supabase.from('races') as any)
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'archived')
    .order('archived_at', { ascending: false })

  return (
    <div className="max-w-3xl">
      <div className="mb-10">
        <Link href="/dashboard" className="mono text-xs text-[#707070] hover:text-[#b8b8b8] transition-colors">
          ← Dashboard
        </Link>
      </div>

      <div className="label mb-4">Archived races</div>
      <h1 className="display text-4xl font-light text-[#f5f5f5] mb-8">
        {races?.length ?? 0} archived
      </h1>

      {!races?.length ? (
        <div className="border border-[#222222] p-6">
          <p className="text-sm text-[#707070]">No archived races.</p>
        </div>
      ) : (
        <div className="border border-[#222222]">
          {races.map((race: Record<string, unknown>, i: number) => (
            <div
              key={race.id as string}
              className={`flex items-center gap-4 px-6 py-5 ${i < races.length - 1 ? 'border-b border-[#222222]' : ''}`}
            >
              <div className="flex-1 min-w-0">
                <div className="label mb-1">{(race.discipline as string)?.toUpperCase() ?? 'RACE'}</div>
                <div className="text-base text-[#b8b8b8] truncate">{race.name as string}</div>
                <div className="mono text-xs text-[#707070] mt-0.5">
                  {race.location ? `${race.location} · ` : ''}{formatDate(race.race_date as string | null)}
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-6 flex-shrink-0">
                {race.distance_km != null && (
                  <span className="mono text-xs text-[#4a4a4a]">
                    {displayDistance(race.distance_km as number, unitPref)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <Link
                  href={`/races/${race.id as string}`}
                  className="mono text-xs text-[#707070] hover:text-[#b8b8b8] transition-colors"
                >
                  View →
                </Link>
                <UnarchiveButton raceId={race.id as string} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
