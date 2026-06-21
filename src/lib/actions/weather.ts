'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getForecast, getNormals } from '@/lib/weather/provider'
import { geocodeLocation } from '@/lib/weather/geocode'
import { extractStartCoords } from '@/lib/gpx/parse'
import { interpretWeatherWithAI } from '@/lib/ai/weather-analysis'
import { AI_CONFIG } from '@/lib/ai/config'
import { checkUsageLimit, logUsageEvent } from '@/lib/ai/usage'
import type { WeatherData, LatLon } from '@/lib/weather/types'
import type { Json } from '@/lib/database.types'

const FORECAST_HORIZON_DAYS = 14
const FORECAST_STALE_H = 8
const NORMALS_STALE_DAYS = 7

function daysUntilRace(raceDateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const race = new Date(raceDateStr)
  race.setHours(0, 0, 0, 0)
  return Math.ceil((race.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function isWithinHorizon(raceDateStr: string): boolean {
  const d = daysUntilRace(raceDateStr)
  return d >= 0 && d <= FORECAST_HORIZON_DAYS
}

function isForecastStale(fetchedAt: string): boolean {
  const ageH = (Date.now() - new Date(fetchedAt).getTime()) / (1000 * 60 * 60)
  return ageH > FORECAST_STALE_H
}

function isNormalsStale(fetchedAt: string): boolean {
  const ageDays = (Date.now() - new Date(fetchedAt).getTime()) / (1000 * 60 * 60 * 24)
  return ageDays > NORMALS_STALE_DAYS
}

function shouldRefetch(stored: WeatherData | null, raceDateStr: string): boolean {
  if (!stored) return true

  const withinHorizon = isWithinHorizon(raceDateStr)

  // Boundary crossing: was normals, now within forecast horizon → re-fetch
  if (stored.type === 'normals' && withinHorizon) return true

  if (stored.type === 'forecast') return isForecastStale(stored.fetched_at)
  if (stored.type === 'normals') return isNormalsStale(stored.fetched_at)

  return true
}

export async function fetchWeatherAction(raceId: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: race }, { data: brief }] = await Promise.all([
    supabase
      .from('races')
      .select('id, user_id, race_date, location, gpx_url')
      .eq('id', raceId)
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('race_briefs')
      .select('id, weather_json, course_analysis_json, pacing_strategy_json')
      .eq('race_id', raceId)
      .maybeSingle(),
  ])

  if (!race) return { error: 'Race not found.' }
  if (!race.race_date) return { error: 'Race date is required for weather.' }

  const storedWeather = brief?.weather_json as WeatherData | null

  if (!shouldRefetch(storedWeather, race.race_date)) {
    return { success: true }
  }

  // Resolve coordinates — four-step order:
  // 1. Deterministic JSON (set by GPX upload in Phase 5+)
  // 2. Self-heal: download existing GPX and backfill start_lat/start_lon (one-time fix for old races)
  // 3. Reuse coords already stored in weather_json (avoids re-geocoding on every refresh)
  // 4. Nominatim geocode from race.location text (last resort; result cached in weather_json)
  let coords: LatLon | null = null
  let locationSource: 'gpx' | 'geocoded' = 'geocoded'

  const courseJson = brief?.course_analysis_json as Record<string, unknown> | null
  const deterministic = courseJson?.deterministic as Record<string, unknown> | undefined

  // Step 1: coords already in deterministic JSON
  if (
    deterministic &&
    typeof deterministic.start_lat === 'number' &&
    typeof deterministic.start_lon === 'number'
  ) {
    coords = { lat: deterministic.start_lat, lon: deterministic.start_lon }
    locationSource = 'gpx'
  }

  // Step 2: GPX exists but was uploaded before Phase 5 — download, extract, backfill
  if (!coords && race.gpx_url && brief?.id) {
    try {
      const { data: fileData } = await supabase.storage
        .from('gpx-files')
        .download(race.gpx_url)
      if (fileData) {
        const xml = await fileData.text()
        const startCoords = extractStartCoords(xml)
        if (startCoords) {
          coords = startCoords
          locationSource = 'gpx'
          // Backfill so future fetches skip this step
          await supabase
            .from('race_briefs')
            .update({
              course_analysis_json: {
                ...courseJson,
                deterministic: { ...(deterministic ?? {}), start_lat: startCoords.lat, start_lon: startCoords.lon },
              } as Json,
            })
            .eq('id', brief.id)
        }
      }
    } catch {
      // Non-fatal — fall through to geocoding
    }
  }

  // Step 3: reuse geocoded coords from the previous weather fetch
  if (!coords && storedWeather?.lat && storedWeather?.lon) {
    coords = { lat: storedWeather.lat, lon: storedWeather.lon }
    locationSource = 'geocoded'
  }

  // Step 4: Nominatim geocode (1 req/s limit; Next.js caches this fetch for 24 h)
  if (!coords && race.location) {
    coords = await geocodeLocation(race.location)
    locationSource = 'geocoded'
  }

  if (!coords) {
    return { error: 'Cannot determine race location. Upload a GPX file or add a specific location (City, State).' }
  }

  const withinHorizon = isWithinHorizon(race.race_date)
  const now = new Date().toISOString()
  let weatherData: WeatherData

  try {
    if (withinHorizon) {
      const forecast = await getForecast(coords.lat, coords.lon, race.race_date)

      // AI interpretation: only when real forecast exists.
      // If usage limit is hit, skip silently — weather data without AI insights is still useful.
      const { data: profile } = await supabase.from('profiles').select('tier').eq('id', user.id).maybeSingle()
      const tier = (profile as { tier?: string } | null)?.tier ?? 'free'
      const aiLimit = await checkUsageLimit(supabase, user.id, 'weather-analysis', tier)

      const pacing = brief?.pacing_strategy_json as Record<string, unknown> | null
      const segments = (pacing?.segments as unknown[]) ?? []

      if (aiLimit.allowed) {
        const { claims: aiClaims, usage } = await interpretWeatherWithAI(forecast, segments)
        if (aiClaims.length > 0) {
          forecast.ai_interpretation = aiClaims
        }
        try {
          await logUsageEvent(supabase, user.id, 'weather-analysis', AI_CONFIG.analysisModel, usage.input_tokens, usage.output_tokens)
        } catch { /* intentionally swallowed */ }
      }

      weatherData = {
        type: 'forecast',
        fetched_at: now,
        lat: coords.lat,
        lon: coords.lon,
        location_source: locationSource,
        forecast,
      }
    } else {
      const normals = await getNormals(coords.lat, coords.lon, race.race_date)
      weatherData = {
        type: 'normals',
        fetched_at: now,
        lat: coords.lat,
        lon: coords.lon,
        location_source: locationSource,
        normals,
      }
    }
  } catch (err) {
    return { error: `Weather fetch failed: ${err instanceof Error ? err.message : String(err)}` }
  }

  if (!brief) return { error: 'No brief record found — upload a GPX first.' }

  const { error: updateErr } = await supabase
    .from('race_briefs')
    .update({ weather_json: weatherData as unknown as Json, last_refreshed_at: now })
    .eq('id', brief.id)

  if (updateErr) return { error: `Failed to save weather: ${updateErr.message}` }

  revalidatePath(`/races/${raceId}`)
  return { success: true }
}
