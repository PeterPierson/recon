import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { displayDistance, displayElevation, type UnitPreference } from '@/lib/units'
import { GpxUpload } from '@/components/race/GpxUpload'
import { CourseMetrics } from '@/components/race/CourseMetrics'
import { ElevationChart } from '@/components/race/ElevationChart'
import { CriticalSections } from '@/components/race/CriticalSections'
import { AnalyzeButton } from '@/components/race/AnalyzeButton'
import { PacingSection } from '@/components/race/PacingSection'
import { FuelingSection } from '@/components/race/FuelingSection'
import { WeatherSection } from '@/components/race/WeatherSection'
import { ChecklistSection } from '@/components/race/ChecklistSection'
import { RaceActions } from '@/components/race/RaceActions'
import { RaceDaySection, type BikeOption, type RaceDaySetup } from '@/components/race-day/RaceDaySection'
import { GearCallSection } from '@/components/race-day/GearCallSection'
import { ConditionsSection } from '@/components/race-day/ConditionsSection'
import { WindOverlaySection } from '@/components/race-day/WindOverlaySection'
import { TimelineSection } from '@/components/race-day/TimelineSection'
import { DropBagSection } from '@/components/race-day/DropBagSection'
import { computeGearCall } from '@/lib/race-day/gear-call'
import { extractStartHourConditions } from '@/lib/race-day/conditions'
import { computeSegmentWinds } from '@/lib/race-day/wind-overlay'
import { computeTimeline } from '@/lib/race-day/timeline'
import { computeDropBag } from '@/lib/race-day/drop-bag'
import { computePacing } from '@/lib/pacing/engine'
import { computeFueling } from '@/lib/fueling/engine'
import { generateChecklist, mergeChecklist } from '@/lib/checklist/engine'
import type { AiClaim } from '@/lib/ai/validate'
import type { ProfilePoint, ClimbData, DescentData } from '@/lib/gpx/parse'
import type { PacingPlan } from '@/lib/pacing/types'
import type { FuelingPlan } from '@/lib/fueling/types'
import type { WeatherData } from '@/lib/weather/types'
import type { ChecklistData } from '@/lib/checklist/types'
import type { Json } from '@/lib/database.types'

interface DeterministicData {
  distance_km: number
  elevation_gain_m: number
  max_grade_pct: number
  start_lat?: number
  start_lon?: number
  profile_points: ProfilePoint[]
  climbs: ClimbData[]
  descents: DescentData[]
}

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

function raceRefCode(discipline: string | null, id: string): string {
  const prefix = discipline ? discipline.slice(0, 3).toUpperCase() : 'RCE'
  return `${prefix}-${id.slice(0, 6).toUpperCase()}`
}

// Deterministic signature of inputs that affect pacing/fueling
function inputSignature(
  gpxUrl: string | null,
  weightKg: number | null,
  ftp: number | null,
  experienceLevel: string | null,
  discipline: string | null,
  gearWeightKg?: number | null,
  age?: number | null,
  lapCount?: number | null,
  lapMode?: string | null,
): string {
  const str = [gpxUrl ?? '', weightKg ?? '', ftp ?? '', experienceLevel ?? '', discipline ?? '', gearWeightKg ?? '', age ?? '', lapCount ?? '', lapMode ?? ''].join('|')
  let h = 5381
  for (let i = 0; i < str.length; i++) {
    h = (((h << 5) + h) ^ str.charCodeAt(i)) >>> 0
  }
  return h.toString(16)
}

export default async function RaceBriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: race }, { data: brief }, { data: profile }, bikesResult, raceDayResult] = await Promise.all([
    supabase
      .from('races')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('race_briefs')
      .select('*')
      .eq('race_id', id)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('unit_preference, weight_kg, ftp, experience_level')
      .eq('id', user.id)
      .single(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any)
      .from('bikes')
      .select('id, name, type, fork_model, shock_model, tire_size_front, tire_size_rear, weight_kg')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any)
      .from('race_day')
      .select('bike_id, start_time, race_weight_kg')
      .eq('race_id', id)
      .maybeSingle(),
  ])

  if (!race) notFound()

  const bikes: BikeOption[] = (bikesResult.data as BikeOption[] | null) ?? []
  const raceDaySetup: RaceDaySetup | null = raceDayResult.data ?? null

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'
  const refCode = raceRefCode(race.discipline, race.id)
  const days = daysUntil(race.race_date)

  const courseJson = brief?.course_analysis_json as
    | { deterministic?: DeterministicData; ai_claims?: AiClaim[] }
    | null
    | undefined
  const deterministic = courseJson?.deterministic ?? null
  const aiClaims: AiClaim[] = courseJson?.ai_claims ?? []
  const hasAnalysis = aiClaims.length > 0

  // ── Pacing + fueling ──────────────────────────────────────────────────────

  const hasGpx = !!race.gpx_url && !!deterministic
  const hasWeight = profile?.weight_kg != null
  const hasPower = profile?.ftp != null || profile?.experience_level != null

  let pacingPlan: PacingPlan | null = null
  let fuelingPlan: FuelingPlan | null = null
  let pacingMissing: string[] = []

  if (!hasGpx) {
    pacingMissing = ['gpx']
  } else if (!hasWeight && !hasPower) {
    pacingMissing = ['FTP (or experience level)', 'weight']
  } else if (!hasWeight) {
    pacingMissing = ['weight']
  } else if (!hasPower) {
    pacingMissing = ['FTP or experience level']
  } else {
    const raceAny = race as Record<string, unknown>
    const lapCount = raceAny.lap_count as number | null ?? null
    const lapMode = raceAny.lap_mode as string | null ?? null
    // GPX covers one lap; scale totals when the race repeats that loop N times
    const effectiveLaps = lapMode === 'per_lap' && lapCount && lapCount > 1 ? lapCount : 1

    // Compute pacing (always for one lap / the full GPX course)
    const plan = computePacing({
      distance_km: deterministic!.distance_km,
      climbs: deterministic!.climbs,
      descents: deterministic!.descents,
      profile_points: deterministic!.profile_points,
      ftp: profile!.ftp ?? null,
      weight_kg: profile!.weight_kg!,
      experience_level: profile!.experience_level ?? null,
      discipline: race.discipline ?? 'MTB',
      gear_weight_kg: (profile as Record<string, unknown>)?.gear_weight_kg as number | null ?? null,
      age: (profile as Record<string, unknown>)?.age as number | null ?? null,
    })

    // Scale total time estimates when the course repeats N laps
    if (effectiveLaps > 1) {
      plan.total_time_low_s  *= effectiveLaps
      plan.total_time_mid_s  *= effectiveLaps
      plan.total_time_high_s *= effectiveLaps
    }

    const sig = inputSignature(
      race.gpx_url,
      profile!.weight_kg,
      profile!.ftp ?? null,
      profile!.experience_level ?? null,
      race.discipline,
      (profile as Record<string, unknown>)?.gear_weight_kg as number | null ?? null,
      (profile as Record<string, unknown>)?.age as number | null ?? null,
      lapCount,
      lapMode,
    )
    plan.input_signature = sig
    pacingPlan = plan

    // For lapped races: repeat the GPX segments for each lap so the fueling
    // timeline distributes intake events across the full race distance.
    const lapDistKm = deterministic!.distance_km
    const fuelSegments = effectiveLaps > 1
      ? Array.from({ length: effectiveLaps }, (_, i) =>
          plan.segments.map(s => ({
            start_km: s.start_km + i * lapDistKm,
            end_km:   s.end_km   + i * lapDistKm,
            estimated_time_s: s.estimated_time_s,
          }))
        ).flat()
      : plan.segments.map(s => ({
          start_km: s.start_km,
          end_km:   s.end_km,
          estimated_time_s: s.estimated_time_s,
        }))

    // Compute fueling
    const fuel = computeFueling({
      duration_low_s: plan.total_time_low_s,
      duration_mid_s: plan.total_time_mid_s,
      duration_high_s: plan.total_time_high_s,
      weight_kg: profile!.weight_kg!,
      segments: fuelSegments,
      total_distance_km: lapDistKm * effectiveLaps,
    })
    fuel.input_signature = sig
    fuelingPlan = fuel

    // Persist only when inputs changed
    const storedSig = (brief?.pacing_strategy_json as { input_signature?: string } | null)
      ?.input_signature
    if (storedSig !== sig && brief?.id) {
      await supabase
        .from('race_briefs')
        .update({
          pacing_strategy_json: plan as unknown as Json,
          fueling_plan_json: fuel as unknown as Json,
        })
        .eq('id', brief.id)
    }
  }

  // ── Weather + checklist ───────────────────────────────────────────────────

  const weatherData = (brief?.weather_json as WeatherData | null) ?? null

  let checklistData: ChecklistData | null = null
  if (fuelingPlan && brief?.id) {
    const freshChecklist = generateChecklist(fuelingPlan, weatherData, race.discipline ?? 'mtb')
    const storedChecklist = (brief.checklist_json as ChecklistData | null)

    if (
      storedChecklist &&
      storedChecklist.input_signature === freshChecklist.input_signature
    ) {
      checklistData = storedChecklist
    } else {
      // Regenerate but preserve checked/custom state if any
      checklistData = storedChecklist
        ? mergeChecklist(freshChecklist, storedChecklist)
        : freshChecklist

      await supabase
        .from('race_briefs')
        .update({ checklist_json: checklistData as unknown as Json })
        .eq('id', brief.id)
    }
  }

  const carbPerKg = fuelingPlan
    ? fuelingPlan.pre_race_meal.carb_high_g / fuelingPlan.pre_race_meal.weight_kg
    : 4

  // ── Race-day Group 2 computations (all vars needed above are now declared) ───

  // Stage C: race-start-hour conditions → wet signal
  const conditions = extractStartHourConditions(
    weatherData,
    raceDaySetup?.start_time ?? null,
    race.race_date ?? null,
    days,
  )

  // Stage B: gear call — now wired to conditions.isWet
  const selectedBike = raceDaySetup?.bike_id
    ? bikes.find((b) => b.id === raceDaySetup.bike_id) ?? null
    : null

  const gearCallResult = selectedBike
    ? computeGearCall({
        bikeType: selectedBike.type,
        discipline: race.discipline ?? null,
        tireSizeFront: selectedBike.tire_size_front,
        tireSizeRear: selectedBike.tire_size_rear,
        forkModel: selectedBike.fork_model,
        shockModel: selectedBike.shock_model,
        bikeWeightKg: selectedBike.weight_kg,
        riderWeightKg: raceDaySetup?.race_weight_kg ?? profile?.weight_kg ?? null,
        wet: conditions?.isWet ?? false,
      })
    : null

  // Stage D: per-segment wind overlay (requires lat/lon in profile_points from GPX re-upload)
  const hasLatLon = deterministic?.profile_points?.[0]?.lat != null
  const segmentWinds = hasLatLon && weatherData?.type === 'forecast' && weatherData.forecast
    ? computeSegmentWinds(
        deterministic?.climbs ?? [],
        deterministic?.descents ?? [],
        deterministic?.profile_points ?? [],
        weatherData.forecast.summary.wind_dir_deg,
      )
    : []

  // Stage F: pre-race timeline
  const timelineItems = computeTimeline(
    race.race_date ?? null,
    raceDaySetup?.start_time ?? null,
    race.discipline ?? null,
  )

  // Stage G: drop-bag manifest
  const raceLapCount = (race as Record<string, unknown>).lap_count as number | null ?? 1
  const effectiveLapCountForDropBag =
    ((race as Record<string, unknown>).lap_mode as string | null) === 'per_lap' && raceLapCount > 1
      ? raceLapCount
      : 1
  const dropBagZones = fuelingPlan
    ? computeDropBag(
        fuelingPlan,
        conditions,
        [],
        (deterministic?.distance_km ?? 0) * effectiveLapCountForDropBag,
        effectiveLapCountForDropBag,
      )
    : []

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-10 flex flex-wrap items-center gap-3 text-sm">
        <Link
          href="/dashboard"
          className="mono flex items-center gap-2 text-[#707070] transition-colors hover:text-[#b8b8b8]"
        >
          <span>←</span>
          <span>Races</span>
        </Link>
        <span className="text-[#4a4a4a]">/</span>
        <span className="mono text-xs text-[#707070]">{refCode}</span>
        <div className="ml-auto">
          <RaceActions
            raceId={race.id}
            isArchived={(race as Record<string, unknown>).status === 'archived'}
          />
        </div>
      </div>

      {/* Race header */}
      <div className="mb-12 max-w-4xl">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <span className="label">{race.discipline?.toUpperCase() ?? 'RACE'}</span>
          {race.location && (
            <>
              <span className="text-[#4a4a4a]">·</span>
              <span className="text-sm text-[#b8b8b8]">{race.location}</span>
            </>
          )}
        </div>
        <h1 className="display mb-5 text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
          {race.name}
        </h1>
        <div className="flex flex-wrap items-baseline gap-6 text-sm md:gap-8">
          <div>
            <div className="label mb-1.5">Race day</div>
            <div className="mono text-base text-[#f5f5f5]">{formatDate(race.race_date)}</div>
          </div>
          {days !== null && days >= 0 && (
            <div>
              <div className="label mb-1.5">T-minus</div>
              <div className="text-base text-[#ff7a45]">
                <span className="display text-2xl font-light">{days}</span>
                <span className="ml-1 text-sm">days</span>
              </div>
            </div>
          )}
          {race.distance_km !== null && (() => {
            const raceAny = race as Record<string, unknown>
            const lapCount = raceAny.lap_count as number | null
            const lapMode = raceAny.lap_mode as string | null
            const isLapped = lapMode === 'per_lap' && lapCount && lapCount > 1
            const lapDist = isLapped ? race.distance_km! / lapCount! : null
            return (
              <div>
                <div className="label mb-1.5">Distance</div>
                <div className="mono text-base text-[#f5f5f5]">
                  {isLapped
                    ? `${lapCount} × ${displayDistance(lapDist!, unitPref)}`
                    : displayDistance(race.distance_km, unitPref)}
                </div>
                {isLapped && (
                  <div className="mono text-[10px] text-[#707070] mt-0.5">
                    {displayDistance(race.distance_km, unitPref)} total
                  </div>
                )}
              </div>
            )
          })()}
          {race.elevation_gain_m !== null && (
            <div>
              <div className="label mb-1.5">Elevation</div>
              <div className="mono text-base text-[#f5f5f5]">
                {displayElevation(race.elevation_gain_m, unitPref)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section 01 — Course */}
      <section className="mb-12">
        <div className="mb-5">
          <div className="mb-2 flex items-center gap-4">
            <span className="mono text-xs text-[#707070]">01</span>
            <h2 className="display text-2xl font-light text-[#f5f5f5]">Course</h2>
          </div>
        </div>

        {!race.gpx_url ? (
          <GpxUpload raceId={race.id} userId={user.id} />
        ) : deterministic ? (
          <>
            <CourseMetrics
              distance_km={deterministic.distance_km}
              elevation_gain_m={deterministic.elevation_gain_m}
              max_grade_pct={deterministic.max_grade_pct}
              climbs={deterministic.climbs ?? []}
              descents={deterministic.descents ?? []}
              unitPref={unitPref}
            />
            <ElevationChart
              profilePoints={deterministic.profile_points ?? []}
              climbs={deterministic.climbs ?? []}
              unitPref={unitPref}
            />
            {/* Replace GPX */}
            <div className="mt-3">
              <GpxUpload raceId={race.id} userId={user.id} compact />
            </div>
          </>
        ) : (
          <div className="border border-[#222222] p-6">
            <p className="mono text-xs text-[#707070]">
              GPX on record but course data not yet parsed. Re-upload the file to refresh.
            </p>
            <div className="mt-4">
              <GpxUpload raceId={race.id} userId={user.id} />
            </div>
          </div>
        )}
      </section>

      {/* Section 02 — AI Analysis (only shown when GPX is present) */}
      {race.gpx_url && (
        <section className="mb-12">
          <div className="mb-5">
            <div className="mb-2 flex items-center gap-4">
              <span className="mono text-xs text-[#707070]">02</span>
              <h2 className="display text-2xl font-light text-[#f5f5f5]">Course analysis</h2>
            </div>
            <div className="pl-9 text-sm text-[#b8b8b8]">
              AI claims grounded in sourced text — every claim cites its evidence.
            </div>
          </div>

          {aiClaims.length > 0 && (
            <div className="mb-6">
              <CriticalSections claims={aiClaims} />
            </div>
          )}

          <AnalyzeButton
            raceId={race.id}
            existingDescription={race.race_description}
            hasExistingAnalysis={hasAnalysis}
          />
        </section>
      )}

      {/* Section 03 — Pacing */}
      <PacingSection
        plan={pacingPlan}
        missingInputs={pacingMissing}
        unitPref={unitPref}
        profilePoints={deterministic?.profile_points ?? []}
        lapCount={(race as Record<string, unknown>).lap_count as number | null ?? null}
        lapMode={(race as Record<string, unknown>).lap_mode as string | null ?? null}
      />

      {/* Section 04 — Fueling */}
      <FuelingSection
        plan={fuelingPlan}
        noPacing={pacingPlan === null && pacingMissing.length === 0}
        unitPref={unitPref}
      />

      {/* Section 05 — Weather */}
      <WeatherSection
        raceId={race.id}
        weather={weatherData}
        unitPref={unitPref}
        briefId={brief?.id ?? null}
      />

      {/* Section 06 — Checklist */}
      {checklistData && brief?.id ? (
        <ChecklistSection
          briefId={brief.id}
          checklist={checklistData}
          carbPerKg={carbPerKg}
        />
      ) : (
        <section className="mb-12">
          <div className="mb-5">
            <div className="mb-2 flex items-center gap-4">
              <span className="mono text-xs text-[#707070]">06</span>
              <h2 className="display text-2xl font-light text-[#f5f5f5]">Race-day checklist</h2>
            </div>
          </div>
          <div className="border border-[#222222] p-6">
            <p className="text-sm text-[#707070]">
              Upload a GPX and set your profile (weight, FTP or experience level) to generate the race-day checklist.
            </p>
          </div>
        </section>
      )}

      {/* Section 07 — Race Day */}
      <section className="mb-12">
        <div className="mb-5">
          <div className="mb-2 flex items-center gap-4">
            <span className="mono text-xs text-[#707070]">07</span>
            <h2 className="display text-2xl font-light text-[#f5f5f5]">Race day</h2>
            <span className="mono text-[9px] uppercase tracking-[0.1em] border border-[#ff7a45]/40 text-[#ff7a45] px-1.5 py-0.5">
              Premium · Unlocked
            </span>
          </div>
          <div className="pl-9 text-sm text-[#b8b8b8]">
            Gear call, conditions, wake check, timeline, and drop-bag manifest.
          </div>
        </div>

        <RaceDaySection
          raceId={race.id}
          bikes={bikes}
          setup={raceDaySetup}
        />

        {gearCallResult && selectedBike && (
          <GearCallSection
            result={gearCallResult}
            bike={selectedBike}
            wet={conditions?.isWet ?? false}
          />
        )}

        <ConditionsSection
          result={conditions}
          unitPref={unitPref}
        />

        <WindOverlaySection
          segmentWinds={segmentWinds}
          windDirDeg={weatherData?.type === 'forecast' && weatherData.forecast ? weatherData.forecast.summary.wind_dir_deg : 0}
          windSpeedMs={conditions?.wind_ms ?? 0}
          hasLatLon={hasLatLon}
          unitPref={unitPref}
        />

        <TimelineSection
          items={timelineItems}
          hasStartTime={!!(raceDaySetup?.start_time)}
        />

        {dropBagZones.length > 0 && (
          <DropBagSection
            zones={dropBagZones}
            lapCount={effectiveLapCountForDropBag}
            unitPref={unitPref}
          />
        )}
      </section>

      {/* PDF download + bottom actions */}
      <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-[#222222] pt-8 text-sm">
        <a
          href={`/races/${race.id}/brief.pdf`}
          download
          className="mono text-[#ff7a45] flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <span>↓</span>
          <span>Download PDF brief</span>
        </a>
      </div>
    </div>
  )
}
