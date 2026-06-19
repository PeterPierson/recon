'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { createRaceAction, updateRaceAction } from '@/lib/actions/races'
import { processGpxAction } from '@/lib/actions/gpx'
import { distanceUnit, elevationUnit, type UnitPreference } from '@/lib/units'

export interface RaceInitialValues {
  name: string
  raceDate: string
  location: string
  discipline: string
  raceDescription: string
  distanceDisplay: string
  elevationDisplay: string
  lapMode: 'total' | 'per_lap'
  lapCount: string
}

interface NewRaceFormProps {
  unitPref: UnitPreference
  userId: string
  sourceUrl?: string | null
  mode?: 'create' | 'edit'
  raceId?: string
  initialValues?: RaceInitialValues
}

type SubmitPhase = 'idle' | 'creating' | 'uploading' | 'processing'

export function NewRaceForm({ unitPref, userId, sourceUrl = null, mode = 'create', raceId, initialValues }: NewRaceFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [, startTransition] = useTransition()

  const [gpxFile, setGpxFile] = useState<File | null>(null)
  const [gpxError, setGpxError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [phase, setPhase] = useState<SubmitPhase>('idle')
  const [lapMode, setLapMode] = useState<'total' | 'per_lap'>(initialValues?.lapMode ?? 'total')

  function handleGpxSelect(file: File) {
    setGpxError(null)
    const lowerName = file.name.toLowerCase()
    if (!lowerName.endsWith('.gpx') && !lowerName.endsWith('.xml')) {
      setGpxError('File must be a .gpx or .xml file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setGpxError('File is too large. Max 10 MB.')
      return
    }
    setGpxFile(file)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)

    setFormError(null)
    setPhase('creating')

    startTransition(async () => {
      const lapCountRaw = lapMode === 'per_lap' ? (data.get('lap_count') as string) : null
      const lapCount = lapCountRaw ? parseInt(lapCountRaw, 10) || null : null

      // Per-lap mode: multiply single-lap values by lap count for totals
      let distanceRaw = (data.get('distance') as string) ?? ''
      let elevationRaw = (data.get('elevation_gain') as string) ?? ''
      if (lapMode === 'per_lap' && lapCount && lapCount > 1) {
        const lapDist = parseFloat(distanceRaw) || 0
        const lapElev = parseFloat(elevationRaw) || 0
        distanceRaw = (lapDist * lapCount).toFixed(1)
        elevationRaw = Math.round(lapElev * lapCount).toString()
      }

      if (mode === 'edit' && raceId) {
        const result = await updateRaceAction({
          raceId,
          name: (data.get('name') as string) ?? '',
          raceDate: (data.get('race_date') as string) || null,
          location: (data.get('location') as string) || null,
          distanceRaw,
          elevationRaw,
          discipline: ((data.get('discipline') as string) || null) as 'mtb' | 'gravel' | null,
          raceDescription: (data.get('race_description') as string) || null,
          lapCount: lapMode === 'per_lap' ? lapCount : null,
          lapMode: lapMode === 'per_lap' ? 'per_lap' : null,
        })
        if ('error' in result) {
          setFormError(result.error)
          setPhase('idle')
          return
        }
        router.push(`/races/${raceId}`)
        return
      }

      const result = await createRaceAction({
        name: (data.get('name') as string) ?? '',
        raceDate: (data.get('race_date') as string) || null,
        location: (data.get('location') as string) || null,
        distanceRaw,
        elevationRaw,
        discipline: ((data.get('discipline') as string) || null) as 'mtb' | 'gravel' | null,
        raceDescription: (data.get('race_description') as string) || null,
        sourceUrl: sourceUrl || null,
        lapCount: lapMode === 'per_lap' ? lapCount : null,
        lapMode: lapMode === 'per_lap' ? 'per_lap' : null,
      })

      if ('error' in result) {
        setFormError(result.error)
        setPhase('idle')
        return
      }

      const { raceId: newRaceId } = result

      if (gpxFile) {
        const storagePath = `${userId}/${newRaceId}.gpx`
        setPhase('uploading')

        const supabase = createClient()
        const { error: uploadErr } = await supabase.storage
          .from('gpx-files')
          .upload(storagePath, gpxFile, { upsert: true, contentType: 'application/gpx+xml' })

        if (!uploadErr) {
          setPhase('processing')
          await processGpxAction(newRaceId, storagePath)
        }
        // GPX errors are soft — race is already created, user can re-upload from brief page
      }

      router.push(`/races/${newRaceId}`)
    })
  }

  const isSubmitting = phase !== 'idle'
  const buttonLabel = mode === 'edit'
    ? (phase !== 'idle' ? 'Saving…' : 'Save changes →')
    : phase === 'creating'
      ? 'Creating…'
      : phase === 'uploading'
        ? 'Uploading GPX…'
        : phase === 'processing'
          ? 'Processing course…'
          : 'Add race →'

  return (
    <form onSubmit={handleSubmit}>
      {formError && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {formError}
        </div>
      )}

      <div className="border border-[#222222]">
        {/* Race name */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="name" className="label mb-3 block">
            Race name *
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={initialValues?.name ?? ''}
            placeholder="e.g. 25 Hours of Frog Hollow"
            disabled={isSubmitting}
            className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
          />
        </div>

        {/* Race date */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="race_date" className="label mb-3 block">
            Race date
          </label>
          <input
            id="race_date"
            name="race_date"
            type="date"
            defaultValue={initialValues?.raceDate ?? ''}
            disabled={isSubmitting}
            className="bg-transparent text-base text-[#f5f5f5] outline-none [color-scheme:dark] focus:text-[#f5f5f5] disabled:opacity-50"
          />
        </div>

        {/* Location */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="location" className="label mb-3 block">
            Location
          </label>
          <input
            id="location"
            name="location"
            type="text"
            defaultValue={initialValues?.location ?? ''}
            placeholder="e.g. Hurricane, UT"
            disabled={isSubmitting}
            className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
          />
        </div>

        {/* Distance / elevation with optional lap mode */}
        <div className="border-b border-[#222222] px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="label">Distance & elevation</span>
            <div className="flex">
              {(['total', 'per_lap'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLapMode(m)}
                  disabled={isSubmitting}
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
              <label htmlFor="distance" className="label mb-2 block">
                {lapMode === 'per_lap' ? `Lap distance (${distanceUnit(unitPref)})` : `Distance (${distanceUnit(unitPref)})`}
              </label>
              <input
                id="distance"
                name="distance"
                type="number"
                step="0.1"
                min="0"
                defaultValue={initialValues?.distanceDisplay ?? ''}
                placeholder="0.0"
                inputMode="decimal"
                disabled={isSubmitting}
                className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
              />
            </div>
            <div>
              <label htmlFor="elevation_gain" className="label mb-2 block">
                {lapMode === 'per_lap' ? `Lap gain (${elevationUnit(unitPref)})` : `Elevation gain (${elevationUnit(unitPref)})`}
              </label>
              <input
                id="elevation_gain"
                name="elevation_gain"
                type="number"
                step="1"
                min="0"
                defaultValue={initialValues?.elevationDisplay ?? ''}
                placeholder="0"
                inputMode="numeric"
                disabled={isSubmitting}
                className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
              />
            </div>
          </div>

          {lapMode === 'per_lap' && (
            <div className="mt-3">
              <label htmlFor="lap_count" className="label mb-2 block">Number of laps</label>
              <input
                id="lap_count"
                name="lap_count"
                type="number"
                step="1"
                min="1"
                defaultValue={initialValues?.lapCount ?? ''}
                placeholder="e.g. 3"
                inputMode="numeric"
                disabled={isSubmitting}
                className="w-32 bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
              />
              <p className="mt-1 mono text-[10px] text-[#4a4a4a]">
                Total distance and elevation are computed from lap values × count.
              </p>
            </div>
          )}
        </div>

        {/* Discipline */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label htmlFor="discipline" className="label mb-3 block">
            Discipline
          </label>
          <div className="flex items-center gap-2">
            <select
              id="discipline"
              name="discipline"
              defaultValue={initialValues?.discipline ?? ''}
              disabled={isSubmitting}
              className="cursor-pointer appearance-none bg-transparent text-base text-[#f5f5f5] outline-none disabled:opacity-50"
            >
              <option value="" className="bg-[#181818]">
                Select discipline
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
        </div>

        {/* Course GPX — create mode only */}
        {mode === 'create' && <div className="border-b border-[#222222] px-5 py-4">
          <label className="label mb-3 block">
            Course GPX{' '}
            <span className="text-[#4a4a4a] normal-case tracking-normal">— optional</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".gpx,.xml,application/gpx+xml,application/xml,text/xml"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleGpxSelect(file)
              e.target.value = ''
            }}
          />
          {gpxFile ? (
            <div className="flex items-center gap-4">
              <span className="mono text-sm text-[#f5f5f5]">{gpxFile.name}</span>
              <button
                type="button"
                onClick={() => { setGpxFile(null); setGpxError(null) }}
                disabled={isSubmitting}
                className="mono text-xs text-[#707070] transition-colors hover:text-[#b8b8b8] disabled:opacity-40"
              >
                ✕ remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
              className="mono text-sm text-[#707070] transition-colors hover:text-[#b8b8b8] disabled:opacity-40"
            >
              ↑ Attach file
            </button>
          )}
          {gpxError && (
            <div className="mono mt-2 text-xs text-[#ff6b6b]">{gpxError}</div>
          )}
          <p className="mt-2 text-xs text-[#4a4a4a]">
            Generates elevation profile and course metrics. Can also be uploaded from the race brief later.
          </p>
        </div>}

        {/* Race description — optional */}
        <div className="px-5 py-4">
          <label htmlFor="race_description" className="label mb-3 block">
            Race description{' '}
            <span className="text-[#4a4a4a] normal-case tracking-normal">— optional</span>
          </label>
          <textarea
            id="race_description"
            name="race_description"
            rows={5}
            defaultValue={initialValues?.raceDescription ?? ''}
            placeholder="Paste race website copy, course notes, or prior-year reports…"
            disabled={isSubmitting}
            className="w-full resize-y bg-transparent text-sm text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] disabled:opacity-50"
          />
          <p className="mt-1 text-xs text-[#4a4a4a]">
            Grounds AI course analysis. Can be added or edited from the race brief at any time.
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-6">
        <button
          type="submit"
          disabled={isSubmitting}
          className="border border-[#ff7a45] px-6 py-2.5 min-h-[44px] text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {buttonLabel}
        </button>
        {!isSubmitting && (
          <Link href={mode === 'edit' && raceId ? `/races/${raceId}` : '/dashboard'} className="link-muted text-sm">
            Cancel
          </Link>
        )}
      </div>
    </form>
  )
}
