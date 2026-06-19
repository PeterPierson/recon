import { NextResponse } from 'next/server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { generateBriefPdf, type BriefData } from './document'
import type { WeatherData } from '@/lib/weather/types'
import type { FuelingPlan } from '@/lib/fueling/types'
import type { ChecklistData } from '@/lib/checklist/types'
import type { UnitPreference } from '@/lib/units'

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
      .select('id, name, race_date, location, discipline')
      .eq('id', id)
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('race_briefs')
      .select('pacing_strategy_json, fueling_plan_json, weather_json, checklist_json, course_analysis_json')
      .eq('race_id', id)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('unit_preference')
      .eq('id', user.id)
      .single(),
  ])

  if (!race) {
    return new NextResponse('Race not found', { status: 404 })
  }

  const courseJson = brief?.course_analysis_json as Record<string, unknown> | null
  const deterministic = courseJson?.deterministic as Record<string, unknown> | undefined
  const profilePoints =
    (deterministic?.profile_points as Array<{ distance_km: number; elevation_m: number }> | undefined) ?? []

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'

  const data: BriefData = {
    race,
    pacing: brief?.pacing_strategy_json as Record<string, unknown> | null,
    fueling: brief?.fueling_plan_json as FuelingPlan | null,
    weather: brief?.weather_json as WeatherData | null,
    checklist: brief?.checklist_json as ChecklistData | null,
    refCode: raceRefCode(race.discipline, race.id),
    profilePoints,
    unitPref,
  }

  try {
    const buffer = await generateBriefPdf(data)
    const filename = `recon-${data.refCode.toLowerCase()}.pdf`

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
