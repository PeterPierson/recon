import { displayDistance, type UnitPreference } from '@/lib/units'
import type { DropBagZone, DropBagItem } from '@/lib/race-day/drop-bag'

const CATEGORY_COLORS: Record<DropBagItem['category'], string> = {
  nutrition: 'text-[#ff7a45]',
  hydration: 'text-[#b8b8b8]',
  gear:      'text-[#ffb84d]',
}

const CATEGORY_LABELS: Record<DropBagItem['category'], string> = {
  nutrition: 'NUTRITION',
  hydration: 'HYDRATION',
  gear:      'GEAR',
}

interface DropBagSectionProps {
  zones: DropBagZone[]
  lapCount: number
  unitPref: UnitPreference
}

export function DropBagSection({ zones, lapCount, unitPref }: DropBagSectionProps) {
  if (zones.length === 0) {
    return (
      <div className="mt-8">
        <div className="flex items-baseline gap-4 mb-4">
          <span className="label">Drop-bag manifest</span>
        </div>
        <div className="border border-[#222222] px-5 py-5">
          <p className="mono text-xs text-[#707070]">
            Add a fueling plan to generate the drop-bag manifest.
          </p>
        </div>
      </div>
    )
  }

  const isLapped = lapCount > 1

  return (
    <div className="mt-8 space-y-0">
      {/* Sub-header */}
      <div className="flex flex-wrap items-baseline gap-4 mb-4">
        <span className="label">Drop-bag manifest</span>
        {isLapped && (
          <span className="mono text-xs text-[#b8b8b8]">{lapCount} laps · per-lap staging</span>
        )}
      </div>

      {zones.map((zone, zi) => (
        <div key={zi}>
          {/* Zone header */}
          <div className={`border border-[#222222] ${zi > 0 ? 'border-t-0' : ''} border-b-0`}>
            <div className="flex items-center gap-4 px-5 py-3.5 bg-[#121212]">
              <span className="label">{zone.label}</span>
              <span className="mono text-[10px] text-[#4a4a4a]">
                {displayDistance(zone.km, unitPref)} from start
              </span>
            </div>
          </div>

          {/* Items */}
          <div className={`border border-[#222222] ${zi < zones.length - 1 ? 'border-b-0' : ''}`}>
            {/* Column headers */}
            <div className="grid grid-cols-[100px_1fr_140px] gap-4 px-5 py-3 bg-[#121212] border-b border-[#222222]">
              <div className="label">Category</div>
              <div className="label">Item</div>
              <div className="label">Quantity (range)</div>
            </div>

            {zone.items.map((item, ii) => (
              <div
                key={ii}
                className={`grid grid-cols-[100px_1fr_140px] gap-4 px-5 py-4 ${ii < zone.items.length - 1 ? 'border-b border-[#222222]' : ''}`}
              >
                <div className={`mono text-[10px] uppercase tracking-[0.05em] self-center ${CATEGORY_COLORS[item.category]}`}>
                  {CATEGORY_LABELS[item.category]}
                </div>
                <div className="self-center">
                  <div className="text-sm text-[#f5f5f5]">{item.label}</div>
                  {item.note && (
                    <div className="mono text-[10.5px] text-[#4a4a4a] mt-0.5">{item.note}</div>
                  )}
                </div>
                <div className="mono text-sm text-[#b8b8b8] tabular-nums self-center">
                  {item.quantity_low === item.quantity_high
                    ? item.quantity_low
                    : `${item.quantity_low} – ${item.quantity_high}`}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Source note */}
      <div className="border border-[#222222] border-t-0 px-5 py-4">
        <p className="mono text-[10.5px] text-[#707070]">
          Quantities derived from the fueling plan totals, divided equally across feed zones.
          {isLapped ? ` Each zone covers one lap (${lapCount} laps total).` : ''}
          {' '}Actual needs vary — treat as a staged minimum and pack extra where possible.
        </p>
        <p className="mono text-[10.5px] text-[#4a4a4a] mt-1.5">
          <span className="text-[#ff7a45]">↳ </span>
          Source: fueling plan totals · divided by {zones.length} zone{zones.length > 1 ? 's' : ''}
          {isLapped ? ` × ${lapCount} laps` : ''}
        </p>
      </div>
    </div>
  )
}
