import { displayWindSpeed, displayDistance, type UnitPreference } from '@/lib/units'
import type { SegmentWind } from '@/lib/race-day/wind-overlay'

interface WindOverlaySectionProps {
  segmentWinds: SegmentWind[]
  windDirDeg: number
  windSpeedMs: number
  hasLatLon: boolean
  unitPref: UnitPreference
}

const WIND_ICONS: Record<string, string> = {
  headwind:         '↑↑',
  tailwind:         '↓↓',
  'crosswind-right': '→',
  'crosswind-left':  '←',
}

const WIND_COLORS: Record<string, string> = {
  headwind:         'text-[#ff6b6b]',
  tailwind:         'text-[#7dd87d]',
  'crosswind-right': 'text-[#ffb84d]',
  'crosswind-left':  'text-[#ffb84d]',
}

function windDirLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

export function WindOverlaySection({
  segmentWinds,
  windDirDeg,
  windSpeedMs,
  hasLatLon,
  unitPref,
}: WindOverlaySectionProps) {
  if (!hasLatLon) {
    return (
      <div className="mt-8">
        <div className="flex items-baseline gap-4 mb-4">
          <span className="label">Wind overlay</span>
        </div>
        <div className="border border-[#222222] px-5 py-5">
          <p className="mono text-xs text-[#707070] mb-2">
            Course bearing data requires lat/lon in the stored GPX profile.
          </p>
          <p className="mono text-[10.5px] text-[#4a4a4a]">
            Re-upload the GPX file for this race to enable per-segment wind analysis.
          </p>
        </div>
      </div>
    )
  }

  if (segmentWinds.length === 0) {
    return (
      <div className="mt-8">
        <div className="flex items-baseline gap-4 mb-4">
          <span className="label">Wind overlay</span>
        </div>
        <div className="border border-[#222222] px-5 py-5">
          <p className="mono text-xs text-[#707070]">
            No climbs or descents identified — wind overlay requires course segments.
          </p>
        </div>
      </div>
    )
  }

  const headwindSegments = segmentWinds.filter(s => s.wind.type === 'headwind')

  return (
    <div className="mt-8 space-y-0">
      {/* Sub-header */}
      <div className="flex flex-wrap items-baseline gap-4 mb-4">
        <span className="label">Wind overlay</span>
        <span className="mono text-xs text-[#b8b8b8]">
          {windDirLabel(windDirDeg)} {displayWindSpeed(windSpeedMs, unitPref)}
        </span>
        {headwindSegments.length > 0 && (
          <span className="mono text-[9px] uppercase tracking-[0.1em] border border-[#ff6b6b]/40 text-[#ff6b6b] px-1.5 py-0.5">
            {headwindSegments.length} headwind climb{headwindSegments.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Segment table */}
      <div className="border border-[#222222] border-b-0">
        {/* Column headers */}
        <div className="grid grid-cols-[80px_60px_1fr_100px_80px] gap-3 px-5 py-3 bg-[#121212] border-b border-[#222222]">
          <div className="label">At</div>
          <div className="label">Type</div>
          <div className="label">Segment</div>
          <div className="label">Wind</div>
          <div className="label">Component</div>
        </div>

        {segmentWinds.map((seg, i) => {
          const colorClass = WIND_COLORS[seg.wind.type]
          const isSignificant = seg.wind.type === 'headwind' && seg.wind.component_pct >= 50
          return (
            <div
              key={i}
              className={`grid grid-cols-[80px_60px_1fr_100px_80px] gap-3 px-5 py-4 border-b border-[#222222] ${isSignificant ? 'bg-[rgba(255,107,107,0.04)]' : ''}`}
            >
              <div className="mono text-xs text-[#707070] tabular-nums self-center">
                {displayDistance(seg.start_km, unitPref)}
              </div>
              <div className="mono text-[10px] text-[#707070] uppercase self-center">
                {seg.kind}
              </div>
              <div className="self-center">
                <div className="mono text-xs text-[#b8b8b8]">
                  {Math.round(seg.gain_or_drop_m)} m {seg.kind === 'climb' ? '↑' : '↓'}
                  {' '}@ {seg.avg_grade_pct}%
                </div>
                {seg.label && (
                  <div className="mono text-[10px] text-[#4a4a4a] mt-0.5">{seg.label}</div>
                )}
                <div className="mono text-[10px] text-[#4a4a4a] mt-0.5">
                  bearing {seg.bearing_deg}° ({windDirLabel(seg.bearing_deg)})
                </div>
              </div>
              <div className={`mono text-xs self-center font-medium ${colorClass}`}>
                {WIND_ICONS[seg.wind.type]} {seg.wind.label}
              </div>
              <div className={`mono text-sm self-center tabular-nums font-medium ${colorClass}`}>
                {seg.wind.component_pct}%
              </div>
            </div>
          )
        })}
      </div>

      {/* Source note */}
      <div className="border border-[#222222] border-t-0 px-5 py-4">
        <p className="mono text-[10.5px] text-[#707070]">
          Component % = |cos(course bearing − wind bearing)| — how much of the wind speed is directly head or tail.
          Headwind 50%+ on a climb is worth noting in your pacing plan.
        </p>
        <p className="mono text-[10.5px] text-[#4a4a4a] mt-1.5">
          <span className="text-[#ff7a45]">↳ </span>
          Wind direction from race-start forecast hour · course bearings from uploaded GPX lat/lon
        </p>
      </div>
    </div>
  )
}
