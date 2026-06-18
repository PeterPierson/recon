'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { createRaceAction } from '@/lib/actions/races'
import { processGpxAction } from '@/lib/actions/gpx'
import { distanceUnit, elevationUnit, type UnitPreference } from '@/lib/units'

interface NewRaceFormProps {
  unitPref: UnitPreference
  userId: string
  sourceUrl?: string | null
}

type SubmitPhase = 'idle' | 'creating' | 'uploading' | 'processing'

export function NewRaceForm({ unitPref, userId, sourceUrl = null }: NewRaceFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [, startTransition] = useTransition()

  const [gpxFile, setGpxFile] = useState<File | null>(null)
  const [gpxError, setGpxError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [phase, setPhase] = useState<SubmitPhase>('idle')

  function handleGpxSelect(file: File) {
    setGpxError(null)
    if (!file.name.toLowerCase().endsWith('.gpx')) {
      setGpxError('File must be a .gpx file.')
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
      const result = await createRaceAction({
        name: (data.get('name') as string) ?? '',
        raceDate: (data.get('race_date') as string) || null,
        location: (data.get('location') as string) || null,
        distanceRaw: (data.get('distance') as string) ?? '',
        elevationRaw: (data.get('elevation_gain') as string) ?? '',
        discipline: ((data.get('discipline') as string) || null) as 'mtb' | 'gravel' | null,
        raceDescription: (data.get('race_description') as string) || null,
        sourceUrl: sourceUrl || null,
      })

      if ('error' in result) {
        setFormError(result.error)
        setPhase('idle')
        return
      }

      const { raceId } = result

      if (gpxFile) {
        const storagePath = `${userId}/${raceId}.gpx`
        setPhase('uploading')

        const supabase = createClient()
        const { error: uploadErr } = await supabase.storage
          .from('gpx-files')
          .upload(storagePath, gpxFile, { upsert: true, contentType: 'application/gpx+xml' })

        if (!uploadErr) {
          setPhase('processing')
          await processGpxAction(raceId, storagePath)
        }
        // GPX errors are soft — race is already created, user can re-upload from brief page
      }

      router.push(`/races/${raceId}`)
    })
  }

  const isSubmitting = phase !== 'idle'
  const buttonLabel =
    phase === 'creating'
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
            placeholder="e.g. Hurricane, UT"
            disabled={isSubmitting}
            className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
          />
        </div>

        {/* TODO (Phase 5/8): add "Number of laps" field here (integer, optional, null = single-loop).
            Drives per-lap fueling calc (Phase 5) and drop bag manifest + mid-race adjuster (Phase 8).
            Store as races.laps integer null; treat null as 1 when calculating. */}

        {/* Distance and elevation */}
        <div className="grid grid-cols-2 border-b border-[#222222]">
          <div className="border-r border-[#222222] px-5 py-4">
            <label htmlFor="distance" className="label mb-3 block">
              Distance ({distanceUnit(unitPref)})
            </label>
            <input
              id="distance"
              name="distance"
              type="number"
              step="0.1"
              min="0"
              placeholder="0.0"
              inputMode="decimal"
              disabled={isSubmitting}
              className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
            />
          </div>
          <div className="px-5 py-4">
            <label htmlFor="elevation_gain" className="label mb-3 block">
              Elevation gain ({elevationUnit(unitPref)})
            </label>
            <input
              id="elevation_gain"
              name="elevation_gain"
              type="number"
              step="1"
              min="0"
              placeholder="0"
              inputMode="numeric"
              disabled={isSubmitting}
              className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] disabled:opacity-50"
            />
          </div>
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

        {/* Course GPX — optional */}
        <div className="border-b border-[#222222] px-5 py-4">
          <label className="label mb-3 block">
            Course GPX{' '}
            <span className="text-[#4a4a4a] normal-case tracking-normal">— optional</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".gpx,application/gpx+xml"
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
        </div>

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
          className="border border-[#ff7a45] px-6 py-2.5 text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {buttonLabel}
        </button>
        {!isSubmitting && (
          <Link href="/dashboard" className="link-muted text-sm">
            Cancel
          </Link>
        )}
      </div>
    </form>
  )
}
