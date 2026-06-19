import type { ClimbData, DescentData, ProfilePoint } from '@/lib/gpx/parse'
import type { PacingInputs, PacingPlan, SegmentPace, Assumptions } from './types'

// Physics constants
const ETA = 0.97
const G = 9.81
const MAX_DESCENT_SPEED_MS = 15.0 // 54 km/h safety cap
const MIN_DESCENT_SPEED_MS = 5.0  // floor for shallow descents

// Discipline-specific defaults
const BIKE_MASS_KG: Record<string, number> = { MTB: 12, GRAVEL: 10 }
const CRR: Record<string, number> = { MTB: 0.015, GRAVEL: 0.010 }
const CDA: Record<string, number> = { MTB: 0.35, GRAVEL: 0.32 }

// IF by duration — piecewise linear
const IF_KNOTS: [number, number][] = [
  [1, 0.88], [2, 0.80], [3, 0.74], [4, 0.69], [6, 0.60],
]

// Experience-level surrogate W/kg (no FTP fallback)
const EXPERIENCE_WKG: Record<string, number> = {
  beginner: 2.0,
  intermediate: 2.8,
  advanced: 3.5,
  expert: 4.2,
}

function disciplineKey(discipline: string): string {
  return discipline.toUpperCase().includes('GRAVEL') ? 'GRAVEL' : 'MTB'
}

function interpolateIF(durationH: number): number {
  if (durationH <= IF_KNOTS[0][0]) return IF_KNOTS[0][1]
  if (durationH >= IF_KNOTS[IF_KNOTS.length - 1][0]) return IF_KNOTS[IF_KNOTS.length - 1][1]
  for (let i = 0; i < IF_KNOTS.length - 1; i++) {
    const [d0, if0] = IF_KNOTS[i]
    const [d1, if1] = IF_KNOTS[i + 1]
    if (durationH <= d1) {
      const t = (durationH - d0) / (d1 - d0)
      return if0 + t * (if1 - if0)
    }
  }
  return 0.60
}

function computeRho(elevationM: number): number {
  return 1.225 * Math.exp(-elevationM / 8500)
}

function computeAltitudeFactor(elevationM: number): number {
  return 1 - Math.max(0, (elevationM - 1500) / 1000) * 0.07
}

function avgElevationM(points: ProfilePoint[]): number {
  if (points.length === 0) return 0
  return points.reduce((s, p) => s + p.elevation_m, 0) / points.length
}

function powerAtSpeed(
  v: number,
  gradeRad: number,
  mass: number,
  rho: number,
  crr: number,
  cda: number,
): number {
  return (1 / ETA) * (
    crr * mass * G * Math.cos(gradeRad) * v +
    0.5 * rho * cda * v ** 3 +
    mass * G * Math.sin(gradeRad) * v
  )
}

function speedForPower(
  targetW: number,
  gradeRad: number,
  mass: number,
  rho: number,
  crr: number,
  cda: number,
): number {
  let lo = 0.1, hi = 20.0
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2
    if (powerAtSpeed(mid, gradeRad, mass, rho, crr, cda) < targetW) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

// Freewheel terminal speed from force balance (P_pedaling = 0)
// 0 = Crr·m·g·cos|θ| + 0.5·ρ·CdA·v² − m·g·sin|θ|
// → v² = m·g·(sin|θ| − Crr·cos|θ|) / (0.5·ρ·CdA)
function descentSpeed(
  gradeRad: number,
  mass: number,
  rho: number,
  crr: number,
  cda: number,
): number {
  const absTheta = Math.abs(gradeRad)
  const numerator = mass * G * (Math.sin(absTheta) - crr * Math.cos(absTheta))
  const denominator = 0.5 * rho * cda
  if (numerator <= 0) return MIN_DESCENT_SPEED_MS
  return Math.min(Math.sqrt(numerator / denominator), MAX_DESCENT_SPEED_MS)
}

function pctFtpToZone(pct: number): string {
  if (pct < 56) return 'Z1'
  if (pct < 76) return 'Z2'
  if (pct < 91) return 'Z3'
  if (pct < 106) return 'Z4'
  return 'Z5'
}

function pctFtpToRpe(pct: number): number {
  if (pct < 56) return 2
  if (pct < 76) return 4
  if (pct < 91) return 6
  if (pct < 106) return 8
  return 10
}

interface InternalSegment {
  type: 'climb' | 'descent' | 'flat'
  start_km: number
  end_km: number
  grade_pct: number
}

function buildSegments(
  climbs: ClimbData[],
  descents: DescentData[],
  totalKm: number,
): InternalSegment[] {
  const named: InternalSegment[] = [
    ...climbs.map(c => ({
      type: 'climb' as const,
      start_km: c.start_km,
      end_km: c.end_km,
      grade_pct: c.avg_grade_pct,
    })),
    ...descents.map(d => ({
      type: 'descent' as const,
      start_km: d.start_km,
      end_km: d.end_km,
      grade_pct: -d.avg_grade_pct,
    })),
  ].sort((a, b) => a.start_km - b.start_km)

  const result: InternalSegment[] = []
  let cursor = 0

  for (const seg of named) {
    if (seg.start_km > cursor + 0.01) {
      result.push({ type: 'flat', start_km: cursor, end_km: seg.start_km, grade_pct: 0 })
    }
    result.push(seg)
    cursor = seg.end_km
  }

  if (cursor < totalKm - 0.01) {
    result.push({ type: 'flat', start_km: cursor, end_km: totalKm, grade_pct: 0 })
  }

  return result.filter(s => s.end_km > s.start_km + 0.001)
}

function totalTimeS(
  sustainedW: number,
  segments: InternalSegment[],
  mass: number,
  rho: number,
  crr: number,
  cda: number,
): number {
  let t = 0
  for (const seg of segments) {
    const distM = (seg.end_km - seg.start_km) * 1000
    const gradeRad = Math.atan(seg.grade_pct / 100)
    const v = seg.type === 'descent'
      ? descentSpeed(gradeRad, mass, rho, crr, cda)
      : speedForPower(sustainedW, gradeRad, mass, rho, crr, cda)
    t += distM / v
  }
  return t
}

function computeAgeFactor(age: number | null | undefined): number {
  if (age == null) return 1.0
  // Smooth quadratic anchored at prime age ~30; both younger and older riders see a small reduction
  return 1 - 0.003 * Math.pow((age - 30) / 10, 2)
}

export function computePacing(inputs: PacingInputs): PacingPlan {
  const dk = disciplineKey(inputs.discipline)
  const bikeMass = inputs.gear_weight_kg ?? (BIKE_MASS_KG[dk] ?? 12)
  const crr = CRR[dk] ?? 0.015
  const cda = CDA[dk] ?? 0.35
  const totalMass = inputs.weight_kg + bikeMass
  const ageFactor = computeAgeFactor(inputs.age)

  const avgElev = avgElevationM(inputs.profile_points)
  const rho = computeRho(avgElev)
  const altFactor = computeAltitudeFactor(avgElev)

  let baseFtp: number
  let powerSource: 'ftp' | 'experience_level'
  let expLevelUsed: string | null = null

  if (inputs.ftp !== null) {
    baseFtp = inputs.ftp
    powerSource = 'ftp'
  } else {
    const lvl = (inputs.experience_level ?? '').toLowerCase()
    const wkg = EXPERIENCE_WKG[lvl] ?? EXPERIENCE_WKG.intermediate
    baseFtp = wkg * inputs.weight_kg
    powerSource = 'experience_level'
    expLevelUsed = inputs.experience_level
  }

  const segments = buildSegments(inputs.climbs, inputs.descents, inputs.distance_km)

  // Iterative solve: duration ↔ IF are circular
  let durationH = 3.0
  let finalIF = 0.74
  let sustainedW = 0
  let converged = false

  for (let iter = 0; iter < 20; iter++) {
    finalIF = interpolateIF(durationH)
    sustainedW = baseFtp * finalIF * altFactor * ageFactor
    const newDurH = totalTimeS(sustainedW, segments, totalMass, rho, crr, cda) / 3600
    if (Math.abs(newDurH - durationH) < 0.01) {
      durationH = newDurH
      converged = true
      break
    }
    durationH = newDurH
  }
  const midS = totalTimeS(sustainedW, segments, totalMass, rho, crr, cda)

  const uncertaintyPct = powerSource === 'ftp'
    ? (dk === 'GRAVEL' ? 0.10 : 0.15)
    : 0.25

  // Build per-segment output
  const segPaces: SegmentPace[] = segments.map(seg => {
    const gradeRad = Math.atan(seg.grade_pct / 100)
    const distM = (seg.end_km - seg.start_km) * 1000
    let speedMS: number
    let targetPowerW: number | null = null
    let targetPctFtp: number | null = null
    let zone: string | null = null
    let rpe: number

    if (seg.type === 'descent') {
      speedMS = descentSpeed(gradeRad, totalMass, rho, crr, cda)
      rpe = 2
    } else {
      speedMS = speedForPower(sustainedW, gradeRad, totalMass, rho, crr, cda)
      targetPowerW = Math.round(sustainedW)
      targetPctFtp = Math.round((sustainedW / baseFtp) * 100)
      zone = pctFtpToZone(targetPctFtp)
      rpe = pctFtpToRpe(targetPctFtp)
    }

    return {
      type: seg.type,
      start_km: seg.start_km,
      end_km: seg.end_km,
      length_km: Math.round((seg.end_km - seg.start_km) * 100) / 100,
      grade_pct: seg.grade_pct,
      target_power_w: targetPowerW,
      target_pct_ftp: targetPctFtp,
      zone,
      rpe,
      estimated_time_s: Math.round(distM / speedMS),
    }
  })

  const assumptions: Assumptions = {
    bike_mass_kg: bikeMass,
    total_mass_kg: Math.round(totalMass * 10) / 10,
    crr,
    cda,
    eta: ETA,
    rho: Math.round(rho * 1000) / 1000,
    avg_elevation_m: Math.round(avgElev),
    altitude_factor: Math.round(altFactor * 1000) / 1000,
    age_factor: Math.round(ageFactor * 1000) / 1000,
    intensity_factor: Math.round(finalIF * 100) / 100,
    sustainable_power_w: Math.round(sustainedW),
    power_source: powerSource,
    ftp_used: inputs.ftp,
    experience_level_used: expLevelUsed,
  }

  return {
    input_signature: '',
    power_source: powerSource,
    sustainable_power_w: Math.round(sustainedW),
    total_time_low_s: Math.round(midS * (1 - uncertaintyPct)),
    total_time_mid_s: Math.round(midS),
    total_time_high_s: Math.round(midS * (1 + uncertaintyPct)),
    uncertainty_pct: uncertaintyPct,
    segments: segPaces,
    assumptions,
    converged,
  }
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function formatTotalTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}:${m.toString().padStart(2, '0')}`
}
