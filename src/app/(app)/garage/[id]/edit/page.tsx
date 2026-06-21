import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { updateBikeAction, deleteBikeAction } from '@/lib/actions/bikes'
import { pressureToDisplay, weightToDisplay, weightUnit, type UnitPreference } from '@/lib/units'

type BikeRow = {
  id: string
  name: string
  type: 'mtb' | 'gravel'
  fork_model: string | null
  shock_model: string | null
  tire_size_front: string | null
  tire_size_rear: string | null
  tire_pressure_front_kpa: number | null
  tire_pressure_rear_kpa: number | null
  weight_kg: number | null
}

export default async function EditBikePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ error?: string; saved?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { id } = await params
  const { error, saved } = await searchParams

  const [bikeResult, { data: profile }] = await Promise.all([
    // bikes is not in database.types.ts yet (added in migration 005 — regenerate after applying)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from('bikes')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single() as Promise<{ data: BikeRow | null }>,
    supabase.from('profiles').select('unit_preference').eq('id', user.id).single(),
  ])

  const bike = bikeResult.data
  if (!bike) notFound()

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'
  const wUnit = weightUnit(unitPref)

  const updateAction = updateBikeAction.bind(null, id)

  return (
    <div className="max-w-2xl">
      <div className="mb-4 flex items-center gap-3 text-sm">
        <Link href="/garage" className="link-muted flex items-center gap-2">
          <span>←</span>
          <span>Garage</span>
        </Link>
        <span className="text-[#6e6e6e]">/</span>
        <span className="mono text-xs text-[#9a9a9a]">EDIT</span>
      </div>

      <div className="mb-10">
        <div className="label mb-3">Edit bike</div>
        <h1
          style={{
            fontFamily: "'Inter Tight', sans-serif",
            fontWeight: 300,
            fontSize: '32px',
            color: '#f5f5f5',
            lineHeight: 1.1,
          }}
        >
          {bike.name}
        </h1>
      </div>

      {saved && (
        <div className="mb-6 border border-[#7dd87d]/30 bg-[#7dd87d]/5 px-4 py-3 text-sm text-[#7dd87d]">
          Saved.
        </div>
      )}
      {error && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <form action={updateAction}>
        {/* Hidden unit preference so the server action knows how to parse display values */}
        <input type="hidden" name="unit_preference" value={unitPref} />

        <div className="label mb-3">Bike</div>
        <div className="mb-8 border border-[#222222]">
          <BikeField label="Name" name="name" required defaultValue={bike.name} />
          <div className="border-b border-[#222222] px-4 py-4">
            <div className="label mb-2">Type</div>
            <div className="flex gap-6">
              {(['mtb', 'gravel'] as const).map((t) => (
                <label key={t} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value={t}
                    defaultChecked={bike.type === t}
                    className="accent-[#ff7a45]"
                  />
                  <span
                    className="text-sm"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#b8b8b8',
                      textTransform: 'uppercase',
                      fontSize: '11px',
                    }}
                  >
                    {t}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <BikeField
            label={`Bike weight (${wUnit})`}
            name="bike_weight"
            defaultValue={weightToDisplay(bike.weight_kg, unitPref) || undefined}
            placeholder={wUnit === 'lbs' ? 'e.g. 26.5' : 'e.g. 12.0'}
            inputMode="decimal"
            optional
          />
          <BikeField
            label="Fork model"
            name="fork_model"
            defaultValue={bike.fork_model ?? undefined}
            placeholder="e.g. Fox 34 Factory 120mm"
            optional
          />
          <BikeField
            label="Shock model"
            name="shock_model"
            defaultValue={bike.shock_model ?? undefined}
            placeholder="Leave blank for hardtail"
            optional
            last
          />
        </div>

        <div className="label mb-3">Tires &amp; baseline pressures</div>
        <div className="mb-10 border border-[#222222]">
          <BikeField
            label="Front tire size"
            name="tire_size_front"
            defaultValue={bike.tire_size_front ?? undefined}
            placeholder="MTB: 2.35 or 29×2.35 · Gravel: 700×40 or 40mm"
            optional
          />
          <BikeField
            label="Front pressure (psi)"
            name="tire_pressure_front"
            defaultValue={pressureToDisplay(bike.tire_pressure_front_kpa) || undefined}
            placeholder="e.g. 22.0"
            inputMode="decimal"
            optional
          />
          <BikeField
            label="Rear tire size"
            name="tire_size_rear"
            defaultValue={bike.tire_size_rear ?? undefined}
            placeholder="MTB: 2.4 or 29×2.4 · Gravel: 700×42 or 42mm"
            optional
          />
          <BikeField
            label="Rear pressure (psi)"
            name="tire_pressure_rear"
            defaultValue={pressureToDisplay(bike.tire_pressure_rear_kpa) || undefined}
            placeholder="e.g. 24.0"
            inputMode="decimal"
            optional
            last
          />
        </div>

        <button
          type="submit"
          className="w-full border border-[#ff7a45] bg-[#ff7a45]/10 px-6 py-3 text-sm text-[#ff7a45] transition-colors hover:bg-[#ff7a45]/20 mb-4"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          Save changes
        </button>
      </form>

      <form action={deleteBikeAction.bind(null, id)}>
        <button
          type="submit"
          className="w-full border border-[#2e2e2e] px-6 py-3 text-sm text-[#4a4a4a] transition-colors hover:border-[#ff6b6b]/40 hover:text-[#ff6b6b]"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          Delete bike
        </button>
      </form>
    </div>
  )
}

function BikeField({
  label,
  name,
  required,
  optional,
  defaultValue,
  placeholder,
  inputMode,
  last,
}: {
  label: string
  name: string
  required?: boolean
  optional?: boolean
  defaultValue?: string
  placeholder?: string
  inputMode?: 'decimal' | 'text'
  last?: boolean
}) {
  return (
    <div className={`px-4 py-4 ${last ? '' : 'border-b border-[#222222]'}`}>
      <div className="label mb-2">
        {label}
        {optional && <span className="ml-2 text-[#3a3a3a]">optional</span>}
      </div>
      <input
        type="text"
        name={name}
        required={required}
        defaultValue={defaultValue ?? ''}
        placeholder={placeholder}
        inputMode={inputMode}
        className="w-full bg-transparent text-sm text-[#f5f5f5] placeholder-[#3a3a3a] outline-none"
      />
    </div>
  )
}
