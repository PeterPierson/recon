'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { fetchRacePage, type ThirdPartyViewer } from '@/lib/fetch/page'
import { extractRaceFields, toMetricDistance, toMetricElevation, type ExtractionResult } from '@/lib/ai/extract'
import { createRaceAction } from '@/lib/actions/races'
import { processGpxAction } from '@/lib/actions/gpx'
import type { Json } from '@/lib/database.types'

export interface ImportActionResult {
  status: 'extracted'
  fields: ExtractionResult
  // Deterministic metric conversions (null if unit was ambiguous)
  distance_km: number | null
  elevation_gain_m: number | null
  gpxDirectUrl: string | null       // first direct .gpx link from href scan
  thirdPartyViewer: ThirdPartyViewer | null
  pageText: string
  sourceUrl: string
}

export interface ImportFailResult {
  status: 'failed' | 'shell'
  sourceUrl: string
  message: string
}

export async function importRaceAction(
  url: string,
): Promise<ImportActionResult | ImportFailResult> {
  // Validate URL
  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    return { status: 'failed', sourceUrl: url, message: 'Invalid URL.' }
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return { status: 'failed', sourceUrl: url, message: 'URL must start with http:// or https://.' }
  }

  const fetchResult = await fetchRacePage(url)

  if (fetchResult.status === 'error') {
    return { status: 'failed', sourceUrl: url, message: fetchResult.reason }
  }

  if (fetchResult.status === 'shell') {
    return {
      status: 'shell',
      sourceUrl: url,
      message:
        'The page loaded but contained almost no text — it likely requires JavaScript to render. Enter the race manually; the URL will be saved.',
    }
  }

  const { text, gpxLinks, thirdPartyViewers } = fetchResult

  const fields = await extractRaceFields(text, url)

  // Merge AI-spotted GPX URL (secondary) with href-scan results (primary)
  const gpxDirectUrl =
    gpxLinks[0] ??
    (fields.gpx_url.value && fields.gpx_url.value.startsWith('http')
      ? fields.gpx_url.value
      : null)

  const distance_km = toMetricDistance(fields.distance.value, fields.distance.unit)
  const elevation_gain_m = toMetricElevation(fields.elevation_gain.value, fields.elevation_gain.unit)

  return {
    status: 'extracted',
    fields,
    distance_km,
    elevation_gain_m,
    gpxDirectUrl,
    thirdPartyViewer: thirdPartyViewers[0] ?? null,
    pageText: text,
    sourceUrl: url,
  }
}

export interface ConfirmImportInput {
  name: string
  raceDate: string | null
  location: string | null
  distanceRaw: string
  elevationRaw: string
  discipline: 'mtb' | 'gravel' | null
  raceDescription: string | null
  sourceUrl: string
  importJson: ExtractionResult
  gpxDownloadUrl: string | null
  lapCount?: number | null
  lapMode?: 'per_lap' | 'total' | null
}

export async function confirmImportAction(
  input: ConfirmImportInput,
): Promise<{ raceId: string } | { error: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  // Create the race using the existing creation path
  const createResult = await createRaceAction({
    name: input.name,
    raceDate: input.raceDate,
    location: input.location,
    distanceRaw: input.distanceRaw,
    elevationRaw: input.elevationRaw,
    discipline: input.discipline,
    raceDescription: input.raceDescription,
    sourceUrl: input.sourceUrl,
    lapCount: input.lapCount ?? null,
    lapMode: input.lapMode ?? null,
  })

  if ('error' in createResult) return { error: createResult.error }

  const { raceId, userId } = createResult

  // Write import metadata: source_url, fetch_status, import_json
  await supabase
    .from('races')
    .update({
      source_url: input.sourceUrl,
      fetch_status: 'fetched',
      import_json: input.importJson as unknown as Json,
    })
    .eq('id', raceId)

  // Auto-attach GPX if a direct link was found
  if (input.gpxDownloadUrl) {
    try {
      const gpxRes = await fetch(input.gpxDownloadUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(15_000),
      })

      if (gpxRes.ok) {
        const gpxBuffer = await gpxRes.arrayBuffer()
        const storagePath = `${userId}/${raceId}.gpx`

        const { error: uploadErr } = await supabase.storage
          .from('gpx-files')
          .upload(storagePath, gpxBuffer, {
            upsert: true,
            contentType: 'application/gpx+xml',
          })

        if (!uploadErr) {
          // Reuse Phase 2 pipeline — downloads from storage, parses, updates race metrics
          await processGpxAction(raceId, storagePath)
        }
      }
    } catch {
      // GPX download failed — soft failure, race is created, brief page handles manual upload
    }
  }

  return { raceId }
}
