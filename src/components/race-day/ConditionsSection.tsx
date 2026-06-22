import { displayTemperature, displayWindSpeed, type UnitPreference } from '@/lib/units'
import type { ConditionsResult } from '@/lib/race-day/conditions'

function windDirLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

function formatSourceHour(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

interface ConditionsSectionProps {
  result: ConditionsResult | null
  unitPref: UnitPreference
}

export function ConditionsSection({ result, unitPref }: ConditionsSectionProps) {
  if (!result) {
    return (
      <div className="mt-8">
        <div className="flex items-baseline gap-4 mb-4">
          <span className="label">Conditions at start</span>
        </div>
        <div className="border border-[#222222] px-5 py-5">
          <p className="mono text-xs text-[#707070]">
            No forecast available — fetch weather to see race-start conditions.
          </p>
        </div>
      </div>
    )
  }

  const isWarm = result.temp_c > 25
  const isCold = result.temp_c < 5
  const isWindy = result.wind_ms > 8
  const hedgeIsWarning = result.proximityHedge.startsWith('Beyond')

  return (
    <div className="mt-8 space-y-0">
      {/* Sub-header */}
      <div className="flex flex-wrap items-baseline gap-4 mb-4">
        <span className="label">Conditions at start</span>
        <span className="mono text-[10px] text-[#4a4a4a]">
          {formatSourceHour(result.sourceHour)} forecast hour
        </span>
        {result.isWet && (
          <span className="mono text-[9px] uppercase tracking-[0.1em] border border-[#ffb84d]/40 text-[#ffb84d] px-1.5 py-0.5">
            Wet — gear call adjusted
          </span>
        )}
      </div>

      {/* Proximity hedge banner */}
      {hedgeIsWarning && (
        <div className="border border-[#ffb84d]/40 bg-[rgba(255,184,77,0.04)] px-5 py-3 mb-0 flex items-center gap-3">
          <span className="mono text-[9px] uppercase tracking-[0.1em] text-[#ffb84d] border border-[#ffb84d]/60 px-1.5 py-0.5 flex-shrink-0">
            INDICATIVE
          </span>
          <p className="mono text-xs text-[#b8b8b8]">{result.proximityHedge}</p>
        </div>
      )}

      {/* Stats grid */}
      <div className="border border-[#222222]">
        <div className="grid grid-cols-3 divide-x divide-[#222222]">
          <CondStat
            label="Temp at start"
            value={displayTemperature(result.temp_c, unitPref)}
            warn={isWarm || isCold}
            note={isWarm ? 'High heat — extra fluid' : isCold ? 'Cold start — dress in layers' : undefined}
          />
          <CondStat
            label="Wind"
            value={displayWindSpeed(result.wind_ms, unitPref)}
            detail={`${windDirLabel(result.wind_dir_deg)} (from ${Math.round(result.wind_dir_deg)}°)`}
            warn={isWindy}
            note={isWindy ? 'Significant wind — check course bearings below' : undefined}
          />
          <CondStat
            label="Precip chance"
            value={`${result.precip_prob_pct}%`}
            warn={result.isWet}
            note={result.isWet ? 'Wet conditions — lower tire pressure applied' : undefined}
          />
        </div>
      </div>

      {/* Hedge source */}
      {!hedgeIsWarning && (
        <div className="border border-[#222222] border-t-0 px-5 py-3">
          <p className="mono text-[10.5px] text-[#4a4a4a]">
            <span className="text-[#ff7a45]">↳ </span>
            {result.proximityHedge}
          </p>
        </div>
      )}
    </div>
  )
}

function CondStat({
  label,
  value,
  detail,
  warn,
  note,
}: {
  label: string
  value: string
  detail?: string
  warn?: boolean
  note?: string
}) {
  return (
    <div className="px-5 py-5">
      <div className="label mb-2">{label}</div>
      <div className={`display text-2xl font-light mb-1 ${warn ? 'text-[#ffb84d]' : 'text-[#f5f5f5]'}`}>
        {value}
      </div>
      {detail && <div className="mono text-[10px] text-[#707070] uppercase tracking-[0.05em]">{detail}</div>}
      {note && <div className="mono text-[10px] text-[#ffb84d] mt-1">{note}</div>}
    </div>
  )
}
