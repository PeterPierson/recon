import { displayDistance, displayElevation, type UnitPreference } from '@/lib/units'
import type { ClimbData, DescentData } from '@/lib/gpx/parse'

interface CourseMetricsProps {
  distance_km: number
  elevation_gain_m: number
  max_grade_pct: number
  climbs: ClimbData[]
  descents: DescentData[]
  unitPref: UnitPreference
}

export function CourseMetrics({
  distance_km,
  elevation_gain_m,
  max_grade_pct,
  climbs,
  descents,
  unitPref,
}: CourseMetricsProps) {
  return (
    <div className="mb-8">
      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-px border border-[#222222] bg-[#222222] md:grid-cols-4">
        <StatCell label="Distance" value={displayDistance(distance_km, unitPref)} />
        <StatCell label="Elevation gain" value={displayElevation(elevation_gain_m, unitPref)} accent />
        <StatCell label="Max grade" value={`${max_grade_pct.toFixed(1)}%`} />
        <StatCell label="Climbs" value={`${climbs.length}`} />
      </div>

      {/* Climb table */}
      {climbs.length > 0 && (
        <div className="mt-4 border border-[#222222]">
          <div className="border-b border-[#222222] px-5 py-3">
            <span className="label">Sustained climbs</span>
          </div>
          {climbs.map((c, i) => (
            <ClimbRow key={i} climb={c} last={i === climbs.length - 1} unitPref={unitPref} />
          ))}
        </div>
      )}

      {/* Descent table */}
      {descents.length > 0 && (
        <div className="mt-4 border border-[#222222]">
          <div className="border-b border-[#222222] px-5 py-3">
            <span className="label">Descents</span>
          </div>
          {descents.map((d, i) => (
            <DescentRow key={i} descent={d} last={i === descents.length - 1} unitPref={unitPref} />
          ))}
        </div>
      )}
    </div>
  )
}

function StatCell({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: boolean
}) {
  return (
    <div className="bg-[#0a0a0a] px-5 py-5">
      <div className="label mb-2">{label}</div>
      <div className={`mono text-xl font-medium ${accent ? 'text-[#ff7a45]' : 'text-[#f5f5f5]'}`}>
        {value}
      </div>
    </div>
  )
}

function ClimbRow({
  climb,
  last,
  unitPref,
}: {
  climb: ClimbData
  last: boolean
  unitPref: UnitPreference
}) {
  const lengthStr = displayDistance(climb.length_km, unitPref)
  const gainStr = displayElevation(climb.gain_m, unitPref)

  return (
    <div
      className={`flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 ${!last ? 'border-b border-[#222222]' : ''}`}
    >
      <div className="flex items-center gap-2">
        <div className="mono text-sm text-[#f5f5f5]">{lengthStr}</div>
        {climb.label && (
          <span className="mono text-[10px] uppercase tracking-wider text-[#707070] border border-[#2e2e2e] px-1.5 py-0.5">
            {climb.label}
          </span>
        )}
      </div>
      <div className="mono text-xs text-[#b8b8b8]">
        +{gainStr} · avg {climb.avg_grade_pct.toFixed(1)}%
      </div>
      <div className="mono ml-auto text-xs text-[#707070]">
        km {climb.start_km.toFixed(1)}–{climb.end_km.toFixed(1)}
      </div>
    </div>
  )
}

function DescentRow({
  descent,
  last,
  unitPref,
}: {
  descent: DescentData
  last: boolean
  unitPref: UnitPreference
}) {
  const lengthStr = displayDistance(descent.length_km, unitPref)
  const dropStr = displayElevation(descent.drop_m, unitPref)

  return (
    <div
      className={`flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 ${!last ? 'border-b border-[#222222]' : ''}`}
    >
      <div className="mono text-sm text-[#f5f5f5]">{lengthStr}</div>
      <div className="mono text-xs text-[#b8b8b8]">
        -{dropStr} · avg {Math.abs(descent.avg_grade_pct).toFixed(1)}%
      </div>
      <div className="mono ml-auto text-xs text-[#707070]">
        km {descent.start_km.toFixed(1)}–{descent.end_km.toFixed(1)}
      </div>
    </div>
  )
}
