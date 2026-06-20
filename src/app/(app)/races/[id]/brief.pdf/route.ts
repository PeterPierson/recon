import { NextResponse } from 'next/server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { generateBriefPdf, type BriefData } from './document'
import type { WeatherData } from '@/lib/weather/types'
import type { ChecklistData } from '@/lib/checklist/types'
import type { UnitPreference } from '@/lib/units'
import { computePacing } from '@/lib/pacing/engine'
import { computeFueling } from '@/lib/fueling/engine'
import type { ProfilePoint, ClimbData, DescentData } from '@/lib/gpx/parse'

interface DeterministicData {
  distance_km: number
  elevation_gain_m: number
  max_grade_pct: number
  profile_points: ProfilePoint[]
  climbs: ClimbData[]
  descents: DescentData[]
}

function raceRefCode(discipline: string | null, id: string): string {
  const prefix = discipline ? discipline.slice(0, 3).toUpperCase() : 'RCE'
  return `${prefix}-${id.slice(0, 6).toUpperCase()}`
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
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
      .select('weather_json, checklist_json, course_analysis_json')
      .eq('race_id', id)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single(),
  ])

  if (!race) {
    return new NextResponse('Race not found', { status: 404 })
  }

  const courseJson = brief?.course_analysis_json as Record<string, unknown> | null
  const deterministic = courseJson?.deterministic as DeterministicData | undefined
  const profilePoints: ProfilePoint[] = deterministic?.profile_points ?? []

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'
  const refCode = raceRefCode(race.discipline, race.id)

  const raceAny = race as Record<string, unknown>
  const lapCount = (raceAny.lap_count as number | null) ?? null
  const lapMode = (raceAny.lap_mode as string | null) ?? null
  const gpxUrl = (raceAny.gpx_url as string | null) ?? null
  const effectiveLaps = lapMode === 'per_lap' && lapCount && lapCount > 1 ? lapCount : 1

  const profileAny = profile as Record<string, unknown> | null
  const weightKg = (profileAny?.weight_kg as number | null) ?? null
  const ftp = (profileAny?.ftp as number | null) ?? null
  const experienceLevel = (profileAny?.experience_level as string | null) ?? null
  const gearWeightKg = (profileAny?.gear_weight_kg as number | null) ?? null
  const age = (profileAny?.age as number | null) ?? null
  const discipline = (raceAny.discipline as string | null) ?? null

  // ── Lap-aware pacing + fueling (same logic as page.tsx, runs once per request) ──
  let pacingPlan = null
  let fuelingPlan = null

  if (
    gpxUrl &&
    deterministic &&
    weightKg != null &&
    (ftp != null || experienceLevel != null)
  ) {
    const plan = computePacing({
      distance_km: deterministic.distance_km,
      climbs: deterministic.climbs,
      descents: deterministic.descents,
      profile_points: deterministic.profile_points,
      ftp,
      weight_kg: weightKg,
      experience_level: experienceLevel,
      discipline: discipline ?? 'MTB',
      gear_weight_kg: gearWeightKg,
      age,
    })

    if (effectiveLaps > 1) {
      plan.total_time_low_s *= effectiveLaps
      plan.total_time_mid_s *= effectiveLaps
      plan.total_time_high_s *= effectiveLaps
    }

    pacingPlan = plan

    const lapDistKm = deterministic.distance_km
    const fuelSegments =
      effectiveLaps > 1
        ? Array.from({ length: effectiveLaps }, (_, i) =>
            plan.segments.map(s => ({
              start_km: s.start_km + i * lapDistKm,
              end_km: s.end_km + i * lapDistKm,
              estimated_time_s: s.estimated_time_s,
            }))
          ).flat()
        : plan.segments.map(s => ({
            start_km: s.start_km,
            end_km: s.end_km,
            estimated_time_s: s.estimated_time_s,
          }))

    fuelingPlan = computeFueling({
      duration_low_s: plan.total_time_low_s,
      duration_mid_s: plan.total_time_mid_s,
      duration_high_s: plan.total_time_high_s,
      weight_kg: weightKg,
      segments: fuelSegments,
      total_distance_km: lapDistKm * effectiveLaps,
    })
  }

  const data: BriefData = {
    race: {
      id: raceAny.id as string,
      name: raceAny.name as string,
      race_date: (raceAny.race_date as string | null) ?? null,
      location: (raceAny.location as string | null) ?? null,
      discipline,
    },
    pacing: pacingPlan,
    fueling: fuelingPlan,
    weather: brief?.weather_json as WeatherData | null,
    checklist: brief?.checklist_json as ChecklistData | null,
    refCode,
    profilePoints,
    unitPref,
    lapCount,
    lapMode,
    effectiveLaps,
    lapDistKm: deterministic?.distance_km ?? null,
  }

  try {
    const buffer = await generateBriefPdf(data)
    const filename = `recon-${refCode.toLowerCase()}.pdf`

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': buffer.byteLength.toString(),
      },
    })
  } catch (err) {
    console.error('PDF generation failed:', err)
    return new NextResponse('PDF generation failed', { status: 500 })
  }
}
