import type { ProfilePoint, ClimbData, DescentData } from '@/lib/gpx/parse'

export type WindType = 'headwind' | 'tailwind' | 'crosswind-right' | 'crosswind-left'

export interface WindClassification {
  type: WindType
  component_pct: number   // |cos(angular_diff)| × 100 — how much of the wind is head/tailwind
  label: string
}

export interface SegmentWind {
  kind: 'climb' | 'descent'
  start_km: number
  end_km: number
  gain_or_drop_m: number
  avg_grade_pct: number
  label?: string
  bearing_deg: number
  wind: WindClassification
}

/**
 * Forward bearing from (lat1, lon1) to (lat2, lon2), in degrees 0–360.
 * Uses the haversine forward-bearing formula.
 *
 * Quick mental check:
 *   A=(0°N,0°E) → B=(1°N,0°E): Δλ=0, numerator=0, denominator=sin(1°_rad)>0 → atan2=0 → bearing 0° (north) ✓
 *   A=(0°N,0°E) → B=(0°N,1°E): Δλ=1°_rad, numerator=sin(1°)·1, denominator=0 → atan2=90° (east) ✓
 */
export function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const φ1 = toRad(lat1)
  const φ2 = toRad(lat2)
  const Δλ = toRad(lon2 - lon1)

  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  const θ = Math.atan2(y, x)
  return ((θ * 180) / Math.PI + 360) % 360
}

/**
 * Classify the wind relative to a course segment.
 *
 * windDirDeg is the direction the wind is coming FROM (meteorological convention).
 * courseBearing is the direction you're traveling (0°=north, 90°=east).
 *
 * diff = (windDirDeg − courseBearing + 360) % 360
 *   0°  → wind directly from ahead → headwind
 *   180° → wind from behind → tailwind
 *   90°  → wind from right side → crosswind-right
 *   270° → wind from left side → crosswind-left
 *
 * Worked example (user-verified):
 *   courseBearing = 0° (heading north), windDirDeg = 0° (wind from north)
 *   diff = 0° → headwind, component_pct = |cos(0)| × 100 = 100% ✓
 */
export function classifyWind(courseBearing: number, windDirDeg: number): WindClassification {
  const diff = ((windDirDeg - courseBearing) + 360) % 360
  const diffRad = (diff * Math.PI) / 180
  const component_pct = Math.round(Math.abs(Math.cos(diffRad)) * 100)

  let type: WindType
  if (diff < 45 || diff >= 315) {
    type = 'headwind'
  } else if (diff >= 135 && diff < 225) {
    type = 'tailwind'
  } else if (diff >= 45 && diff < 135) {
    type = 'crosswind-right'
  } else {
    type = 'crosswind-left'
  }

  const labels: Record<WindType, string> = {
    headwind:        'Headwind',
    tailwind:        'Tailwind',
    'crosswind-right': 'Crosswind (right)',
    'crosswind-left':  'Crosswind (left)',
  }

  return { type, component_pct, label: labels[type] }
}

/** Find the profile point closest to a given distance_km value. */
function nearestPoint(profilePoints: ProfilePoint[], km: number): ProfilePoint | null {
  if (profilePoints.length === 0) return null
  let best = profilePoints[0]
  let bestDiff = Math.abs(best.distance_km - km)
  for (const p of profilePoints) {
    const d = Math.abs(p.distance_km - km)
    if (d < bestDiff) { bestDiff = d; best = p }
    if (p.distance_km > km + 1) break  // points are ordered by distance; stop early
  }
  return best
}

/**
 * Compute wind classification for every climb and descent on the course.
 * Returns an empty array if profile_points lack lat/lon (old GPX — caller shows nudge).
 */
export function computeSegmentWinds(
  climbs: ClimbData[],
  descents: DescentData[],
  profilePoints: ProfilePoint[],
  windDirDeg: number,
): SegmentWind[] {
  // Check if lat/lon is available
  if (!profilePoints[0]?.lat || !profilePoints[0]?.lon) return []

  const result: SegmentWind[] = []

  for (const climb of climbs) {
    const start = nearestPoint(profilePoints, climb.start_km)
    const end   = nearestPoint(profilePoints, climb.end_km)
    if (!start?.lat || !start?.lon || !end?.lat || !end?.lon) continue

    const bearing = bearingDeg(start.lat, start.lon, end.lat, end.lon)
    result.push({
      kind: 'climb',
      start_km: climb.start_km,
      end_km:   climb.end_km,
      gain_or_drop_m: climb.gain_m,
      avg_grade_pct:  climb.avg_grade_pct,
      label: climb.label,
      bearing_deg: Math.round(bearing),
      wind: classifyWind(bearing, windDirDeg),
    })
  }

  for (const descent of descents) {
    const start = nearestPoint(profilePoints, descent.start_km)
    const end   = nearestPoint(profilePoints, descent.end_km)
    if (!start?.lat || !start?.lon || !end?.lat || !end?.lon) continue

    const bearing = bearingDeg(start.lat, start.lon, end.lat, end.lon)
    result.push({
      kind: 'descent',
      start_km: descent.start_km,
      end_km:   descent.end_km,
      gain_or_drop_m: descent.drop_m,
      avg_grade_pct:  descent.avg_grade_pct,
      bearing_deg: Math.round(bearing),
      wind: classifyWind(bearing, windDirDeg),
    })
  }

  // Sort by start_km ascending
  result.sort((a, b) => a.start_km - b.start_km)
  return result
}
