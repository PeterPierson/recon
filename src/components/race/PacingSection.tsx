'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatTotalTime, formatDuration } from '@/lib/pacing/engine'
import { displayDistance, type UnitPreference } from '@/lib/units'
import type { PacingPlan } from '@/lib/pacing/types'

interface ProfilePt {
  distance_km: number
  elevation_m: number
}

interface Props {
  plan: PacingPlan | null
  missingInputs: string[]
  unitPref: UnitPreference
  profilePoints: ProfilePt[]
  lapCount?: number | null
  lapMode?: string | null
}

function segmentLabel(startKm: number, endKm: number, unitPref: UnitPreference): string {
  const unit = unitPref === 'imperial' ? 'MI' : 'KM'
  const fmt = (km: number) => displayDistance(km, unitPref).replace(/ mi| km/, '')
  return `${unit} ${fmt(startKm)} – ${fmt(endKm)}`
}

function rpeLabel(rpe: number): string {
  if (rpe <= 2) return 'easy'
  if (rpe <= 4) return 'moderate'
  if (rpe <= 6) return 'steady'
  if (rpe <= 8) return 'hard'
  return 'max'
}

export function PacingSection({ plan, missingInputs, unitPref, profilePoints, lapCount, lapMode }: Props) {
  const [assumptionsOpen, setAssumptionsOpen] = useState(false)

  if (missingInputs.length > 0) {
    return (
      <section className="mb-12">
        <SectionHeader />
        <div className="border border-[#222222] p-7">
          <p className="text-[#b8b8b8] text-sm mb-4">
            {missingInputs.includes('gpx')
              ? 'Upload a GPX file to generate a pacing estimate.'
              : `Add ${missingInputs.join(' and ')} to your profile to generate a pacing estimate.`}
          </p>
          {!missingInputs.includes('gpx') && (
            <Link href="/profile" className="mono text-xs text-[#ff7a45] hover:underline">
              Go to profile →
            </Link>
          )}
        </div>
      </section>
    )
  }

  if (!plan) return null

  const a = plan.assumptions
  const confidenceLabel = plan.power_source === 'ftp' ? 'medium' : 'low data'
  const isLapped = lapMode === 'per_lap' && lapCount && lapCount > 1
  // One-lap time (before multiplication) for the annotation
  const perLapLowS  = isLapped ? Math.round(plan.total_time_low_s  / lapCount!) : null
  const perLapHighS = isLapped ? Math.round(plan.total_time_high_s / lapCount!) : null

  return (
    <section className="mb-12">
      <SectionHeader
        subtitle={
          plan.power_source === 'experience_level'
            ? 'Estimated from experience level — limited data, wider range'
            : `Based on ${a.ftp_used} W FTP · ${Math.round(plan.uncertainty_pct * 100)}% uncertainty band`
        }
      />

      {/* Total time range */}
      <div className="border border-[#222222] bg-[#121212] p-6 mb-4 flex flex-wrap items-baseline gap-6 md:gap-10">
        <div>
          <div className="label mb-2">Estimated finish time</div>
          <div className="mono text-[#f5f5f5]">
            <span className="text-[#ff7a45] text-2xl font-medium">{formatTotalTime(plan.total_time_low_s)}</span>
            <span className="text-[#707070] mx-2">–</span>
            <span className="text-[#ff7a45] text-2xl font-medium">{formatTotalTime(plan.total_time_high_s)}</span>
          </div>
          {isLapped && perLapLowS !== null && perLapHighS !== null && (
            <div className="mono text-[10px] text-[#707070] mt-1.5">
              {formatTotalTime(perLapLowS)} – {formatTotalTime(perLapHighS)} per lap × {lapCount} laps
            </div>
          )}
        </div>
        <div>
          <div className="label mb-2">Confidence</div>
          <div className="mono text-sm text-[#ffb84d]">{confidenceLabel}</div>
        </div>
        <div>
          <div className="label mb-2">Sustained power</div>
          <div className="mono text-sm text-[#f5f5f5]">{plan.sustainable_power_w} W</div>
        </div>
        {plan.power_source === 'experience_level' && (
          <div className="w-full mt-2 border-t border-[#222222] pt-4">
            <span className="mono text-xs text-[#ffb84d] border border-[#ffb84d]/40 px-2 py-0.5">
              BASED ON LIMITED DATA
            </span>
            <span className="mono text-xs text-[#707070] ml-3">
              Add your FTP for a tighter estimate
            </span>
          </div>
        )}
      </div>

      {/* Segment table */}
      <div className="border border-[#222222] mb-4 overflow-x-auto">
        <div className="min-w-[480px]">
        {/* Header row */}
        <div className="grid grid-cols-[1fr_auto_auto_auto_auto] sm:grid-cols-[80px_1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-[#222222] bg-[#121212]">
          <div className="hidden sm:block" />
          <div className="label">
            {isLapped ? `Segment · per lap` : 'Segment'}
          </div>
          <div className="label text-right hidden md:block">Grade</div>
          <div className="label text-right">Target</div>
          <div className="label text-right">Zone</div>
          <div className="label text-right">Est. time</div>
        </div>

        {(() => {
          const elevs = profilePoints.map(p => p.elevation_m)
          const globalMin = elevs.length ? Math.min(...elevs) : 0
          const globalMax = elevs.length ? Math.max(...elevs) : 1
          return plan.segments.map((seg, i) => {
          const isClimb = seg.type === 'climb'
          const isLast = i === plan.segments.length - 1
          return (
            <div
              key={i}
              className={`grid grid-cols-[1fr_auto_auto_auto_auto] sm:grid-cols-[80px_1fr_auto_auto_auto_auto] gap-4 px-5 py-4 items-center
                ${!isLast ? 'border-b border-[#222222]' : ''}
                ${isClimb ? 'bg-[rgba(255,122,69,0.04)]' : ''}`}
            >
              <SegmentSparkline
                profilePoints={profilePoints}
                startKm={seg.start_km}
                endKm={seg.end_km}
                type={seg.type}
                globalMin={globalMin}
                globalMax={globalMax}
              />
              <div>
                <div className="mono text-xs text-[#b8b8b8]">
                  {segmentLabel(seg.start_km, seg.end_km, unitPref)}
                </div>
                <div className="mono text-[10.5px] text-[#707070] mt-0.5 uppercase tracking-wider">
                  {seg.type} · RPE {seg.rpe} {rpeLabel(seg.rpe)}
                </div>
              </div>

              <div className="mono text-xs text-[#707070] text-right hidden md:block">
                {seg.grade_pct > 0 ? '+' : ''}{seg.grade_pct.toFixed(1)}%
              </div>

              <div className="mono text-sm text-right">
                {seg.target_power_w !== null ? (
                  <span className={isClimb ? 'text-[#ff7a45]' : 'text-[#f5f5f5]'}>
                    {seg.target_power_w} W
                    {seg.target_pct_ftp !== null && (
                      <span className="text-[#707070] text-xs ml-1">{seg.target_pct_ftp}%</span>
                    )}
                  </span>
                ) : (
                  <span className="text-[#707070]">recovery</span>
                )}
              </div>

              <div className="mono text-xs text-right">
                {seg.zone !== null ? (
                  <span className="text-[#b8b8b8]">{seg.zone}</span>
                ) : (
                  <span className="text-[#4a4a4a]">—</span>
                )}
              </div>

              <div className="mono text-sm text-[#b8b8b8] text-right">
                {formatDuration(seg.estimated_time_s)}
              </div>
            </div>
          )
        })
        })()}
        </div>
      </div>

      {/* Assumptions panel (collapsible) */}
      <div className="border border-[#222222]">
        <button
          onClick={() => setAssumptionsOpen(v => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left"
        >
          <span className="mono text-xs text-[#707070] uppercase tracking-widest">
            Assumptions used
          </span>
          <span className="mono text-xs text-[#4a4a4a]">{assumptionsOpen ? '▲' : '▼'}</span>
        </button>

        {assumptionsOpen && (
          <div className="border-t border-[#222222] px-5 py-5 space-y-3">
            <AssumptionRow
              label="Rider mass"
              value={`${a.total_mass_kg - a.bike_mass_kg} kg (you) + ${a.bike_mass_kg} kg (bike/gear) = ${a.total_mass_kg} kg total`}
            />
            {a.age_factor !== 1.0 && (
              <AssumptionRow
                label="Age adj."
                value={`×${a.age_factor} (smooth curve from prime-age baseline)`}
              />
            )}
            <AssumptionRow
              label="Rolling resistance"
              value={`Crr ${a.crr} — assumed, actual surface varies`}
            />
            <AssumptionRow
              label="Aerodynamics"
              value={`CdA ${a.cda} — upright position`}
            />
            <AssumptionRow
              label="Air density"
              value={`${a.rho} kg/m³ — 1.225 × exp(−${a.avg_elevation_m.toLocaleString()} m / 8,500)`}
            />
            <AssumptionRow
              label="Altitude adj."
              value={`−${Math.round((1 - a.altitude_factor) * 100)}% sustainable power (above 1,500 m)`}
            />
            <AssumptionRow
              label="Intensity factor"
              value={`${a.intensity_factor} — estimated from ${formatTotalTime(plan.total_time_mid_s)} event duration`}
            />
            <AssumptionRow
              label="Sustainable power"
              value={
                a.power_source === 'ftp'
                  ? `${a.sustainable_power_w} W (${a.ftp_used} W FTP × ${a.intensity_factor} IF × ${a.altitude_factor} altitude)`
                  : `${a.sustainable_power_w} W (estimated from experience level: ${a.experience_level_used})`
              }
            />
            <div className="pt-3 border-t border-[#222222]">
              <span className="text-[#ff7a45] text-xs mono">↳ </span>
              <span className="mono text-xs text-[#707070]">
                Standard cycling power model: rolling resistance + aerodynamic drag + gravity terms
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

const W = 80, H = 32, PAD_T = 3, PAD_B = 3

function SegmentSparkline({
  profilePoints,
  startKm,
  endKm,
  type,
  globalMin,
  globalMax,
}: {
  profilePoints: ProfilePt[]
  startKm: number
  endKm: number
  type: 'climb' | 'descent' | 'flat'
  globalMin: number
  globalMax: number
}) {
  const pts = profilePoints.filter(
    p => p.distance_km >= startKm - 0.025 && p.distance_km <= endKm + 0.025,
  )

  const elevRange = globalMax - globalMin || 1
  const toX = (km: number) => ((km - startKm) / (endKm - startKm)) * W
  const toY = (elev: number) =>
    PAD_T + ((globalMax - elev) / elevRange) * (H - PAD_T - PAD_B)

  const stroke = type === 'climb' ? '#ff7a45' : '#505050'
  const fill =
    type === 'climb' ? 'rgba(255,122,69,0.14)' : 'rgba(80,80,80,0.18)'

  if (pts.length < 2) {
    const y = globalMax > globalMin ? toY((globalMin + globalMax) / 2) : H / 2
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="hidden sm:block flex-shrink-0">
        <line x1={0} y1={y} x2={W} y2={y} stroke={stroke} strokeWidth="1" />
      </svg>
    )
  }

  const coords = pts.map(p => [toX(p.distance_km), toY(p.elevation_m)] as [number, number])
  const line = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const last = coords[coords.length - 1]
  const first = coords[0]
  const area = `${line} L${last[0].toFixed(1)},${H} L${first[0].toFixed(1)},${H} Z`

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      className="hidden sm:block flex-shrink-0"
      style={{ overflow: 'hidden' }}
    >
      <path d={area} fill={fill} />
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function SectionHeader({ subtitle }: { subtitle?: string }) {
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center gap-4">
        <span className="mono text-xs text-[#707070]">03</span>
        <h2 className="display text-2xl font-light text-[#f5f5f5]">Pacing</h2>
      </div>
      {subtitle && (
        <div className="pl-9 text-sm text-[#b8b8b8]">{subtitle}</div>
      )}
    </div>
  )
}

function AssumptionRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-4 text-xs">
      <span className="label w-36 flex-shrink-0">{label}</span>
      <span className="mono text-[#b8b8b8] leading-relaxed">{value}</span>
    </div>
  )
}
