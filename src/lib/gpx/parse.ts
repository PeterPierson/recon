import { XMLParser } from 'fast-xml-parser'

export interface ProfilePoint {
  distance_km: number
  elevation_m: number
  lat?: number   // present only for GPX uploaded after Phase 8D; old races lack this
  lon?: number
}

export interface ClimbData {
  start_km: number
  end_km: number
  gain_m: number
  length_km: number
  avg_grade_pct: number
  label?: string
}

export interface DescentData {
  start_km: number
  end_km: number
  drop_m: number
  length_km: number
  avg_grade_pct: number
}

export interface ParsedCourse {
  distance_km: number
  elevation_gain_m: number
  max_grade_pct: number
  start_lat: number
  start_lon: number
  profile_points: ProfilePoint[]
  climbs: ClimbData[]
  descents: DescentData[]
}

const RESAMPLE_M = 50
const SMOOTH_WINDOW = 5
const CLIMB_GRADE_PCT = 3
const DESCENT_GRADE_PCT = -3
const MIN_SEGMENT_M = 500

interface RawPoint {
  distanceM: number
  elevationM: number
  lat?: number
  lon?: number
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function resample(rawPoints: RawPoint[], intervalM: number): RawPoint[] {
  if (rawPoints.length < 2) return rawPoints
  const totalM = rawPoints[rawPoints.length - 1].distanceM
  const result: RawPoint[] = []
  let rawIdx = 0

  for (let targetM = 0; targetM <= totalM; targetM += intervalM) {
    while (rawIdx < rawPoints.length - 2 && rawPoints[rawIdx + 1].distanceM <= targetM) {
      rawIdx++
    }
    const p0 = rawPoints[rawIdx]
    const p1 = rawPoints[rawIdx + 1]
    if (p1 === undefined) {
      result.push({ distanceM: targetM, elevationM: p0.elevationM, lat: p0.lat, lon: p0.lon })
    } else {
      const span = p1.distanceM - p0.distanceM
      const t = span === 0 ? 0 : (targetM - p0.distanceM) / span
      result.push({
        distanceM: targetM,
        elevationM: p0.elevationM + t * (p1.elevationM - p0.elevationM),
        lat: p0.lat != null && p1.lat != null ? p0.lat + t * (p1.lat - p0.lat) : undefined,
        lon: p0.lon != null && p1.lon != null ? p0.lon + t * (p1.lon - p0.lon) : undefined,
      })
    }
  }
  return result
}

function movingAverage(points: RawPoint[], window: number): RawPoint[] {
  const half = Math.floor(window / 2)
  return points.map((p, i) => {
    const from = Math.max(0, i - half)
    const to = Math.min(points.length - 1, i + half)
    let sum = 0
    for (let j = from; j <= to; j++) sum += points[j].elevationM
    // lat/lon pass through unchanged — smoothing only applies to elevation
    return { distanceM: p.distanceM, elevationM: sum / (to - from + 1), lat: p.lat, lon: p.lon }
  })
}

function computeGrades(points: RawPoint[], intervalM: number): number[] {
  const grades: number[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const rise = points[i + 1].elevationM - points[i].elevationM
    grades.push((rise / intervalM) * 100)
  }
  return grades
}

interface SegmentRange {
  startGradeIdx: number
  endGradeIdx: number
}

function findSegments(
  grades: number[],
  threshold: number,
  minLengthM: number,
  intervalM: number,
  direction: 'up' | 'down',
): SegmentRange[] {
  const passes = (g: number) => (direction === 'up' ? g >= threshold : g <= threshold)
  const minIntervals = Math.ceil(minLengthM / intervalM)
  const result: SegmentRange[] = []
  let start: number | null = null

  for (let i = 0; i < grades.length; i++) {
    if (passes(grades[i])) {
      if (start === null) start = i
    } else {
      if (start !== null) {
        if (i - start >= minIntervals) result.push({ startGradeIdx: start, endGradeIdx: i - 1 })
        start = null
      }
    }
  }
  if (start !== null && grades.length - start >= minIntervals) {
    result.push({ startGradeIdx: start, endGradeIdx: grades.length - 1 })
  }
  return result
}

const FXP_OPTIONS = { ignoreAttributes: false, attributeNamePrefix: '@_' } as const

function parseTrackPoints(xmlContent: string): Array<{ lat: number; lon: number; ele: number }> {
  const parser = new XMLParser(FXP_OPTIONS)
  const doc = parser.parse(xmlContent)
  const gpx = doc.gpx ?? doc
  const trk = Array.isArray(gpx.trk) ? gpx.trk[0] : gpx.trk
  if (!trk) throw new Error('No <trk> element found in GPX file.')
  const seg = Array.isArray(trk.trkseg) ? trk.trkseg[0] : trk.trkseg
  if (!seg) throw new Error('No <trkseg> element found in GPX file.')
  const raw = Array.isArray(seg.trkpt) ? seg.trkpt : [seg.trkpt]
  return raw.map((p: Record<string, unknown>) => ({
    lat: parseFloat(p['@_lat'] as string),
    lon: parseFloat(p['@_lon'] as string),
    ele: parseFloat((p.ele as string) ?? '0') || 0,
  }))
}

// Lightweight: parse just the first track point without computing the full course.
// Used to backfill start_lat/start_lon on races uploaded before Phase 5.
export function extractStartCoords(xmlContent: string): { lat: number; lon: number } | null {
  try {
    const pts = parseTrackPoints(xmlContent)
    const first = pts[0]
    if (!first) return null
    return { lat: first.lat, lon: first.lon }
  } catch {
    return null
  }
}

function validateGpxContent(xmlContent: string): void {
  if (xmlContent.includes('<Trackpoint')) {
    throw new Error('This looks like a TCX file, not GPX. Please export as GPX from your device.')
  }
  if (xmlContent.includes('<Placemark')) {
    throw new Error('This looks like a KML file, not GPX. Please export as GPX from your device.')
  }
  if (!xmlContent.includes('<trkpt')) {
    throw new Error('This file does not appear to contain GPX track data. Only GPX files with track points are supported.')
  }
}

export function parseGpx(xmlContent: string): ParsedCourse {
  validateGpxContent(xmlContent)

  const trackPoints = parseTrackPoints(xmlContent)
  if (trackPoints.length < 2) {
    throw new Error('GPX file must contain at least one track with 2+ points')
  }

  const startLat = trackPoints[0].lat
  const startLon = trackPoints[0].lon
  const rawPoints: RawPoint[] = [{ distanceM: 0, elevationM: trackPoints[0].ele, lat: trackPoints[0].lat, lon: trackPoints[0].lon }]
  let cumulativeM = 0
  for (let i = 1; i < trackPoints.length; i++) {
    const prev = trackPoints[i - 1]
    const curr = trackPoints[i]
    cumulativeM += haversineM(prev.lat, prev.lon, curr.lat, curr.lon)
    rawPoints.push({ distanceM: cumulativeM, elevationM: curr.ele, lat: curr.lat, lon: curr.lon })
  }

  const resampled = resample(rawPoints, RESAMPLE_M)
  const smoothed = movingAverage(resampled, SMOOTH_WINDOW)
  const grades = computeGrades(smoothed, RESAMPLE_M)

  let elevGainM = 0
  for (let i = 0; i < smoothed.length - 1; i++) {
    const delta = smoothed[i + 1].elevationM - smoothed[i].elevationM
    if (delta > 0) elevGainM += delta
  }

  const maxGrade = grades.reduce((max, g) => Math.max(max, Math.abs(g)), 0)
  const totalKm = smoothed[smoothed.length - 1].distanceM / 1000

  const profilePoints: ProfilePoint[] = smoothed.map((p) => ({
    distance_km: Math.round(p.distanceM / 10) / 100,
    elevation_m: Math.round(p.elevationM),
    lat: p.lat != null ? Math.round(p.lat * 1e6) / 1e6 : undefined,
    lon: p.lon != null ? Math.round(p.lon * 1e6) / 1e6 : undefined,
  }))

  const climbSegs = findSegments(grades, CLIMB_GRADE_PCT, MIN_SEGMENT_M, RESAMPLE_M, 'up')
  const climbs: ClimbData[] = climbSegs.map((s) => {
    const sp = smoothed[s.startGradeIdx]
    const ep = smoothed[s.endGradeIdx + 1]
    const gainM = ep.elevationM - sp.elevationM
    const lengthM = ep.distanceM - sp.distanceM
    return {
      start_km: Math.round(sp.distanceM / 10) / 100,
      end_km: Math.round(ep.distanceM / 10) / 100,
      gain_m: Math.round(gainM),
      length_km: Math.round((lengthM / 1000) * 100) / 100,
      avg_grade_pct: Math.round((gainM / lengthM) * 100 * 10) / 10,
    }
  })

  if (climbs.length > 0) {
    const longestIdx = climbs.reduce((mi, c, i, a) => (c.length_km > a[mi].length_km ? i : mi), 0)
    const steepestIdx = climbs.reduce(
      (mi, c, i, a) => (c.avg_grade_pct > a[mi].avg_grade_pct ? i : mi),
      0,
    )
    if (longestIdx === steepestIdx) {
      climbs[longestIdx].label = 'longest · steepest'
    } else {
      climbs[longestIdx].label = 'longest'
      climbs[steepestIdx].label = 'steepest'
    }
  }

  const descentSegs = findSegments(grades, DESCENT_GRADE_PCT, MIN_SEGMENT_M, RESAMPLE_M, 'down')
  const descents: DescentData[] = descentSegs.map((s) => {
    const sp = smoothed[s.startGradeIdx]
    const ep = smoothed[s.endGradeIdx + 1]
    const dropM = sp.elevationM - ep.elevationM
    const lengthM = ep.distanceM - sp.distanceM
    return {
      start_km: Math.round(sp.distanceM / 10) / 100,
      end_km: Math.round(ep.distanceM / 10) / 100,
      drop_m: Math.round(dropM),
      length_km: Math.round((lengthM / 1000) * 100) / 100,
      avg_grade_pct: Math.round((-dropM / lengthM) * 100 * 10) / 10,
    }
  })

  return {
    distance_km: Math.round(totalKm * 100) / 100,
    elevation_gain_m: Math.round(elevGainM),
    max_grade_pct: Math.round(maxGrade * 10) / 10,
    start_lat: startLat,
    start_lon: startLon,
    profile_points: profilePoints,
    climbs,
    descents,
  }
}
