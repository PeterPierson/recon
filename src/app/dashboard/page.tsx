import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { displayDistance, displayElevation, type UnitPreference } from '@/lib/units'
import type { Database } from '@/lib/database.types'

type Race = Database['public']['Tables']['races']['Row']

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const race = new Date(dateStr)
  race.setHours(0, 0, 0, 0)
  return Math.ceil((race.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profileRaw } = await supabase
    .from('profiles')
    .select('unit_preference, onboarding_complete')
    .eq('id', user.id)
    .single()

  const profile = profileRaw as { unit_preference?: string | null; onboarding_complete?: boolean | null } | null

  if (!profile?.onboarding_complete) {
    redirect('/onboarding')
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const racesQuery = supabase.from('races') as any
  const [{ data: races }, { count: archivedCount }] = await Promise.all([
    racesQuery
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('race_date', { ascending: true, nullsFirst: false }),
    (supabase.from('races') as any)
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'archived'),
  ])

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'

  const typedRaces = (races ?? []) as Race[]
  const upcomingRaces = typedRaces.filter((r) => {
    if (!r.race_date) return true
    return (daysUntil(r.race_date) ?? 1) >= 0
  })
  const pastRaces = typedRaces.filter((r) => {
    if (!r.race_date) return false
    return (daysUntil(r.race_date) ?? 1) < 0
  })

  const today = new Date().toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const nextRace = upcomingRaces[0]
  const daysOut = nextRace ? daysUntil(nextRace.race_date) : null

  return (
    <div>
      {/* Page header */}
      <div className="mb-12 max-w-3xl">
        <div className="label mb-5">Dashboard / {today}</div>

        {upcomingRaces.length === 0 ? (
          <>
            <h1 className="display mb-5 text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
              No races on deck yet.
            </h1>
            <p className="text-base leading-relaxed text-[#c8c8c8]">
              Add your first race to start building your brief.
            </p>
          </>
        ) : (
          <>
            <h1 className="display mb-5 text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
              {daysOut !== null && daysOut >= 0 ? (
                <>
                  {daysOut === 0 ? 'Race day' : `${daysOut} day${daysOut === 1 ? '' : 's'} until`}{' '}
                  <span className="text-[#ff7a45]">{nextRace?.name}</span>.
                </>
              ) : (
                <>
                  Up next: <span className="text-[#ff7a45]">{nextRace?.name}</span>.
                </>
              )}
            </h1>
          </>
        )}
      </div>

      {/* Upcoming races */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-2">Upcoming</div>
          <h2 className="display text-2xl font-light text-[#f5f5f5]">
            {upcomingRaces.length === 0
              ? 'No races scheduled'
              : `${upcomingRaces.length} race${upcomingRaces.length === 1 ? '' : 's'} on deck`}
          </h2>
        </div>
      </div>

      {upcomingRaces.length === 0 ? (
        <div className="mb-16 border border-[#222222] px-6 py-12 text-center">
          <p className="mb-6 text-[#9a9a9a]">
            Add your first race to start building your brief.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
          <Link
            href="/races/import"
            className="inline-flex items-center gap-2 text-[#ff7a45] transition-colors hover:opacity-80"
          >
            <span className="text-lg leading-none">↑</span>
            <span>Import from URL</span>
          </Link>
          <span className="text-[#4a4a4a]">·</span>
          <Link
            href="/races/new"
            className="inline-flex items-center gap-2 text-[#707070] transition-colors hover:text-[#b8b8b8]"
          >
            <span className="text-lg leading-none">+</span>
            <span>Add manually</span>
          </Link>
          </div>
        </div>
      ) : (
        <div className="mb-16 border border-[#222222]">
          {upcomingRaces.map((race: Race, i: number) => (
            <RaceRow
              key={race.id}
              race={race}
              unitPref={unitPref}
              last={i === upcomingRaces.length - 1}
            />
          ))}
        </div>
      )}

      {/* Past races */}
      {pastRaces.length > 0 && (
        <>
          <div className="mb-6">
            <div className="label mb-2">Past races</div>
            <h2 className="display text-2xl font-light text-[#f5f5f5]">
              {pastRaces.length} race{pastRaces.length === 1 ? '' : 's'} logged
            </h2>
          </div>
          <div className="mb-16 border border-[#222222]">
            {pastRaces.map((race: Race, i: number) => (
              <RaceRow
                key={race.id}
                race={race}
                unitPref={unitPref}
                last={i === pastRaces.length - 1}
              />
            ))}
          </div>
        </>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-6 text-sm">
        <Link
          href="/races/import"
          className="flex items-center gap-2 text-[#ff7a45] transition-colors hover:opacity-80"
        >
          <span className="text-lg leading-none">↑</span>
          <span>Import from URL</span>
        </Link>
        <span className="text-[#4a4a4a]">·</span>
        <Link
          href="/races/new"
          className="flex items-center gap-2 text-[#707070] transition-colors hover:text-[#b8b8b8]"
        >
          <span className="text-lg leading-none">+</span>
          <span>Add manually</span>
        </Link>
        {archivedCount > 0 && (
          <>
            <span className="text-[#4a4a4a]">·</span>
            <Link
              href="/races/archived"
              className="mono text-xs text-[#4a4a4a] transition-colors hover:text-[#707070]"
            >
              {archivedCount} archived
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

function RaceRow({
  race,
  unitPref,
  last,
}: {
  race: Race
  unitPref: UnitPreference
  last: boolean
}) {
  const days = daysUntil(race.race_date)

  return (
    <Link
      href={`/races/${race.id}`}
      className={`row-hover flex w-full items-center gap-6 px-6 py-6 text-left ${!last ? 'border-b border-[#222222]' : ''}`}
    >
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="label">{race.discipline?.toUpperCase() ?? 'RACE'}</span>
          {race.manual_entry && (
            <>
              <span className="text-[#6e6e6e]">·</span>
              <span className="mono text-[10px] text-[#9a9a9a]">manual</span>
            </>
          )}
        </div>
        <div className="display mb-1.5 truncate text-lg font-medium text-[#f5f5f5] md:text-xl">
          {race.name}
        </div>
        <div className="text-sm text-[#c8c8c8]">
          {race.location && `${race.location} · `}
          <span className="mono">{formatDate(race.race_date)}</span>
        </div>
      </div>

      <div className="hidden flex-shrink-0 items-center gap-8 md:flex">
        {race.distance_km !== null && (
          <DataPoint
            label="Distance"
            value={displayDistance(race.distance_km, unitPref)}
          />
        )}
        {race.elevation_gain_m !== null && (
          <DataPoint
            label="Climb"
            value={displayElevation(race.elevation_gain_m, unitPref)}
          />
        )}
        {days !== null && days >= 0 && (
          <div className="text-right">
            <div className="label mb-1.5">T-minus</div>
            <div className="mono text-lg font-medium text-[#ff7a45]">{days}d</div>
          </div>
        )}
      </div>

      <span className="row-arrow flex-shrink-0 text-xl text-[#6e6e6e]">→</span>
    </Link>
  )
}

function DataPoint({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="label mb-1.5">{label}</div>
      <div className="mono text-[1rem] text-[#f5f5f5]">{value}</div>
    </div>
  )
}
