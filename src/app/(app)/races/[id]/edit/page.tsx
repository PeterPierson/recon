import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { distanceToDisplay, elevationToDisplay, type UnitPreference } from '@/lib/units'
import { NewRaceForm, type RaceInitialValues } from '@/app/(app)/races/new/NewRaceForm'

export default async function EditRacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: raceRaw }, { data: profile }] = await Promise.all([
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase.from('races') as any)
      .select('id, name, race_date, location, discipline, race_description, distance_km, elevation_gain_m, lap_count, lap_mode, status')
      .eq('id', id)
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('profiles')
      .select('unit_preference')
      .eq('id', user.id)
      .single(),
  ])

  if (!raceRaw) notFound()

  const race = raceRaw as {
    id: string
    name: string
    race_date: string | null
    location: string | null
    discipline: string | null
    race_description: string | null
    distance_km: number | null
    elevation_gain_m: number | null
    lap_count: number | null
    lap_mode: string | null
    status: string | null
  }

  // Archived races cannot be edited
  if (race.status === 'archived') redirect(`/races/${id}`)

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'
  const lapMode = race.lap_mode === 'per_lap' ? 'per_lap' : 'total'
  const lapCount = race.lap_count ?? null

  // For per-lap mode, derive per-lap distance/elevation for the form
  const displayDistKm = lapMode === 'per_lap' && lapCount && lapCount > 1 && race.distance_km
    ? race.distance_km / lapCount
    : race.distance_km
  const displayElevM = lapMode === 'per_lap' && lapCount && lapCount > 1 && race.elevation_gain_m
    ? race.elevation_gain_m / lapCount
    : race.elevation_gain_m

  const initialValues: RaceInitialValues = {
    name: race.name ?? '',
    raceDate: race.race_date ?? '',
    location: race.location ?? '',
    discipline: race.discipline ?? '',
    raceDescription: race.race_description ?? '',
    distanceDisplay: distanceToDisplay(displayDistKm, unitPref),
    elevationDisplay: elevationToDisplay(displayElevM, unitPref),
    lapMode,
    lapCount: lapCount ? lapCount.toString() : '',
  }

  return (
    <div className="max-w-2xl">
      {/* Breadcrumb */}
      <div className="mb-10 flex items-center gap-3 text-sm">
        <Link
          href={`/races/${id}`}
          className="mono flex items-center gap-2 text-[#707070] transition-colors hover:text-[#b8b8b8]"
        >
          <span>←</span>
          <span>{race.name}</span>
        </Link>
        <span className="text-[#4a4a4a]">/</span>
        <span className="mono text-xs text-[#707070]">Edit</span>
      </div>

      <div className="mb-10">
        <div className="label mb-3">Edit race</div>
        <h1 className="display text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
          {race.name}
        </h1>
      </div>

      <NewRaceForm
        unitPref={unitPref}
        userId={user.id}
        mode="edit"
        raceId={id}
        initialValues={initialValues}
      />
    </div>
  )
}
