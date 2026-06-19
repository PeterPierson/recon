'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { parseGpx } from '@/lib/gpx/parse'
import type { Json } from '@/lib/database.types'

export async function processGpxAction(raceId: string, storagePath: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  // Verify race ownership
  const { data: race, error: raceErr } = await supabase
    .from('races')
    .select('id, user_id')
    .eq('id', raceId)
    .eq('user_id', user.id)
    .single()

  if (raceErr || !race) {
    return { error: 'Race not found or access denied.' }
  }

  // Reject paths that don't match the expected pattern to prevent path confusion.
  // Storage RLS also enforces this, but explicit checks are clearer.
  const expectedPath = `${user.id}/${raceId}.gpx`
  if (storagePath !== expectedPath) {
    return { error: 'Invalid storage path.' }
  }

  // Download GPX from Supabase Storage
  const { data: fileData, error: dlErr } = await supabase.storage
    .from('gpx-files')
    .download(storagePath)

  if (dlErr || !fileData) {
    return { error: `Failed to read GPX file: ${dlErr?.message}` }
  }

  const xmlContent = await fileData.text()

  let parsed
  try {
    parsed = parseGpx(xmlContent)
  } catch (err) {
    return { error: `GPX parse error: ${err instanceof Error ? err.message : String(err)}` }
  }

  const deterministicJson: Json = {
    distance_km: parsed.distance_km,
    elevation_gain_m: parsed.elevation_gain_m,
    max_grade_pct: parsed.max_grade_pct,
    start_lat: parsed.start_lat,
    start_lon: parsed.start_lon,
    profile_points: parsed.profile_points as unknown as Json,
    climbs: parsed.climbs as unknown as Json,
    descents: parsed.descents as unknown as Json,
  }

  // Upsert race_briefs with deterministic data (clear any stale ai_claims)
  const { data: brief, error: briefErr } = await supabase
    .from('race_briefs')
    .upsert(
      {
        race_id: raceId,
        course_analysis_json: { deterministic: deterministicJson, ai_claims: [] },
        generated_at: null,
        last_refreshed_at: null,
      },
      { onConflict: 'race_id' },
    )
    .select('id')
    .single()

  if (briefErr || !brief) {
    return { error: `Failed to save brief: ${briefErr?.message}` }
  }

  // Clear stale ai_sources since we have fresh GPX data
  await supabase.from('ai_sources').delete().eq('race_brief_id', brief.id)

  // Update race with parsed metrics and storage path
  const { error: updateErr } = await supabase
    .from('races')
    .update({
      distance_km: parsed.distance_km,
      elevation_gain_m: parsed.elevation_gain_m,
      gpx_url: storagePath,
    })
    .eq('id', raceId)

  if (updateErr) {
    return { error: `Failed to update race: ${updateErr.message}` }
  }

  revalidatePath(`/races/${raceId}`)
  return { success: true }
}
