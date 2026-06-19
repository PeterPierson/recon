// Runs both parsers on the same GPX file, prints side-by-side metrics.
// Usage: node scripts/compare-parsers.mjs scripts/test-course.gpx

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { XMLParser } from 'fast-xml-parser'

const require = createRequire(import.meta.url)

const file = process.argv[2]
if (!file) { console.error('Usage: node compare-parsers.mjs <file.gpx>'); process.exit(1) }

const xml = readFileSync(file, 'utf-8')

// ─── Shared downstream math — exact copy of the logic in src/lib/gpx/parse.ts ──

const RESAMPLE_M        = 50
const SMOOTH_WINDOW     = 5
const CLIMB_GRADE_PCT   = 3
const MIN_SEGMENT_M     = 500

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000
  const rad = d => d * Math.PI / 180
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1)
  const a = Math.sin(dLat/2)**2 + Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function resample(rawPts, intervalM) {
  if (rawPts.length < 2) return rawPts
  const totalM = rawPts.at(-1).distanceM
  const out = []
  let ri = 0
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
    let sum = 0
    for (let j = from; j <= to; j++) sum += pts[j].elevationM
    return { distanceM: p.distanceM, elevationM: sum / (to - from + 1) }
  })
}

function computeGrades(pts, intervalM) {
  const g = []
  for (let i = 0; i < pts.length - 1; i++)
    g.push(((pts[i+1].elevationM - pts[i].elevationM) / intervalM) * 100)
  return g
}

function findClimbCount(grades, threshold, minLengthM, intervalM) {
  const minIntervals = Math.ceil(minLengthM / intervalM)
  let count = 0, start = null
  for (let i = 0; i < grades.length; i++) {
    if (grades[i] >= threshold) {
      if (start === null) start = i
    } else {
      if (start !== null) {
        if (i - start >= minIntervals) count++
        start = null
      }
    }
  }
  if (start !== null && grades.length - start >= minIntervals) count++
  return count
}

function metricsFromPoints(trackPts) {
  // trackPts: [{lat, lon, ele}]
  const raw = [{ distanceM: 0, elevationM: trackPts[0].ele }]
  let cum = 0
  for (let i = 1; i < trackPts.length; i++) {
    const prev = trackPts[i-1], curr = trackPts[i]
    cum += haversineM(prev.lat, prev.lon, curr.lat, curr.lon)
    raw.push({ distanceM: cum, elevationM: curr.ele })
  }
  const resampled = resample(raw, RESAMPLE_M)
  const smoothed  = movingAverage(resampled, SMOOTH_WINDOW)
  const grades    = computeGrades(smoothed, RESAMPLE_M)

  let gain = 0
  for (let i = 0; i < smoothed.length - 1; i++) {
    const d = smoothed[i+1].elevationM - smoothed[i].elevationM
    if (d > 0) gain += d
  }
  return {
    distance_km:      Math.round(smoothed.at(-1).distanceM / 1000 * 100) / 100,
    elevation_gain_m: Math.round(gain),
    max_grade_pct:    Math.round(grades.reduce((m, g) => Math.max(m, Math.abs(g)), 0) * 10) / 10,
    start_lat:        trackPts[0].lat,
    start_lon:        trackPts[0].lon,
    climb_count:      findClimbCount(grades, CLIMB_GRADE_PCT, MIN_SEGMENT_M, RESAMPLE_M),
  }
}

// ─── BEFORE: gpxparser ──────────────────────────────────────────────────────

const GpxParser = require('gpxparser')
const jsdomGlobal = require('jsdom-global')
const cleanup = jsdomGlobal()
const gparser = new GpxParser()
gparser.parse(xml)
const rawPtsBefore = (gparser.tracks[0]?.points ?? []).map(p => ({
  lat: p.lat, lon: p.lon, ele: p.ele ?? 0,
}))
cleanup()

// ─── AFTER: fast-xml-parser ─────────────────────────────────────────────────

function extractWithFastXml(xmlStr) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' })
  const doc = parser.parse(xmlStr)
  const gpx = doc.gpx ?? doc
  const trk = Array.isArray(gpx.trk) ? gpx.trk[0] : gpx.trk
  if (!trk) throw new Error('No <trk> element found')
  const seg = Array.isArray(trk.trkseg) ? trk.trkseg[0] : trk.trkseg
  if (!seg) throw new Error('No <trkseg> found')
  const pts = Array.isArray(seg.trkpt) ? seg.trkpt : [seg.trkpt]
  return pts.map(p => ({
    lat: parseFloat(p['@_lat']),
    lon: parseFloat(p['@_lon']),
    ele: parseFloat(p.ele ?? 0) || 0,
  }))
}

const rawPtsAfter = extractWithFastXml(xml)

// ─── Compute and compare ─────────────────────────────────────────────────────

console.log(`\nFile: ${file}`)
console.log(`Track points — before (gpxparser): ${rawPtsBefore.length}  |  after (fast-xml-parser): ${rawPtsAfter.length}`)

const before = metricsFromPoints(rawPtsBefore)
const after  = metricsFromPoints(rawPtsAfter)

const ROWS = [
  { key: 'distance_km',      unit: 'km', dp: 2, tol: 0.05 },
  { key: 'elevation_gain_m', unit: 'm',  dp: 0, tol: 1 },
  { key: 'max_grade_pct',    unit: '%',  dp: 1, tol: 0.1 },
  { key: 'start_lat',        unit: '°',  dp: 7, tol: 1e-6 },
  { key: 'start_lon',        unit: '°',  dp: 7, tol: 1e-6 },
  { key: 'climb_count',      unit: '',   dp: 0, tol: 0 },
]

console.log('\n┌─────────────────────────┬──────────────────┬──────────────────┬──────────┐')
console.log('│ Metric                  │ gpxparser (before│ fast-xml (after) │ Delta    │')
console.log('├─────────────────────────┼──────────────────┼──────────────────┼──────────┤')

let allMatch = true
for (const { key, unit, dp, tol } of ROWS) {
  const b = before[key], a = after[key]
  const delta = Math.abs(b - a)
  const match = delta <= tol
  if (!match) allMatch = false
  const flag   = match ? '✓' : '✗'
  const label  = `${key}${unit ? ' ('+unit+')' : ''}`.padEnd(24)
  const bStr   = b.toFixed ? b.toFixed(dp) : String(b)
  const aStr   = a.toFixed ? a.toFixed(dp) : String(a)
  const dStr   = delta.toFixed ? delta.toFixed(Math.max(dp,1)) : String(delta)
  console.log(`│ ${label}│ ${bStr.padEnd(16)}│ ${aStr.padEnd(16)}│ ${dStr.padStart(6)} ${flag} │`)
}
console.log('└─────────────────────────┴──────────────────┴──────────────────┴──────────┘')

console.log('\nFirst 3 track points:')
console.log('  before (gpxparser):       ' + rawPtsBefore.slice(0,3).map(p => `(${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}, ${p.ele.toFixed(1)}m)`).join('  '))
console.log('  after  (fast-xml-parser): ' + rawPtsAfter.slice(0,3).map(p => `(${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}, ${p.ele.toFixed(1)}m)`).join('  '))

console.log(allMatch ? '\n✓  All metrics match within tolerance.\n' : '\n✗  MISMATCH — see table above.\n')
process.exit(allMatch ? 0 : 1)
