// Generates a realistic MTB course GPX: ~42km, ~1400m gain, 3 distinct climbs.
// Coordinates trace a rough loop near Park City, UT (real region, synthetic path).

const START_LAT = 40.6514
const START_LON = -111.5082
const POINTS = 2200          // dense track — ~19m spacing for 42km

function elevationProfile(t) {
  // t in [0, 1]. Returns elevation in meters.
  // Base: 2100m. Three climbs with descents between.
  const base = 2100
  // Climb 1: gradual 8km ramp, +550m, then descent
  const c1 = t < 0.19
    ? 550 * (t / 0.19)
    : t < 0.26
    ? 550 * (1 - (t - 0.19) / 0.07)
    : 0
  // Flat-ish valley for 3km
  // Climb 2: steep 5km, +480m
  const c2 = t > 0.33 && t < 0.45
    ? 480 * Math.sin(Math.PI * (t - 0.33) / 0.12)
    : 0
  // Climb 3: long 12km grind, +650m, then final descent home
  const c3 = t > 0.55 && t < 0.82
    ? 650 * Math.sin(Math.PI * (t - 0.55) / 0.27)
    : 0
  // Small noise to simulate real terrain
  const noise = 8 * Math.sin(t * 317) + 5 * Math.sin(t * 711)
  return base + c1 + c2 + c3 + noise
}

function latLon(t) {
  // Traces a rough loop. Uses slow drift + slight sinusoidal bends.
  const lat = START_LAT + 0.18 * Math.sin(Math.PI * t)
              + 0.012 * Math.sin(t * 13)
  const lon = START_LON + 0.32 * t * (1 - t * 0.4)
              + 0.015 * Math.sin(t * 9)
  return { lat, lon }
}

const pts = []
for (let i = 0; i < POINTS; i++) {
  const t = i / (POINTS - 1)
  const { lat, lon } = latLon(t)
  const ele = elevationProfile(t)
  pts.push({ lat, lon, ele })
}

const trkpts = pts.map(p =>
  `    <trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon.toFixed(7)}">` +
  `<ele>${p.ele.toFixed(1)}</ele>` +
  `<time>2026-07-19T07:${String(Math.floor(Math.random()*59)).padStart(2,'0')}:00Z</time>` +
  `</trkpt>`
).join('\n')

const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Recon test" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>Park City Enduro Test Course</name>
    <time>2026-07-19T07:00:00Z</time>
  </metadata>
  <trk>
    <name>PC Enduro Loop</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`

import { writeFileSync } from 'node:fs'
writeFileSync('scripts/test-course.gpx', gpx)
console.log(`Generated ${POINTS} track points.`)
