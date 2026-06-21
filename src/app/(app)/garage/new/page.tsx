import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createBikeAction } from '@/lib/actions/bikes'
import { type UnitPreference, weightUnit } from '@/lib/units'

export default async function NewBikePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ error }, { data: profile }] = await Promise.all([
    searchParams,
    supabase.from('profiles').select('unit_preference').eq('id', user.id).single(),
  ])

  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'

  return (
    <div className="max-w-2xl">
      <div className="mb-4 flex items-center gap-3 text-sm">
        <Link href="/garage" className="link-muted flex items-center gap-2">
          <span>←</span>
          <span>Garage</span>
        </Link>
        <span className="text-[#6e6e6e]">/</span>
        <span className="mono text-xs text-[#9a9a9a]">NEW BIKE</span>
      </div>

      <div className="mb-10">
        <div className="label mb-3">Add bike</div>
        <h1
          style={{
            fontFamily: "'Inter Tight', sans-serif",
            fontWeight: 300,
            fontSize: '32px',
            color: '#f5f5f5',
            lineHeight: 1.1,
          }}
        >
          New bike.
        </h1>
      </div>

      {error && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <BikeForm action={createBikeAction} unitPref={unitPref} />
    </div>
  )
}

function BikeForm({
  action,
  unitPref,
  defaults,
}: {
  action: (formData: FormData) => Promise<void>
  unitPref: UnitPreference
  defaults?: {
    name?: string
    type?: string
    fork_model?: string | null
    shock_model?: string | null
    tire_size_front?: string | null
    tire_size_rear?: string | null
    tire_pressure_front?: string
    tire_pressure_rear?: string
    bike_weight?: string
  }
}) {
  const wUnit = weightUnit(unitPref)
  return (
    <form action={action}>
      {/* Hidden unit preference so the server action knows how to parse display values */}
      <input type="hidden" name="unit_preference" value={unitPref} />

      <div className="label mb-3">Bike</div>
      <div className="mb-8 border border-[#222222]">
        <BikeField
          label="Name"
          name="name"
          required
          defaultValue={defaults?.name}
          placeholder="e.g. Santa Cruz Blur, Cervélo Áspero"
        />
        <div className="border-b border-[#222222] px-4 py-4">
          <div className="label mb-2">Type</div>
          <div className="flex gap-6">
            {(['mtb', 'gravel'] as const).map((t) => (
              <label key={t} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value={t}
                  defaultChecked={defaults?.type ? defaults.type === t : t === 'mtb'}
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
          defaultValue={defaults?.bike_weight}
          placeholder={wUnit === 'lbs' ? 'e.g. 26.5' : 'e.g. 12.0'}
          inputMode="decimal"
          optional
        />
        <BikeField
          label="Fork model"
          name="fork_model"
          defaultValue={defaults?.fork_model ?? undefined}
          placeholder="e.g. Fox 34 Factory 120mm"
          optional
        />
        <BikeField
          label="Shock model"
          name="shock_model"
          defaultValue={defaults?.shock_model ?? undefined}
          placeholder="e.g. Fox Float DPS — leave blank for hardtail"
          optional
          last
        />
      </div>

      <div className="label mb-3">Tires &amp; baseline pressures</div>
      <div className="mb-10 border border-[#222222]">
        <BikeField
          label="Front tire size"
          name="tire_size_front"
          defaultValue={defaults?.tire_size_front ?? undefined}
          placeholder="MTB: 2.35 or 29×2.35 · Gravel: 700×40 or 40mm"
          optional
        />
        <BikeField
          label="Front pressure (psi)"
          name="tire_pressure_front"
          defaultValue={defaults?.tire_pressure_front}
          placeholder="e.g. 22.0"
          inputMode="decimal"
          optional
        />
        <BikeField
          label="Rear tire size"
          name="tire_size_rear"
          defaultValue={defaults?.tire_size_rear ?? undefined}
          placeholder="MTB: 2.4 or 29×2.4 · Gravel: 700×42 or 42mm"
          optional
        />
        <BikeField
          label="Rear pressure (psi)"
          name="tire_pressure_rear"
          defaultValue={defaults?.tire_pressure_rear}
          placeholder="e.g. 24.0"
          inputMode="decimal"
          optional
          last
        />
      </div>

      <button
        type="submit"
        className="w-full border border-[#ff7a45] bg-[#ff7a45]/10 px-6 py-3 text-sm text-[#ff7a45] transition-colors hover:bg-[#ff7a45]/20"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}
      >
        Save bike
      </button>
    </form>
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

export { BikeForm }
