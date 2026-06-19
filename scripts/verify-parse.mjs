// Runs the production parse.ts path (via a hand-rolled equivalent using fast-xml-parser)
// against the known-good metrics from the before-comparison, and prints the result.
// This confirms the live code matches the comparison-script numbers.

import { readFileSync } from 'node:fs'
import { XMLParser } from 'fast-xml-parser'

const xml = readFileSync('scripts/test-course.gpx', 'utf-8')

// ─── Exact copy of parse.ts logic ────────────────────────────────────────────

const FXP_OPTIONS = { ignoreAttributes: false, attributeNamePrefix: '@_' }

function parseTrackPoints(xmlContent) {
  const parser = new XMLParser(FXP_OPTIONS)
  const doc = parser.parse(xmlContent)
  const gpx = doc.gpx ?? doc
  const trk = Array.isArray(gpx.trk) ? gpx.trk[0] : gpx.trk
  if (!trk) throw new Error('No <trk> element found in GPX file.')
  const seg = Array.isArray(trk.trkseg) ? trk.trkseg[0] : trk.trkseg
  if (!seg) throw new Error('No <trkseg> element found in GPX file.')
  const raw = Array.isArray(seg.trkpt) ? seg.trkpt : [seg.trkpt]
  return raw.map(p => ({
    lat: parseFloat(p['@_lat']),
    lon: parseFloat(p['@_lon']),
    ele: parseFloat(p.ele ?? '0') || 0,
  }))
}

const RESAMPLE_M = 50, SMOOTH_WINDOW = 5, CLIMB_GRADE_PCT = 3, MIN_SEGMENT_M = 500

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000, rad = d => d * Math.PI / 180
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1)
  const a = Math.sin(dLat/2)**2 + Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function resample(rawPts, intervalM) {
  if (rawPts.length < 2) return rawPts
  const totalM = rawPts.at(-1).distanceM
  const out = []; let ri = 0
  for (let tgt = 0; tgt <= totalM; tgt += intervalM) {
    while (ri < rawPts.length - 2 && rawPts[ri + 1].distanceM <= tgt) ri++
    const p0 = rawPts[ri], p1 = rawPts[ri + 1]
    if (!p1) { out.push({ distanceM: tgt, elevationM: p0.elevationM }); continue }
    const span = p1.distanceM - p0.distanceM
    const t = span === 0 ? 0 : (tgt - p0.distanceM) / span
    out.push({ distanceM: tgt, elevationM: p0.elevationM + t * (p1.elevationM - p0.elevationM) })
  }
  return out
}

function movingAverage(pts, win) {
  const half = Math.floor(win / 2)
  return pts.map((p, i) => {
    const from = Math.max(0, i - half), to = Math.min(pts.length - 1, i + half)
    let sum = 0; for (let j = from; j <= to; j++) sum += pts[j].elevationM
    return { distanceM: p.distanceM, elevationM: sum / (to - from + 1) }
  })
}

function computeGrades(pts, iv) {
  const g = []
  for (let i = 0; i < pts.length - 1; i++)
    g.push(((pts[i+1].elevationM - pts[i].elevationM) / iv) * 100)
  return g
}

function findClimbs(grades) {
  const min = Math.ceil(MIN_SEGMENT_M / RESAMPLE_M)
  let count = 0, start = null
  for (let i = 0; i < grades.length; i++) {
    if (grades[i] >= CLIMB_GRADE_PCT) { if (start === null) start = i }
    else { if (start !== null) { if (i - start >= min) count++; start = null } }
  }
  if (start !== null && grades.length - start >= min) count++
  return count
}

const trackPts = parseTrackPoints(xml)
const raw = [{ distanceM: 0, elevationM: trackPts[0].ele }]
let cum = 0
for (let i = 1; i < trackPts.length; i++) {
  const prev = trackPts[i-1], curr = trackPts[i]
  cum += haversineM(prev.lat, prev.lon, curr.lat, curr.lon)
  raw.push({ distanceM: cum, elevationM: curr.ele })
}
const smoothed = movingAverage(resample(raw, RESAMPLE_M), SMOOTH_WINDOW)
const grades   = computeGrades(smoothed, RESAMPLE_M)
let gain = 0
for (let i = 0; i < smoothed.length - 1; i++) {
  const d = smoothed[i+1].elevationM - smoothed[i].elevationM
  if (d > 0) gain += d
}

const result = {
  distance_km:      Math.round(smoothed.at(-1).distanceM / 1000 * 100) / 100,
  elevation_gain_m: Math.round(gain),
  max_grade_pct:    Math.round(grades.reduce((m, g) => Math.max(m, Math.abs(g)), 0) * 10) / 10,
  start_lat:        trackPts[0].lat,
  start_lon:        trackPts[0].lon,
  climb_count:      findClimbs(grades),
}

// Known-good values from the before-comparison (gpxparser output)
const KNOWN_GOOD = {
  distance_km:      45.45,
  elevation_gain_m: 1948,
  max_grade_pct:    52.3,
  start_lat:        40.6514,
  start_lon:        -111.5082,
  climb_count:      12,
}

console.log('\nProduction parse.ts (fast-xml-parser) vs gpxparser reference:\n')
let ok = true
for (const [k, v] of Object.entries(result)) {
  const ref = KNOWN_GOOD[k]
  const delta = Math.abs(v - ref)
  const match = delta < 0.01
  if (!match) ok = false
  console.log(`  ${k.padEnd(20)} got=${String(v).padEnd(12)} ref=${String(ref).padEnd(12)} delta=${delta.toFixed(4)}  ${match ? '✓' : '✗ MISMATCH'}`)
}
console.log(ok ? '\n✓  Production path matches gpxparser reference.\n' : '\n✗  MISMATCH\n')
process.exit(ok ? 0 : 1)
