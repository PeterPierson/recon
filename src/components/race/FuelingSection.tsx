import Link from 'next/link'
import { formatTotalTime, formatDuration } from '@/lib/pacing/engine'
import { displayFluid, displayDistance, type UnitPreference } from '@/lib/units'
import type { FuelingPlan } from '@/lib/fueling/types'

interface Props {
  plan: FuelingPlan | null
  noPacing: boolean
  unitPref: UnitPreference
}

export function FuelingSection({ plan, noPacing, unitPref }: Props) {
  if (noPacing || !plan) {
    return (
      <section className="mb-12">
        <SectionHeader />
        <div className="border border-[#222222] p-7">
          <p className="text-[#b8b8b8] text-sm mb-4">
            {noPacing
              ? 'A pacing estimate is required to generate a fueling plan.'
              : 'Add your weight to your profile for fueling recommendations.'}
          </p>
          <Link href="/profile" className="mono text-xs text-[#ff7a45] hover:underline">
            Go to profile →
          </Link>
        </div>
      </section>
    )
  }

  const { hourly_targets: h, totals: tot, timeline, pre_race_meal: meal } = plan
  const lowTime = formatTotalTime(plan.duration_basis_low_s)
  const highTime = formatTotalTime(plan.duration_basis_high_s)

  return (
    <section className="mb-12">
      <SectionHeader
        subtitle={`Duration basis ${lowTime} – ${highTime} · totals shown as ranges`}
      />

      {/* Per-hour targets */}
      <div className="border border-[#222222] mb-4 overflow-x-auto">
        <div className="grid grid-cols-3 divide-x divide-[#222222] min-w-[360px]">
          <FuelStat
            label="Carbohydrate"
            value={`${h.carb_low_g} – ${h.carb_high_g}`}
            unit="g/hr"
            note={h.carb_high_g >= 90 ? 'upper range requires multi-carb mix + gut training' : undefined}
          />
          <FuelStat
            label="Fluid"
            value={unitPref === 'imperial'
              ? `${Math.round(h.fluid_low_ml * 0.033814)} – ${Math.round(h.fluid_high_ml * 0.033814)}`
              : `${h.fluid_low_ml} – ${h.fluid_high_ml}`}
            unit={unitPref === 'imperial' ? 'fl oz/hr' : 'ml/hr'}
            note="individual- and conditions-dependent"
          />
          <FuelStat
            label="Sodium"
            value={`${h.sodium_low_mg} – ${h.sodium_high_mg}`}
            unit="mg/hr"
            note="heavy/salty sweaters may need 1,000+ mg/hr"
          />
        </div>
      </div>

      {/* Totals */}
      <div className="border border-[#222222] mb-4 bg-[#121212]">
        <div className="px-5 py-3 border-b border-[#222222]">
          <span className="label">Totals  ({lowTime} – {highTime} duration)</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#222222]">
          <TotalCell label="Carbs" low={`${tot.carb_low_g} g`} high={`${tot.carb_high_g} g`} />
          <TotalCell
            label="Fluid"
            low={displayFluid(tot.fluid_low_ml, unitPref)}
            high={displayFluid(tot.fluid_high_ml, unitPref)}
          />
          <TotalCell label="Sodium" low={`${tot.sodium_low_mg.toLocaleString()} mg`} high={`${tot.sodium_high_mg.toLocaleString()} mg`} />
        </div>
      </div>

      {/* Timeline */}
      {timeline.length > 0 && (
        <div className="border border-[#222222] mb-4">
          <div className="px-5 py-3 border-b border-[#222222]">
            <span className="label">Intake timeline  ·  every ~35 min</span>
          </div>
          {timeline.map((entry, i) => {
            const isLast = i === timeline.length - 1
            const unit = unitPref === 'imperial' ? 'MI' : 'KM'
            const distLabel = `${unit} ${displayDistance(entry.distance_km, unitPref).replace(/ mi| km/, '')}`
            return (
              <div
                key={i}
                className={`px-5 py-3.5 flex items-center gap-4 md:gap-8 ${!isLast ? 'border-b border-[#222222]' : ''}`}
              >
                <div className="mono text-sm text-[#ff7a45] w-14 flex-shrink-0">
                  +{formatDuration(entry.elapsed_time_s)}
                </div>
                <div className="mono text-xs text-[#707070] w-20 flex-shrink-0">{distLabel}</div>
                <div className="flex flex-wrap gap-4 text-sm flex-1">
                  <span className="mono text-[#f5f5f5]">{entry.carb_g} g carbs</span>
                  <span className="text-[#4a4a4a]">·</span>
                  <span className="mono text-[#b8b8b8]">{displayFluid(entry.fluid_ml, unitPref)} fluid</span>
                  {entry.include_sodium && (
                    <>
                      <span className="text-[#4a4a4a]">·</span>
                      <span className="mono text-[#707070]">+ sodium</span>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pre-race meal */}
      <div className="border border-[#222222] mb-4 bg-[#121212]">
        <div className="px-5 py-4">
          <div className="label mb-2">Pre-race meal</div>
          <div className="text-[#f5f5f5] text-sm mb-1">
            {meal.carb_low_g}–{meal.carb_high_g} g carbohydrate (1–4 g/kg × {meal.weight_kg.toFixed(1)} kg)
          </div>
          <div className="text-[#b8b8b8] text-sm">
            Ideal timing: 2–3 hr before gun. Nothing new on race morning.
          </div>
        </div>
      </div>

      {/* Grounding + disclaimer */}
      <div className="px-1 pt-1">
        <div className="mono text-xs text-[#707070]">
          <span className="text-[#ff7a45]">↳ </span>
          ISSN position stand on nutrient timing and carbohydrate needs · ACSM fluid replacement guidelines
        </div>
        <div className="mono text-xs text-[#4a4a4a] mt-1">
          General research-based ranges. Individual needs vary. Not medical advice.
        </div>
      </div>
    </section>
  )
}

function SectionHeader({ subtitle }: { subtitle?: string }) {
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center gap-4">
        <span className="mono text-xs text-[#707070]">04</span>
        <h2 className="display text-2xl font-light text-[#f5f5f5]">Fueling</h2>
      </div>
      {subtitle && (
        <div className="pl-9 text-sm text-[#b8b8b8]">{subtitle}</div>
      )}
    </div>
  )
}

function FuelStat({
  label,
  value,
  unit,
  note,
}: {
  label: string
  value: string
  unit: string
  note?: string
}) {
  return (
    <div className="px-5 py-5">
      <div className="label mb-2">{label}</div>
      <div className="mono text-lg text-[#ff7a45] font-medium mb-1">
        {value} <span className="text-xs text-[#707070]">{unit}</span>
      </div>
      {note && <div className="mono text-[10px] text-[#4a4a4a] leading-relaxed">{note}</div>}
    </div>
  )
}

function TotalCell({ label, low, high }: { label: string; low: string; high: string }) {
  return (
    <div className="px-5 py-4">
      <div className="label mb-2">{label}</div>
      <div className="mono text-sm text-[#b8b8b8]">
        <span className="text-[#f5f5f5]">{low}</span>
        <span className="text-[#4a4a4a] mx-1.5">–</span>
        <span className="text-[#f5f5f5]">{high}</span>
      </div>
    </div>
  )
}
