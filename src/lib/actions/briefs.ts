'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { analyzeCourseWithAI } from '@/lib/ai/course-analysis'
import type { CourseAnalysisInput } from '@/lib/ai/course-analysis'
import { AI_CONFIG } from '@/lib/ai/config'
import { checkUsageLimit, logUsageEvent, USAGE_LIMITS } from '@/lib/ai/usage'
import type { Json } from '@/lib/database.types'

export async function saveDescriptionAction(raceId: string, description: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { error } = await supabase
    .from('races')
    .update({ race_description: description || null })
    .eq('id', raceId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath(`/races/${raceId}`)
  return { success: true }
}

export async function runAnalysisAction(raceId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  // Load race (verify ownership) + description
  const { data: race, error: raceErr } = await supabase
    .from('races')
    .select('id, user_id, race_description')
    .eq('id', raceId)
    .eq('user_id', user.id)
    .single()

  if (raceErr || !race) return { error: 'Race not found or access denied.' }

  // Load brief + its deterministic data
  const { data: brief, error: briefErr } = await supabase
    .from('race_briefs')
    .select('id, course_analysis_json, last_refreshed_at')
    .eq('race_id', raceId)
    .single()

  if (briefErr || !brief) {
    return { error: 'No GPX data found. Upload a GPX file before analyzing.' }
  }

  // Rate limit: one AI analysis per 60 seconds per race
  if (brief.last_refreshed_at) {
    const ageMs = Date.now() - new Date(brief.last_refreshed_at).getTime()
    if (ageMs < 60_000) {
      return { error: 'Analysis was just run. Please wait a moment before re-analyzing.' }
    }
  }

  const courseJson = brief.course_analysis_json as Record<string, unknown> | null
  const deterministic = courseJson?.deterministic as Record<string, unknown> | undefined

  if (!deterministic) {
    return { error: 'No deterministic course data found. Re-upload the GPX file.' }
  }

  // Build AI input from stored deterministic data
  const input: CourseAnalysisInput = {
    distance_km: deterministic.distance_km as number,
    elevation_gain_m: deterministic.elevation_gain_m as number,
    max_grade_pct: deterministic.max_grade_pct as number,
    climbs: (deterministic.climbs as CourseAnalysisInput['climbs']) ?? [],
    descents: (deterministic.descents as CourseAnalysisInput['descents']) ?? [],
    raceDescription: race.race_description ?? null,
  }

  // Check monthly AI usage limit before calling the API
  const { data: profile } = await supabase.from('profiles').select('tier').eq('id', user.id).maybeSingle()
  const tier = (profile as { tier?: string } | null)?.tier ?? 'free'
  const limit = await checkUsageLimit(supabase, user.id, 'course-analysis', tier)
  if (!limit.allowed) {
    return {
      error: `You've used your ${USAGE_LIMITS[tier]['course-analysis']} course analyses this month — resets on ${limit.resetDate}.`,
    }
  }

  const { claims, usage } = await analyzeCourseWithAI(input)

  const now = new Date().toISOString()

  // Update brief with new ai_claims
  const { error: updateErr } = await supabase
    .from('race_briefs')
    .update({
      course_analysis_json: {
        deterministic: deterministic as Json,
        ai_claims: claims as unknown as Json,
      },
      generated_at: now,
      last_refreshed_at: now,
    })
    .eq('id', brief.id)

  if (updateErr) return { error: `Failed to save analysis: ${updateErr.message}` }

  // Log usage event — best-effort, never fails the request
  try {
    await logUsageEvent(supabase, user.id, 'course-analysis', AI_CONFIG.analysisModel, usage.input_tokens, usage.output_tokens)
  } catch { /* intentionally swallowed */ }

  // Mirror sources into ai_sources table (delete old, insert new)
  await supabase.from('ai_sources').delete().eq('race_brief_id', brief.id)

  if (claims.length > 0) {
    const sourceRows = claims.flatMap((claim) =>
      claim.evidence.map((ev) => ({
        race_brief_id: brief.id,
        claim_id: claim.claim_id,
        source_type: ev.source,
        source_url: ev.url ?? null,
        excerpt: ev.excerpt,
        confidence: claim.confidence,
      })),
    )
    if (sourceRows.length > 0) {
      await supabase.from('ai_sources').insert(sourceRows)
    }
  }

  revalidatePath(`/races/${raceId}`)
  return { success: true, claimsCount: claims.length }
}
