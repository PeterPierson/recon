'use client'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceArea,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { kmToMi, mToFt, type UnitPreference } from '@/lib/units'
import type { ProfilePoint, ClimbData } from '@/lib/gpx/parse'

interface ElevationChartProps {
  profilePoints: ProfilePoint[]
  climbs: ClimbData[]
  unitPref: UnitPreference
}

interface TooltipPayload {
  value: number
  payload: { distance_km: number; elevation_m: number }
}

function CustomTooltip({
  active,
  payload,
  unitPref,
}: {
  active?: boolean
  payload?: TooltipPayload[]
  unitPref: UnitPreference
}) {
  if (!active || !payload?.length) return null
  const pt = payload[0].payload
  const dist =
    unitPref === 'imperial'
      ? `${kmToMi(pt.distance_km).toFixed(1)} mi`
      : `${pt.distance_km.toFixed(1)} km`
  const ele =
    unitPref === 'imperial'
      ? `${Math.round(mToFt(pt.elevation_m)).toLocaleString()} ft`
      : `${Math.round(pt.elevation_m).toLocaleString()} m`

  return (
    <div
      style={{
        background: '#181818',
        border: '1px solid #222222',
        padding: '8px 12px',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '11px',
      }}
    >
      <div style={{ color: '#ff7a45', marginBottom: 2 }}>{ele}</div>
      <div style={{ color: '#707070' }}>{dist}</div>
    </div>
  )
}

export function ElevationChart({ profilePoints, climbs, unitPref }: ElevationChartProps) {
  // Downsample for chart performance — every 4th point (200m resolution) is fine visually
  const chartPoints =
    profilePoints.length > 1000
      ? profilePoints.filter((_, i) => i % 4 === 0 || i === profilePoints.length - 1)
      : profilePoints

  const displayPoints = chartPoints.map((p) => ({
    distance_km: p.distance_km,
    elevation_m: p.elevation_m,
    dist_display: unitPref === 'imperial' ? kmToMi(p.distance_km) : p.distance_km,
    ele_display: unitPref === 'imperial' ? mToFt(p.elevation_m) : p.elevation_m,
  }))

  const eleValues = displayPoints.map((p) => p.ele_display)
  const eleMin = Math.floor(Math.min(...eleValues) / 100) * 100
  const eleMax = Math.ceil(Math.max(...eleValues) / 100) * 100

  const distUnit = unitPref === 'imperial' ? 'mi' : 'km'
  const eleUnit = unitPref === 'imperial' ? 'ft' : 'm'

  return (
    <div className="mb-6 border border-[#222222]">
      <div className="border-b border-[#222222] px-5 py-3">
        <span className="label">Elevation profile</span>
      </div>
      <div className="p-4">
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={displayPoints} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff7a45" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#ff7a45" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="#1a1a1a" strokeDasharray="none" vertical={false} />

            <XAxis
              dataKey="dist_display"
              tickFormatter={(v: number) => v.toFixed(0)}
              tick={{ fill: '#707070', fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}
              axisLine={{ stroke: '#2e2e2e' }}
              tickLine={false}
              label={{
                value: distUnit,
                position: 'insideBottomRight',
                offset: -4,
                fill: '#4a4a4a',
                fontSize: 10,
                fontFamily: "'JetBrains Mono', monospace",
              }}
            />

            <YAxis
              domain={[eleMin, eleMax]}
              tickFormatter={(v: number) =>
                unitPref === 'imperial' ? `${Math.round(v / 100) * 100}` : `${Math.round(v)}`
              }
              tick={{ fill: '#707070', fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={48}
              label={{
                value: eleUnit,
                angle: -90,
                position: 'insideLeft',
                offset: 12,
                fill: '#4a4a4a',
                fontSize: 10,
                fontFamily: "'JetBrains Mono', monospace",
              }}
            />

            {/* Climb bands */}
            {climbs.map((c, i) => {
              const x1 = unitPref === 'imperial' ? kmToMi(c.start_km) : c.start_km
              const x2 = unitPref === 'imperial' ? kmToMi(c.end_km) : c.end_km
              return (
                <ReferenceArea
                  key={i}
                  x1={x1}
                  x2={x2}
                  fill="rgba(255, 122, 69, 0.06)"
                  stroke="rgba(255, 122, 69, 0.15)"
                  strokeWidth={1}
                />
              )
            })}

            <Tooltip
              content={<CustomTooltip unitPref={unitPref} />}
              cursor={{ stroke: '#2e2e2e', strokeWidth: 1 }}
            />

            <Area
              type="monotone"
              dataKey="ele_display"
              stroke="#ff7a45"
              strokeWidth={1.5}
              fill="url(#elevGrad)"
              dot={false}
              activeDot={{ r: 3, fill: '#ff7a45', stroke: 'none' }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
