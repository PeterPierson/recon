import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createRace } from '@/lib/actions/races'
import { distanceUnit, elevationUnit, type UnitPreference } from '@/lib/units'

export default async function NewRacePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('unit_preference')
    .eq('id', user.id)
    .single()

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'
  const { error } = await searchParams

  return (
    <div className="max-w-2xl">
      <div className="mb-4 flex items-center gap-3 text-sm">
        <Link href="/dashboard" className="link-muted flex items-center gap-2">
          <span>←</span>
          <span>Races</span>
        </Link>
        <span className="text-[#4a4a4a]">/</span>
        <span className="mono text-xs text-[#707070]">NEW RACE</span>
      </div>

      <div className="mb-12">
        <div className="label mb-4">Manual entry</div>
        <h1 className="display mb-4 text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
          Add a race.
        </h1>
        <p className="leading-relaxed text-[#b8b8b8]">
          Fill in what you know. Distance and elevation are optional — you can add them later.
        </p>
      </div>

      {error && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <form action={createRace}>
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
              className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] focus:text-[#f5f5f5]"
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
              className="bg-transparent text-base text-[#f5f5f5] outline-none [color-scheme:dark] focus:text-[#f5f5f5]"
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
              className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] focus:text-[#f5f5f5]"
            />
          </div>

          {/* Distance and elevation in a row */}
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
                className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] focus:text-[#f5f5f5]"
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
                className="w-full bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] focus:text-[#f5f5f5]"
              />
            </div>
          </div>

          {/* Discipline */}
          <div className="px-5 py-4">
            <label htmlFor="discipline" className="label mb-3 block">
              Discipline
            </label>
            <div className="flex items-center gap-2">
              <select
                id="discipline"
                name="discipline"
                className="bg-transparent text-base text-[#f5f5f5] outline-none appearance-none cursor-pointer"
              >
                <option value="" className="bg-[#181818]">Select discipline</option>
                <option value="mtb" className="bg-[#181818]">MTB</option>
                <option value="gravel" className="bg-[#181818]">Gravel</option>
              </select>
              <span className="text-xs text-[#707070]">▾</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-6">
          <button
            type="submit"
            className="border border-[#ff7a45] px-6 py-2.5 text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
          >
            Add race →
          </button>
          <Link href="/dashboard" className="link-muted text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
