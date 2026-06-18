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
import { computePacing } from '@/lib/pacing/engine'
import { computeFueling } from '@/lib/fueling/engine'
import type { AiClaim } from '@/lib/ai/validate'
import type { ProfilePoint, ClimbData, DescentData } from '@/lib/gpx/parse'
import type { PacingPlan } from '@/lib/pacing/types'
import type { FuelingPlan } from '@/lib/fueling/types'

interface DeterministicData {
  distance_km: number
  elevation_gain_m: number
  max_grade_pct: number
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
): string {
  const str = [gpxUrl ?? '', weightKg ?? '', ftp ?? '', experienceLevel ?? '', discipline ?? ''].join('|')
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

  const [{ data: race }, { data: brief }, { data: profile }] = await Promise.all([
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
  ])

  if (!race) notFound()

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
    // Compute pacing
    const plan = computePacing({
      distance_km: deterministic!.distance_km,
      climbs: deterministic!.climbs,
      descents: deterministic!.descents,
      profile_points: deterministic!.profile_points,
      ftp: profile!.ftp ?? null,
      weight_kg: profile!.weight_kg!,
      experience_level: profile!.experience_level ?? null,
      discipline: race.discipline ?? 'MTB',
    })

    const sig = inputSignature(
      race.gpx_url,
      profile!.weight_kg,
      profile!.ftp ?? null,
      profile!.experience_level ?? null,
      race.discipline,
    )
    plan.input_signature = sig
    pacingPlan = plan

    // Compute fueling
    const fuel = computeFueling({
      duration_low_s: plan.total_time_low_s,
      duration_mid_s: plan.total_time_mid_s,
      duration_high_s: plan.total_time_high_s,
      weight_kg: profile!.weight_kg!,
      segments: plan.segments.map(s => ({
        start_km: s.start_km,
        end_km: s.end_km,
        estimated_time_s: s.estimated_time_s,
      })),
      total_distance_km: deterministic!.distance_km,
    })
    fuel.input_signature = sig
    fuelingPlan = fuel

    // Persist only when inputs changed
    const storedSig = (brief?.pacing_strategy_json as { input_signature?: string } | null)
      ?.input_signature
    if (storedSig !== sig && brief?.id) {
      const now = new Date().toISOString()
      await supabase
        .from('race_briefs')
        .update({
          pacing_strategy_json: plan as unknown as import('@/lib/database.types').Json,
          fueling_plan_json: fuel as unknown as import('@/lib/database.types').Json,
          last_refreshed_at: now,
        })
        .eq('id', brief.id)
    }
  }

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
          {race.distance_km !== null && (
            <div>
              <div className="label mb-1.5">Distance</div>
              <div className="mono text-base text-[#f5f5f5]">
                {displayDistance(race.distance_km, unitPref)}
              </div>
            </div>
          )}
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
      />

      {/* Section 04 — Fueling */}
      <FuelingSection
        plan={fuelingPlan}
        noPacing={pacingPlan === null && pacingMissing.length === 0}
        unitPref={unitPref}
      />
    </div>
  )
}
