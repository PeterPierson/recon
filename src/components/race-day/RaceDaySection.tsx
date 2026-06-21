'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { upsertRaceDaySetupAction } from '@/lib/actions/race-day'

export interface BikeOption {
  id: string
  name: string
  type: 'mtb' | 'gravel'
  fork_model: string | null
  shock_model: string | null
  tire_size_front: string | null
  tire_size_rear: string | null
  weight_kg: number | null
}

export interface RaceDaySetup {
  bike_id: string | null
  start_time: string | null
}

interface RaceDaySectionProps {
  raceId: string
  bikes: BikeOption[]
  setup: RaceDaySetup | null
}

export function RaceDaySection({ raceId, bikes, setup }: RaceDaySectionProps) {
  const [isPending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaved(false)
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await upsertRaceDaySetupAction(raceId, formData)
      if (result.error) {
        setError(result.error)
      } else {
        setSaved(true)
      }
    })
  }

  return (
    <section className="mb-12">
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-4">
          <span className="mono text-xs text-[#707070]">07</span>
          <h2 className="display text-2xl font-light text-[#f5f5f5]">Race day</h2>
          <span className="mono text-[9px] uppercase tracking-[0.1em] border border-[#ff7a45]/40 text-[#ff7a45] px-1.5 py-0.5">
            Premium · Unlocked
          </span>
        </div>
        <div className="pl-9 text-sm text-[#b8b8b8]">
          Gear call, conditions, wake check, timeline, and drop-bag manifest.
        </div>
      </div>

      {bikes.length === 0 ? (
        <div className="border border-[#222222] p-6 flex items-center justify-between gap-4">
          <p className="text-sm text-[#b8b8b8]">
            Add a bike to your garage to enable the gear call.
          </p>
          <Link
            href="/garage/new"
            className="mono text-xs text-[#ff7a45] border border-[#ff7a45] px-3 py-1.5 min-h-[44px] flex items-center hover:bg-[rgba(255,122,69,0.08)] transition-colors"
          >
            Add bike
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="border border-[#222222] p-6 space-y-6">
            {/* Bike selector */}
            <div>
              <label className="label mb-2 block">Race bike</label>
              <select
                name="bike_id"
                defaultValue={setup?.bike_id ?? ''}
                className="w-full max-w-sm bg-[#0a0a0a] border border-[#2e2e2e] text-[#f5f5f5] text-sm px-3 py-2 focus:outline-none focus:border-[#ff7a45] appearance-none"
              >
                <option value="">— Select a bike —</option>
                {bikes.map((bike) => (
                  <option key={bike.id} value={bike.id}>
                    {bike.name}
                    {bike.type ? ` · ${bike.type.toUpperCase()}` : ''}
                  </option>
                ))}
              </select>
              <div className="mt-1.5">
                <Link
                  href="/garage"
                  className="mono text-[10px] text-[#707070] hover:text-[#b8b8b8] transition-colors"
                >
                  Manage garage →
                </Link>
              </div>
            </div>

            {/* Race start time */}
            <div>
              <label className="label mb-2 block">Race start time</label>
              <input
                type="time"
                name="start_time"
                defaultValue={setup?.start_time ?? ''}
                className="bg-[#0a0a0a] border border-[#2e2e2e] text-[#f5f5f5] text-sm px-3 py-2 focus:outline-none focus:border-[#ff7a45] w-36"
              />
              <p className="mono text-[10px] text-[#707070] mt-1.5">
                Used for timeline and conditions. Leave blank to show relative offsets.
              </p>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <button
                type="submit"
                disabled={isPending}
                className="mono text-xs text-[#ff7a45] border border-[#ff7a45] px-4 py-2 min-h-[44px] hover:bg-[rgba(255,122,69,0.08)] transition-colors disabled:opacity-40"
              >
                {isPending ? 'Saving…' : 'Save'}
              </button>
              {saved && !isPending && (
                <span className="mono text-[10px] text-[#7dd87d]">Saved</span>
              )}
            </div>
          </div>

          {error && (
            <div className="mt-3 border border-[#ff6b6b]/40 p-4">
              <p className="mono text-xs text-[#ff6b6b]">{error}</p>
            </div>
          )}
        </form>
      )}
    </section>
  )
}
