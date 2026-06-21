'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { importRaceAction, confirmImportAction, type ImportActionResult } from '@/lib/actions/import'
import { processGpxAction } from '@/lib/actions/gpx'
import { createClient } from '@/lib/supabase/client'
import { kmToMi, mToFt, distanceUnit, elevationUnit, type UnitPreference } from '@/lib/units'
import type { MeasurementExtraction, FieldExtraction } from '@/lib/ai/extract'

interface ImportFlowProps {
  unitPref: UnitPreference
  userId: string
}

type Phase = 'url-input' | 'review'

// ── URL input phase ──────────────────────────────────────────────────────────
//
// TODO (post-v1, post-premium): race discovery / search
//
// The current UX requires the user to already have a URL. Two future input modes to consider:
//
// (1) Web-search layer — user types a race name, a search API (e.g. Brave Search, Google
//     Custom Search) returns ranked candidate URLs, the user confirms which result is their
//     race, then the normal fetch+extract pipeline runs. IMPORTANT: never auto-pick a result;
//     the user must choose. Depends on the headless-browser fetch tier (see src/lib/fetch/page.ts)
//     because many race sites are JS-rendered and a static fetch would return a shell.
//
// (2) Shared normalized race database (the stronger long-term play) — every imported race is
//     written to a shared races table (separate from the per-user races table) after the user
//     confirms it. Future searches hit this cache first: instant results, no fetch needed.
//     The database grows with usage, improving result quality over time. Live web search is the
//     fallback for races not yet in the cache. This is the spec's strategic flywheel — the more
//     people use Recon, the better it gets for everyone. Implement only after the per-user
//     import pipeline is stable and there's real usage to seed the shared DB.

function UrlInputPhase({
  onResult,
}: {
  onResult: (result: ImportActionResult) => void
}) {
  const [url, setUrl] = useState('')
  const [isPending, startTransition] = useTransition()
  const [fetchPhase, setFetchPhase] = useState<'fetching' | 'extracting' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  function handleFetch() {
    setError(null)
    setFailedUrl(null)
    setFetchPhase('fetching')

    startTransition(async () => {
      const result = await importRaceAction(url.trim())

      if (result.status === 'extracted') {
        onResult(result)
      } else {
        setError(result.message)
        setFailedUrl(result.sourceUrl)
        setFetchPhase(null)
      }
    })
  }

  const isLoading = isPending || fetchPhase !== null

  return (
    <div>
      <div className="border border-[#222222]">
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="import-url" className="label mb-3 block">
            Race URL
          </label>
          <input
            id="import-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && url.trim()) handleFetch() }}
            placeholder="https://bikereg.com/…"
            disabled={isLoading}
            className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] disabled:opacity-50"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-6">
        <button
          onClick={handleFetch}
          disabled={isLoading || !url.trim()}
          className="border border-[#ff7a45] px-6 py-2.5 min-h-[44px] text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {fetchPhase === 'fetching'
            ? 'Fetching page…'
            : fetchPhase === 'extracting'
              ? 'Extracting fields…'
              : isPending
                ? 'Working…'
                : 'Fetch race →'}
        </button>
        <Link href="/dashboard" className="link-muted text-sm">
          Cancel
        </Link>
      </div>

      {error && (
        <div className="mt-6 border border-[#2e2e2e] px-5 py-4">
          <div className="mono mb-3 text-xs text-[#ff6b6b]">{error}</div>
          <Link
            href={`/races/new${failedUrl ? `?url=${encodeURIComponent(failedUrl)}` : ''}`}
            className="mono text-xs text-[#707070] transition-colors hover:text-[#b8b8b8]"
          >
            Enter manually →
          </Link>
        </div>
      )}

      <p className="mt-6 text-xs text-[#4a4a4a]">
        Works with static race pages. JS-heavy or login-required pages fall back to manual entry.
      </p>
    </div>
  )
}

// ── Field display helpers ────────────────────────────────────────────────────

function SourceExcerpt({ excerpt }: { excerpt: string | null }) {
  if (!excerpt) return null
  return (
    <div className="mt-1.5 flex gap-1.5 text-xs">
      <span className="flex-shrink-0 text-[#ff7a45]">↳</span>
      <span className="text-[#707070]">"{excerpt}"</span>
    </div>
  )
}

function FieldNote({ text }: { text: string }) {
  return <div className="mono mt-1 text-[10px] text-[#4a4a4a]">{text}</div>
}

// ── Review phase ─────────────────────────────────────────────────────────────

function validateGpxFile(file: File): string | null {
  const lower = file.name.toLowerCase()
  if (!lower.endsWith('.gpx') && !lower.endsWith('.xml')) return 'File must be a .gpx or .xml file.'
  if (file.size > 10 * 1024 * 1024) return 'File is too large. Max 10 MB.'
  return null
}

function ReviewPhase({
  result,
  unitPref,
  userId,
  onBack,
}: {
  result: ImportActionResult
  unitPref: UnitPreference
  userId: string
  onBack: () => void
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<string | null>(null)
  const [lapMode, setLapMode] = useState<'total' | 'per_lap'>('total')
  const [pendingGpxFile, setPendingGpxFile] = useState<File | null>(null)
  const [gpxError, setGpxError] = useState<string | null>(null)
  const [gpxUploadState, setGpxUploadState] = useState<'idle' | 'uploading' | 'error'>('idle')
  const gpxInputRef = useRef<HTMLInputElement>(null)

  const { fields, distance_km, elevation_gain_m, gpxDirectUrl, thirdPartyViewer, pageText, sourceUrl } = result

  // Pre-fill display-unit values from converted metric (convert back to display units for the form)
  const displayDistanceRaw =
    distance_km !== null
      ? unitPref === 'imperial'
        ? kmToMi(distance_km).toFixed(1)
        : distance_km.toFixed(1)
      : ''

  const displayElevationRaw =
    elevation_gain_m !== null
      ? unitPref === 'imperial'
        ? Math.round(mToFt(elevation_gain_m)).toString()
        : Math.round(elevation_gain_m).toString()
      : ''

  function handleConfirm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setFormError(null)

    startTransition(async () => {
      const lapCountRaw = lapMode === 'per_lap' ? (data.get('lap_count') as string) : null
      const lapCount = lapCountRaw ? parseInt(lapCountRaw, 10) || null : null

      let distanceRaw = (data.get('distance') as string) ?? ''
      let elevationRaw = (data.get('elevation_gain') as string) ?? ''
      if (lapMode === 'per_lap' && lapCount && lapCount > 1) {
        const lapDist = parseFloat(distanceRaw) || 0
        const lapElev = parseFloat(elevationRaw) || 0
        distanceRaw = (lapDist * lapCount).toFixed(1)
        elevationRaw = Math.round(lapElev * lapCount).toString()
      }

      const result2 = await confirmImportAction({
        name: (data.get('name') as string) ?? '',
        raceDate: (data.get('race_date') as string) || null,
        location: (data.get('location') as string) || null,
        distanceRaw,
        elevationRaw,
        discipline: ((data.get('discipline') as string) || null) as 'mtb' | 'gravel' | null,
        raceDescription: (data.get('race_description') as string) || null,
        sourceUrl,
        importJson: fields,
        gpxDownloadUrl: gpxDirectUrl,
        lapCount: lapMode === 'per_lap' ? lapCount : null,
        lapMode: lapMode === 'per_lap' ? 'per_lap' : null,
      })

      if ('error' in result2) {
        setFormError(result2.error)
        return
      }

      const { raceId } = result2

      if (pendingGpxFile) {
        setGpxUploadState('uploading')
        const supabase = createClient()
        const storagePath = `${userId}/${raceId}.gpx`
        const { error: uploadErr } = await supabase.storage
          .from('gpx-files')
          .upload(storagePath, pendingGpxFile, { upsert: true, contentType: 'application/gpx+xml' })
        if (uploadErr) {
          setGpxUploadState('error')
          setFormError('Race created, but the course file couldn\'t be uploaded — you can add it from the brief.')
          await new Promise(r => setTimeout(r, 2500))
        } else {
          const parseResult = await processGpxAction(raceId, storagePath)
          if (parseResult?.error) {
            setGpxUploadState('error')
            setFormError('Race created, but the course file couldn\'t be processed — you can add it from the brief.')
            await new Promise(r => setTimeout(r, 2500))
          }
        }
      }

      router.push(`/races/${raceId}`)
    })
  }

  const distUnit = distanceUnit(unitPref)
  const eleUnit = elevationUnit(unitPref)

  return (
    <form onSubmit={handleConfirm}>
      {/* Import header */}
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={isPending}
          className="mono text-xs text-[#707070] transition-colors hover:text-[#b8b8b8] disabled:opacity-40"
        >
          ← Back
        </button>
        <span className="text-[#4a4a4a]">/</span>
        <span className="mono truncate text-xs text-[#4a4a4a]">{sourceUrl}</span>
      </div>

      {/* GPX status */}
      {gpxDirectUrl && (
        <div className="mb-5 border border-[#2e2e2e] px-4 py-3">
          <div className="flex items-start gap-2 text-xs">
            <span className="text-[#ff7a45]">↳</span>
            <span className="text-[#b8b8b8]">
              GPX found — will be auto-attached and processed on confirm.
            </span>
          </div>
        </div>
      )}
      {thirdPartyViewer && !gpxDirectUrl && (
        <div className="mb-5 border border-[#2e2e2e] px-4 py-3">
          <div className="flex items-start gap-2 text-xs">
            <span className="text-[#ff7a45]">↳</span>
            <div>
              <span className="text-[#b8b8b8]">
                GPX found on{' '}
                <span className="capitalize">{thirdPartyViewer.platform}</span> — download it from{' '}
                <a
                  href={thirdPartyViewer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#707070] underline decoration-[#4a4a4a] hover:text-[#b8b8b8]"
                >
                  {thirdPartyViewer.platform} ↗
                </a>{' '}
                and upload from the race brief.
              </span>
            </div>
          </div>
        </div>
      )}

      {!gpxDirectUrl && !thirdPartyViewer && (
        <div className="mb-5 border border-[#2e2e2e] px-4 py-3">
          <div className="label mb-2">Course file</div>
          <input
            ref={gpxInputRef}
            type="file"
            accept=".gpx,.xml,application/gpx+xml,application/xml,text/xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const err = validateGpxFile(file)
              if (err) { setGpxError(err); return }
              setGpxError(null)
              setPendingGpxFile(file)
              e.target.value = ''
            }}
          />
          {pendingGpxFile ? (
            <div className="flex items-center gap-3">
              <span className="mono text-xs text-[#b8b8b8]">{pendingGpxFile.name}</span>
              <button
                type="button"
                onClick={() => setPendingGpxFile(null)}
                disabled={isPending}
                className="mono text-xs text-[#707070] transition-colors hover:text-[#b8b8b8] disabled:opacity-40"
              >
                × Remove
              </button>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-xs text-[#707070]">
                No course file found — attach your GPX (optional).
              </p>
              <button
                type="button"
                onClick={() => gpxInputRef.current?.click()}
                disabled={isPending}
                className="mono text-xs text-[#707070] transition-colors hover:text-[#b8b8b8] disabled:opacity-40"
              >
                ↑ Browse GPX…
              </button>
            </div>
          )}
          {gpxError && <div className="mono mt-2 text-xs text-[#ff6b6b]">{gpxError}</div>}
        </div>
      )}

      {formError && (
        <div className="mb-5 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {formError}
        </div>
      )}

      <div className="border border-[#222222]">
        {/* Race name */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="r-name" className="label mb-3 block">
            Race name *
          </label>
          <input
            id="r-name"
            name="name"
            type="text"
            required
            defaultValue={fields.name.value ?? ''}
            disabled={isPending}
            placeholder="Not found — enter manually"
            className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] disabled:opacity-50"
          />
          <SourceExcerpt excerpt={fields.name.source_excerpt} />
          {!fields.name.value && <FieldNote text="Not found on page" />}
        </div>

        {/* Race date */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="r-date" className="label mb-3 block">
            Race date
          </label>
          <input
            id="r-date"
            name="race_date"
            type="date"
            defaultValue={fields.race_date.value ?? ''}
            disabled={isPending}
            className="bg-transparent text-base text-[#f5f5f5] outline-none [color-scheme:dark] disabled:opacity-50"
          />
          <SourceExcerpt excerpt={fields.race_date.source_excerpt} />
          {!fields.race_date.value && <FieldNote text="Not found on page" />}
        </div>

        {/* Location */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="r-location" className="label mb-3 block">
            Location
          </label>
          <input
            id="r-location"
            name="location"
            type="text"
            defaultValue={fields.location.value ?? ''}
            disabled={isPending}
            placeholder="Not found — enter manually"
            className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] disabled:opacity-50"
          />
          <SourceExcerpt excerpt={fields.location.source_excerpt} />
          {!fields.location.value && <FieldNote text="Not found on page" />}
        </div>

        {/* Distance + elevation with lap toggle */}
        <div className="border-b border-[#222222] px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="label">Distance & elevation</span>
            <div className="flex">
              {(['total', 'per_lap'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLapMode(m)}
                  disabled={isPending}
                  className="mono text-[10px] px-2.5 py-1 border transition-colors disabled:opacity-40"
                  style={{
                    borderColor: lapMode === m ? '#ff7a45' : '#2e2e2e',
                    color: lapMode === m ? '#ff7a45' : '#707070',
                    background: lapMode === m ? 'rgba(255,122,69,0.08)' : 'transparent',
                    marginRight: m === 'total' ? '-1px' : 0,
                  }}
                >
                  {m === 'total' ? 'Total' : 'Per lap'}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="r-distance" className="label mb-2 block">
                {lapMode === 'per_lap' ? `Lap distance (${distUnit})` : `Distance (${distUnit})`}
              </label>
              <input
                id="r-distance"
                name="distance"
                type="number"
                step="0.1"
                min="0"
                defaultValue={displayDistanceRaw}
                disabled={isPending}
                placeholder="—"
                inputMode="decimal"
                className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] disabled:opacity-50"
              />
              <SourceExcerpt excerpt={fields.distance.source_excerpt} />
              {fields.distance.value !== null && distance_km === null && (
                <FieldNote text={`Unit unclear ("${fields.distance.unit ?? '?'}") — verify and re-enter`} />
              )}
            </div>
            <div>
              <label htmlFor="r-elevation" className="label mb-2 block">
                {lapMode === 'per_lap' ? `Lap gain (${eleUnit})` : `Elevation gain (${eleUnit})`}
              </label>
              <input
                id="r-elevation"
                name="elevation_gain"
                type="number"
                step="1"
                min="0"
                defaultValue={displayElevationRaw}
                disabled={isPending}
                placeholder="—"
                inputMode="numeric"
                className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] disabled:opacity-50"
              />
              <SourceExcerpt excerpt={fields.elevation_gain.source_excerpt} />
            </div>
          </div>
          {lapMode === 'per_lap' && (
            <div className="mt-3">
              <label htmlFor="r-lap-count" className="label mb-2 block">Number of laps</label>
              <input
                id="r-lap-count"
                name="lap_count"
                type="number"
                step="1"
                min="1"
                placeholder="e.g. 3"
                inputMode="numeric"
                disabled={isPending}
                className="w-32 bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] disabled:opacity-50"
              />
              <p className="mt-1 mono text-[10px] text-[#4a4a4a]">Total = lap values × count</p>
            </div>
          )}
        </div>

        {/* Discipline */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="r-discipline" className="label mb-3 block">
            Discipline
          </label>
          <div className="flex items-center gap-2">
            <select
              id="r-discipline"
              name="discipline"
              defaultValue={fields.discipline.value ?? ''}
              disabled={isPending}
              className="cursor-pointer appearance-none bg-transparent text-base text-[#f5f5f5] outline-none disabled:opacity-50"
            >
              <option value="" className="bg-[#181818]">
                {fields.discipline.value ? '' : 'Not found — select'}
              </option>
              <option value="mtb" className="bg-[#181818]">
                MTB
              </option>
              <option value="gravel" className="bg-[#181818]">
                Gravel
              </option>
            </select>
            <span className="text-xs text-[#9a9a9a]">▾</span>
          </div>
          <SourceExcerpt excerpt={fields.discipline.source_excerpt} />
          {!fields.discipline.value && <FieldNote text="Not found on page" />}
        </div>

        {/* Race description — pre-filled with page text */}
        <div className="px-5 py-4">
          <label htmlFor="r-description" className="label mb-3 block">
            Race description
          </label>
          <p className="mb-2 text-xs text-[#4a4a4a]">
            Pre-filled with page text. Edit to keep only what's useful for AI course analysis.
          </p>
          <textarea
            id="r-description"
            name="race_description"
            rows={8}
            defaultValue={pageText}
            disabled={isPending}
            className="w-full resize-y bg-transparent text-sm text-[#f5f5f5] outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-6">
        <button
          type="submit"
          disabled={isPending || gpxUploadState === 'uploading' || gpxUploadState === 'error'}
          className="border border-[#ff7a45] px-6 py-2.5 min-h-[44px] text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending
            ? 'Creating race…'
            : gpxUploadState === 'uploading'
              ? 'Attaching course file…'
              : gpxUploadState === 'error'
                ? 'Redirecting…'
                : 'Confirm and create race →'}
        </button>
        {!isPending && (
          <button
            type="button"
            onClick={onBack}
            className="link-muted text-sm"
          >
            Back
          </button>
        )}
      </div>
    </form>
  )
}

// ── Root component ───────────────────────────────────────────────────────────

export function ImportFlow({ unitPref, userId }: ImportFlowProps) {
  const [phase, setPhase] = useState<Phase>('url-input')
  const [importResult, setImportResult] = useState<ImportActionResult | null>(null)

  if (phase === 'review' && importResult) {
    return (
      <ReviewPhase
        result={importResult}
        unitPref={unitPref}
        userId={userId}
        onBack={() => {
          setPhase('url-input')
          setImportResult(null)
        }}
      />
    )
  }

  return (
    <UrlInputPhase
      onResult={(result) => {
        setImportResult(result)
        setPhase('review')
      }}
    />
  )
}
