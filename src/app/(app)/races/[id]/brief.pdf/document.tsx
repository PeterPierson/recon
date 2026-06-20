import {
  Document,
  Page,
  View,
  Text,
  Svg,
  Path,
  Line,
  Circle,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer'
import type { WeatherData } from '@/lib/weather/types'
import type { FuelingPlan } from '@/lib/fueling/types'
import type { ChecklistData } from '@/lib/checklist/types'
import type { PacingPlan } from '@/lib/pacing/types'
import type { ProfilePoint } from '@/lib/gpx/parse'
import {
  displayTemperature,
  displayWindSpeed,
  displayFluid,
  displayDistance,
  displayElevation,
  type UnitPreference,
} from '@/lib/units'

// 3"×4" panels centered on Letter (612×792pt)
// Fold lines at x=306, y=396 — true center of Letter sheet ✓
// Folded: 216×288pt = 3.0"×4.0" jersey pocket
const PW = 216        // panel width  (3.0")
const PH = 288        // panel height (4.0")
const PAGE_LEFT = 90  // (612 - 432) / 2
const PAGE_TOP = 108  // (792 - 576) / 2
const PAD = 9

const ACCENT = '#ff7a45'
const TEXT_PRIMARY = '#1a1a1a'
const TEXT_SECONDARY = '#555555'
const TEXT_TERTIARY = '#888888'
const BORDER = '#dddddd'
const FOLD_GUIDE = '#cccccc'

export interface BriefData {
  race: {
    id: string
    name: string
    race_date: string | null
    location: string | null
    discipline: string | null
  }
  pacing: PacingPlan | null
  fueling: FuelingPlan | null
  weather: WeatherData | null
  checklist: ChecklistData | null
  refCode: string
  profilePoints: ProfilePoint[]
  unitPref: UnitPreference
  lapCount: number | null
  lapMode: string | null
  effectiveLaps: number
  lapDistKm: number | null
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function elevAtDistance(distKm: number, pts: ProfilePoint[]): number {
  if (pts.length === 0) return 0
  if (distKm <= pts[0].distance_km) return pts[0].elevation_m
  const last = pts[pts.length - 1]
  if (distKm >= last.distance_km) return last.elevation_m
  let i = 0
  while (i < pts.length - 2 && pts[i + 1].distance_km < distKm) i++
  const a = pts[i], b = pts[i + 1]
  const span = b.distance_km - a.distance_km
  return span <= 0 ? a.elevation_m : a.elevation_m + ((distKm - a.distance_km) / span) * (b.elevation_m - a.elevation_m)
}

function gradeAtDistance(distKm: number, pts: ProfilePoint[]): number {
  if (pts.length < 2) return 0
  let i = 0
  while (i < pts.length - 2 && pts[i + 1].distance_km < distKm) i++
  const a = pts[i], b = pts[i + 1]
  const dDist = (b.distance_km - a.distance_km) * 1000
  return dDist <= 0 ? 0 : ((b.elevation_m - a.elevation_m) / dDist) * 100
}

function terrainGlyph(distKm: number, pts: ProfilePoint[]): string {
  const g = gradeAtDistance(distKm, pts)
  if (g > 2) return '↗'
  if (g < -2) return '↘'
  return '→'
}

function fmtTime(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m}m`
}

function fmtDate(d: string | null): string {
  return d
    ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
    : '—'
}

// ── Shared styles ─────────────────────────────────────────────────────────────

const st = StyleSheet.create({
  page: { backgroundColor: '#ffffff', fontFamily: 'Helvetica', fontSize: 8, color: TEXT_PRIMARY },
  label: {
    fontSize: 7, color: TEXT_TERTIARY, textTransform: 'uppercase',
    letterSpacing: 0.8, fontFamily: 'Courier', marginBottom: 4,
  },
  metaLabel: {
    fontSize: 6.5, color: TEXT_TERTIARY, textTransform: 'uppercase',
    letterSpacing: 0.5, fontFamily: 'Courier', marginBottom: 1,
  },
  metaValue: { fontSize: 10, color: TEXT_PRIMARY, fontFamily: 'Courier', fontWeight: 'bold' },
  row: {
    flexDirection: 'row', paddingVertical: 2,
    borderBottomWidth: 0.4, borderBottomColor: BORDER,
  },
  mono: { fontFamily: 'Courier' },
  dimText: { color: TEXT_TERTIARY, fontSize: 8, fontFamily: 'Courier' },
})

// ── SVG primitives ────────────────────────────────────────────────────────────

function ContourMarkPdf({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Path d="M256 108 C 330 110 404 176 402 252 C 400 332 332 402 256 404 C 178 406 110 334 108 256 C 106 180 182 106 256 108 Z" fill="none" stroke="rgba(255,122,69,0.22)" strokeWidth={9} />
      <Path d="M256 146 C 318 148 368 200 366 258 C 364 322 314 364 256 366 C 196 368 146 320 144 258 C 142 200 196 144 256 146 Z" fill="none" stroke="rgba(255,122,69,0.42)" strokeWidth={10} />
      <Path d="M256 184 C 300 186 330 218 328 258 C 326 298 296 326 256 328 C 218 330 186 302 184 262 C 182 222 214 182 256 184 Z" fill="none" stroke="rgba(255,122,69,0.72)" strokeWidth={11} />
      <Path d="M256 220 C 280 220 296 238 295 258 C 294 282 278 296 256 296 C 234 296 218 280 217 258 C 216 238 232 220 256 220 Z" fill={ACCENT} />
    </Svg>
  )
}

function ElevationProfile({
  points,
  width,
  height = 46,
  fuelPoints,
}: {
  points: ProfilePoint[]
  width: number
  height?: number
  fuelPoints?: Array<{ distance_km: number }>
}) {
  if (points.length < 2) return null
  const W = width, H = height
  const minElev = Math.min(...points.map(p => p.elevation_m))
  const maxElev = Math.max(...points.map(p => p.elevation_m))
  const maxDist = points[points.length - 1].distance_km
  const elevRange = Math.max(maxElev - minElev, 1)
  const toX = (d: number) => (d / maxDist) * W
  const toY = (e: number) => H - ((e - minElev) / elevRange) * (H - 4)

  const step = Math.max(1, Math.floor(points.length / 200))
  const sampled = points.filter((_, i) => i % step === 0 || i === points.length - 1)
  const pathD = sampled.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.distance_km).toFixed(1)} ${toY(p.elevation_m).toFixed(1)}`).join(' ')
  const fillD = `${pathD} L ${toX(maxDist).toFixed(1)} ${H} L 0 ${H} Z`

  const fuelXY = fuelPoints?.map(fp => ({
    x: toX(Math.min(fp.distance_km, maxDist)),
    y: toY(elevAtDistance(Math.min(fp.distance_km, maxDist), points)),
  })) ?? []

  return (
    <Svg width={W} height={H + 2} style={{ marginBottom: 3 }}>
      <Path d={fillD} fill="rgba(255,122,69,0.06)" />
      <Path d={pathD} stroke={ACCENT} strokeWidth={0.8} fill="none" />
      <Line x1={0} y1={H} x2={W} y2={H} stroke={BORDER} strokeWidth={0.4} />
      {fuelXY.map((pt, i) => (
        <Line key={`drop-${i}`} x1={pt.x} y1={pt.y} x2={pt.x} y2={H} stroke="rgba(255,122,69,0.22)" strokeWidth={0.5} strokeDasharray="2 2" />
      ))}
      {fuelXY.map((pt, i) => (
        <Circle key={`dot-${i}`} cx={pt.x} cy={pt.y} r={2.2} fill={ACCENT} />
      ))}
    </Svg>
  )
}

// ── Panel content components ──────────────────────────────────────────────────

// Outer face A — pacing glance (Front BL): large bold time, key segments, centered
function PacingGlanceContent({ data }: { data: BriefData }) {
  const { pacing, unitPref, effectiveLaps, lapDistKm, lapCount, profilePoints } = data

  if (!pacing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={[st.dimText, { textAlign: 'center' }]}>
          {'Upload GPX + set\nprofile for pacing.'}
        </Text>
      </View>
    )
  }

  const isLapped = effectiveLaps > 1
  const segments = pacing.segments ?? []

  const perLapLow = isLapped && lapCount ? pacing.total_time_low_s / lapCount : null
  const perLapHigh = isLapped && lapCount ? pacing.total_time_high_s / lapCount : null
  const perLapMid = isLapped && lapCount ? pacing.total_time_mid_s / lapCount : null

  // Key segments: climbs first, then descents, then steady — up to 6, in course order
  const climbs = segments.filter(s => s.type === 'climb').sort((a, b) => (b.estimated_time_s ?? 0) - (a.estimated_time_s ?? 0))
  const descents = segments.filter(s => s.type === 'descent').sort((a, b) => (b.estimated_time_s ?? 0) - (a.estimated_time_s ?? 0))
  const steadies = segments.filter(s => s.type !== 'climb' && s.type !== 'descent').sort((a, b) => (b.estimated_time_s ?? 0) - (a.estimated_time_s ?? 0))
  const keySegs = [...climbs, ...descents, ...steadies]
    .slice(0, 6)
    .sort((a, b) => a.start_km - b.start_km)

  const displayProfile = isLapped && lapDistKm
    ? profilePoints.filter(p => p.distance_km <= lapDistKm + 0.05)
    : profilePoints

  const contentW = PW - PAD * 2

  return (
    <View style={{ flex: 1 }}>
      {/* Section label — centered */}
      <Text style={[st.label, { textAlign: 'center', marginBottom: 5 }]}>
        {isLapped ? 'Per-lap pacing' : 'Pacing'}
      </Text>

      {/* Hero time — big + bold + centered */}
      <Text style={{
        fontSize: 26, fontFamily: 'Helvetica-Bold', color: TEXT_PRIMARY,
        textAlign: 'center', letterSpacing: -0.5, marginBottom: 1,
      }}>
        {isLapped && perLapLow != null && perLapHigh != null
          ? `${fmtTime(perLapLow)}–${fmtTime(perLapHigh)}`
          : `${fmtTime(pacing.total_time_low_s)}–${fmtTime(pacing.total_time_high_s)}`}
      </Text>
      <Text style={{
        fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier',
        textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.6,
        marginBottom: isLapped ? 3 : 8,
      }}>
        {isLapped ? 'per lap' : 'finish window'}
      </Text>

      {/* Total if lapped */}
      {isLapped && lapCount && perLapMid != null && (
        <Text style={{
          fontSize: 9, fontFamily: 'Helvetica-Bold', color: TEXT_SECONDARY,
          textAlign: 'center', marginBottom: 8,
        }}>
          {lapCount} laps · {fmtTime(pacing.total_time_low_s)}–{fmtTime(pacing.total_time_high_s)} total
        </Text>
      )}

      {/* Mini elevation profile */}
      {displayProfile.length > 1 && (
        <ElevationProfile points={displayProfile} width={contentW} height={34} />
      )}

      {isLapped && (
        <Text style={{ fontSize: 6.5, color: TEXT_TERTIARY, fontFamily: 'Courier', textAlign: 'center', marginBottom: 2 }}>
          Profile: one lap · repeats ×{effectiveLaps}
        </Text>
      )}

      {/* Key segments table */}
      {keySegs.length > 0 && (
        <View style={{ marginTop: 5 }}>
          <View style={{ flexDirection: 'row', marginBottom: 2 }}>
            <Text style={[st.dimText, { width: 46 }]}>
              {isLapped ? 'km (lap)' : 'km'}
            </Text>
            <Text style={[st.dimText, { flex: 1 }]}>effort</Text>
            <Text style={[st.dimText, { width: 26, textAlign: 'right' }]}>time</Text>
          </View>
          {keySegs.map((seg, i) => (
            <View key={i} style={[st.row, { alignItems: 'center' }]}>
              <Text style={[st.mono, { fontSize: 8, width: 46, color: TEXT_SECONDARY }]}>
                {seg.start_km.toFixed(1)}–{seg.end_km.toFixed(1)}
              </Text>
              <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', flex: 1, color: TEXT_PRIMARY }}>
                {seg.target_power_w
                  ? `${Math.round(seg.target_power_w * 0.92)}–${seg.target_power_w}w`
                  : seg.type === 'climb' ? 'climb'
                    : seg.type === 'descent' ? 'descend'
                    : 'steady'}
              </Text>
              <Text style={[st.mono, { fontSize: 8, fontWeight: 'bold', width: 26, textAlign: 'right', color: TEXT_PRIMARY }]}>
                {seg.estimated_time_s ? fmtTime(seg.estimated_time_s) : ''}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

// Outer face B — fuel glance (Back TL): large bold carbs/hr, full-race timeline, centered
function FuelGlanceContent({ data }: { data: BriefData }) {
  const { fueling, pacing, profilePoints, unitPref, effectiveLaps, lapDistKm, lapCount } = data
  const contentW = PW - PAD * 2
  const isLapped = effectiveLaps > 1

  if (!fueling) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={[st.dimText, { textAlign: 'center' }]}>
          {'Upload GPX + set\nprofile for fueling.'}
        </Text>
      </View>
    )
  }

  // Per-hour rates from full-race totals ÷ race duration
  const durLow = pacing?.total_time_low_s ?? 3600
  const durHigh = pacing?.total_time_high_s ?? 3600
  const carbLowHr = Math.round(fueling.totals.carb_low_g / (durHigh / 3600))
  const carbHighHr = Math.round(fueling.totals.carb_high_g / (durLow / 3600))
  const fluidLowHr = Math.round(fueling.totals.fluid_low_ml / (durHigh / 3600))
  const fluidHighHr = Math.round(fueling.totals.fluid_high_ml / (durLow / 3600))
  const sodiumLowHr = Math.round(fueling.totals.sodium_low_mg / (durHigh / 3600))
  const sodiumHighHr = Math.round(fueling.totals.sodium_high_mg / (durLow / 3600))

  const lapDist = lapDistKm ?? (profilePoints.length > 0 ? profilePoints[profilePoints.length - 1].distance_km : 1)
  const displayProfile = isLapped && lapDistKm
    ? profilePoints.filter(p => p.distance_km <= lapDistKm + 0.05)
    : profilePoints

  // Profile markers: first lap positions only
  const fuelMarkers = fueling.timeline
    .filter(e => !isLapped || e.distance_km <= lapDist + 0.1)
    .map(e => ({ distance_km: isLapped ? e.distance_km % (lapDist || 1) : e.distance_km }))

  // Full-race timeline — show up to 12 events (spans all laps)
  const timeline = fueling.timeline.slice(0, 12)

  return (
    <View style={{ flex: 1 }}>
      {/* Section label */}
      <Text style={[st.label, { textAlign: 'center', marginBottom: 5 }]}>
        {isLapped ? `Fuel · all ${lapCount} laps` : 'Fuel on course'}
      </Text>

      {/* Hero carbs/hr */}
      <Text style={{
        fontSize: 24, fontFamily: 'Helvetica-Bold', color: TEXT_PRIMARY,
        textAlign: 'center', letterSpacing: -0.5, marginBottom: 1,
      }}>
        {carbLowHr}–{carbHighHr}g
      </Text>
      <Text style={{
        fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier',
        textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.6,
        marginBottom: 5,
      }}>
        carbs / hr
      </Text>

      {/* Fluid + sodium — bold, side by side */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 7, paddingBottom: 5, borderBottomWidth: 0.4, borderBottomColor: BORDER }}>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold', color: TEXT_PRIMARY }}>
            {displayFluid(fluidLowHr, unitPref)}–{displayFluid(fluidHighHr, unitPref)}
          </Text>
          <Text style={{ fontSize: 6.5, color: TEXT_TERTIARY, fontFamily: 'Courier', textTransform: 'uppercase', letterSpacing: 0.4 }}>fluid/hr</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold', color: TEXT_PRIMARY }}>
            {sodiumLowHr}–{sodiumHighHr}mg
          </Text>
          <Text style={{ fontSize: 6.5, color: TEXT_TERTIARY, fontFamily: 'Courier', textTransform: 'uppercase', letterSpacing: 0.4 }}>sodium/hr</Text>
        </View>
      </View>

      {/* Mini profile with fuel stop dots */}
      {displayProfile.length > 1 && (
        <ElevationProfile points={displayProfile} width={contentW} height={30} fuelPoints={fuelMarkers} />
      )}

      {isLapped && (
        <Text style={{ fontSize: 6.5, color: TEXT_TERTIARY, fontFamily: 'Courier', textAlign: 'center', marginBottom: 2 }}>
          Profile: lap 1 stops · repeat each lap
        </Text>
      )}

      {/* Full-race timeline */}
      {timeline.map((entry, i) => {
        const glyph = terrainGlyph(
          isLapped ? entry.distance_km % (lapDist || 1) : entry.distance_km,
          displayProfile
        )
        return (
          <View key={i} style={[st.row, { alignItems: 'center' }]}>
            <Text style={[st.mono, { fontSize: 8, width: 12, color: ACCENT }]}>{glyph}</Text>
            <Text style={[st.mono, { fontSize: 8, fontWeight: 'bold', width: 26, color: TEXT_SECONDARY }]}>
              +{Math.round(entry.elapsed_time_s / 60)}m
            </Text>
            <Text style={[st.mono, { fontSize: 8, width: 32, color: TEXT_SECONDARY }]}>
              {displayDistance(entry.distance_km, unitPref)}
            </Text>
            <Text style={{ fontSize: 8, flex: 1, color: TEXT_PRIMARY }}>
              {entry.carb_g}g · {displayFluid(entry.fluid_ml, unitPref)}{entry.include_sodium ? ' Na' : ''}
            </Text>
          </View>
        )
      })}
      {fueling.timeline.length > 12 && (
        <Text style={[st.dimText, { marginTop: 2, textAlign: 'center', fontSize: 7 }]}>
          +{fueling.timeline.length - 12} more events
        </Text>
      )}
    </View>
  )
}

function CourseContent({ data }: { data: BriefData }) {
  const { profilePoints, unitPref, effectiveLaps, lapDistKm, lapCount } = data
  const isLapped = effectiveLaps > 1

  const displayProfile = isLapped && lapDistKm
    ? profilePoints.filter(p => p.distance_km <= lapDistKm + 0.05)
    : profilePoints

  const lastPoint = displayProfile[displayProfile.length - 1]
  const dist = lastPoint?.distance_km ?? 0
  const minElev = displayProfile.length ? Math.min(...displayProfile.map(p => p.elevation_m)) : 0
  const maxElev = displayProfile.length ? Math.max(...displayProfile.map(p => p.elevation_m)) : 0
  const gain = maxElev - minElev

  const contentW = PW - PAD * 2

  return (
    <View style={{ flex: 1 }}>
      <Text style={st.label}>Course</Text>
      {displayProfile.length > 1 && (
        <ElevationProfile points={displayProfile} width={contentW} height={64} />
      )}

      <View style={{ flexDirection: 'row', marginBottom: 6, gap: 6 }}>
        {isLapped && lapCount && lapDistKm ? (
          <View style={{ flex: 1 }}>
            <Text style={st.metaLabel}>Format</Text>
            <Text style={[st.metaValue, { fontSize: 10 }]}>
              {lapCount} × {displayDistance(lapDistKm, unitPref)}
            </Text>
            <Text style={{ fontSize: 8, color: TEXT_TERTIARY, fontFamily: 'Courier' }}>
              {displayDistance(lapDistKm * lapCount, unitPref)} total
            </Text>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <Text style={st.metaLabel}>Distance</Text>
            <Text style={st.metaValue}>{displayDistance(dist, unitPref)}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={st.metaLabel}>Elevation</Text>
          <Text style={st.metaValue}>+{displayElevation(gain, unitPref)}</Text>
        </View>
      </View>

      {isLapped && (
        <Text style={{ fontSize: 8, color: TEXT_TERTIARY, fontFamily: 'Courier' }}>
          Profile shows one lap · repeats ×{effectiveLaps}
        </Text>
      )}
    </View>
  )
}

function CoverContent({ data }: { data: BriefData }) {
  const { race, refCode, lapCount, lapDistKm, unitPref, effectiveLaps } = data
  const isLapped = effectiveLaps > 1
  const distDisplay = isLapped && lapDistKm && lapCount
    ? `${lapCount} × ${displayDistance(lapDistKm, unitPref)}`
    : null

  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      {/* Top mark */}
      <View style={{ alignItems: 'center', paddingTop: 16 }}>
        <ContourMarkPdf size={44} />
      </View>

      {/* Race info */}
      <View style={{ paddingHorizontal: 2 }}>
        <Text style={{ fontSize: 13, fontFamily: 'Helvetica-Bold', color: TEXT_PRIMARY, marginBottom: 5, lineHeight: 1.15 }}>
          {race.name}
        </Text>
        {race.location && (
          <Text style={{ fontSize: 8, color: TEXT_SECONDARY, marginBottom: 2 }}>{race.location}</Text>
        )}
        <Text style={{ fontSize: 8, color: TEXT_SECONDARY, fontFamily: 'Courier', marginBottom: 6 }}>
          {fmtDate(race.race_date)}
          {distDisplay ? `  ·  ${distDisplay}` : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Text style={{ fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier', textTransform: 'uppercase', letterSpacing: 0.4 }}>
            {race.discipline?.toUpperCase() ?? 'RACE'}
          </Text>
          <Text style={{ fontSize: 7, color: ACCENT, fontFamily: 'Courier', letterSpacing: 0.4 }}>
            {refCode}
          </Text>
        </View>
        {isLapped && lapCount && lapDistKm && (
          <Text style={{ fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier', marginTop: 2 }}>
            {displayDistance(lapDistKm * lapCount, unitPref)} total · {lapCount} laps
          </Text>
        )}
      </View>

      {/* Footer: brand + assembly guide */}
      <View>
        <Text style={{ fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier', letterSpacing: 0.3, marginBottom: 6 }}>
          ridewithrecon.com
        </Text>
        {/* Assembly guide — inside cover, visible when unfolded for re-folding */}
        <View style={{ borderTopWidth: 0.4, borderTopColor: BORDER, paddingTop: 4 }}>
          <Text style={{ fontSize: 6, color: '#bbbbbb', fontFamily: 'Courier', marginBottom: 1 }}>
            FRONT = pacing face (other side)
          </Text>
          <Text style={{ fontSize: 6, color: '#bbbbbb', fontFamily: 'Courier', marginBottom: 1 }}>
            Fold ① right half behind left
          </Text>
          <Text style={{ fontSize: 6, color: '#bbbbbb', fontFamily: 'Courier' }}>
            Fold ② top half behind bottom
          </Text>
        </View>
      </View>
    </View>
  )
}

function WeatherChecklistContent({ data }: { data: BriefData }) {
  const { weather, checklist, unitPref } = data
  const hasWeather = !!weather
  const items = checklist?.items.filter(i => !i.removed && !i.checked) ?? []
  const nutrition = items.filter(i => i.category === 'nutrition')
  const clothing = items.filter(i => i.category === 'clothing')
  const gear = [...items.filter(i => i.category === 'gear'), ...items.filter(i => i.category === 'spares')]

  return (
    <View style={{ flex: 1 }}>
      {hasWeather && (
        <View style={{ marginBottom: 8 }}>
          <Text style={st.label}>
            Weather · {weather!.type === 'forecast' ? 'FORECAST' : 'NORMALS'}
          </Text>
          {weather!.type === 'forecast' && weather!.forecast ? (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[
                { lbl: 'Start', val: displayTemperature(weather!.forecast.summary.temp_start_c, unitPref) },
                { lbl: 'High', val: displayTemperature(weather!.forecast.summary.temp_high_c, unitPref) },
                { lbl: 'Wind', val: displayWindSpeed(weather!.forecast.summary.wind_speed_ms, unitPref) },
                { lbl: 'Rain', val: `${weather!.forecast.summary.precip_prob_pct}%` },
              ].map(m => (
                <View key={m.lbl} style={{ flex: 1 }}>
                  <Text style={st.metaLabel}>{m.lbl}</Text>
                  <Text style={[st.metaValue, { fontSize: 9 }]}>{m.val}</Text>
                </View>
              ))}
            </View>
          ) : weather!.type === 'normals' && weather!.normals ? (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[
                { lbl: 'Avg hi', val: displayTemperature(weather!.normals.avg_temp_high_c, unitPref) },
                { lbl: 'Avg lo', val: displayTemperature(weather!.normals.avg_temp_low_c, unitPref) },
                { lbl: 'Wind', val: displayWindSpeed(weather!.normals.avg_wind_speed_ms, unitPref) },
              ].map(m => (
                <View key={m.lbl} style={{ flex: 1 }}>
                  <Text style={st.metaLabel}>{m.lbl}</Text>
                  <Text style={[st.metaValue, { fontSize: 9 }]}>{m.val}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      )}

      {items.length > 0 && (
        <View>
          <Text style={[st.label, { marginTop: hasWeather ? 4 : 0 }]}>Checklist</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { label: 'Nutrition', list: nutrition },
              { label: 'Clothing', list: clothing },
              { label: 'Gear', list: gear },
            ].map(
              group =>
                group.list.length > 0 && (
                  <View key={group.label} style={{ flex: 1 }}>
                    <Text style={{ fontSize: 7, color: TEXT_SECONDARY, marginBottom: 3 }}>{group.label}</Text>
                    {group.list.map(item => (
                      <View key={item.id} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 3 }}>
                        <View style={{ width: 7, height: 7, borderWidth: 0.5, borderColor: BORDER, marginRight: 3, marginTop: 0.5, flexShrink: 0 }} />
                        <Text style={{ fontSize: 8, color: TEXT_PRIMARY, lineHeight: 1.25, flex: 1 }}>{item.label}</Text>
                      </View>
                    ))}
                  </View>
                )
            )}
          </View>
        </View>
      )}

      {!hasWeather && items.length === 0 && (
        <Text style={st.dimText}>No weather or checklist data yet.</Text>
      )}
    </View>
  )
}

function NotesPanelContent({ label, prompt }: { label: string; prompt: string }) {
  // 9 lines at 26pt each = 234pt, plus label+prompt ~34pt = ~268pt — fits in 270pt inner height
  const lineCount = 9
  return (
    <View style={{ flex: 1 }}>
      <Text style={[st.label, { marginBottom: 3 }]}>{label}</Text>
      <Text style={{ fontSize: 8, color: TEXT_TERTIARY, fontFamily: 'Courier', marginBottom: 8 }}>{prompt}</Text>
      {Array.from({ length: lineCount }, (_, i) => (
        <View key={i} style={{ height: 26, borderBottomWidth: 0.35, borderBottomColor: FOLD_GUIDE }} />
      ))}
    </View>
  )
}

function BackCoverContent({ refCode }: { refCode: string }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 7, color: '#cccccc', fontFamily: 'Courier', letterSpacing: 0.3 }}>
        ridewithrecon.com
      </Text>
      <Text style={{ fontSize: 6, color: '#dddddd', fontFamily: 'Courier', marginTop: 3, letterSpacing: 0.2 }}>
        {refCode}
      </Text>
    </View>
  )
}

// ── Main document ─────────────────────────────────────────────────────────────
//
// Fold scheme: ① fold RIGHT half behind left  ② fold TOP half behind bottom
// Outer face A (front of packet) = Front BL = PacingGlanceContent
// Outer face B (back of packet)  = Back TL  = FuelGlanceContent
//
// Short-edge duplex: y_back = 792 - y_front - PH
//   Back TL (108) ↔ Front BL (396) → FUEL behind PACING ✓
//   Back TR (108) ↔ Front BR (396) → BACK COVER behind COVER ✓
//   Back BL (396) ↔ Front TL (108) → WEATHER behind COURSE ✓
//   Back BR (396) ↔ Front TR (108) → POST-RACE behind PRE-RACE ✓

function BriefPDF({ data }: { data: BriefData }) {
  const panel = (col: 0 | 1, row: 0 | 1) =>
    ({
      position: 'absolute' as const,
      left: PAGE_LEFT + col * PW,
      top: PAGE_TOP + row * PH,
      width: PW,
      height: PH,
      padding: PAD,
    })

  return (
    <Document>
      {/* ── PAGE 1: FRONT ── */}
      <Page size="LETTER" style={st.page}>
        {/* TL (90, 108): Course detail — inside */}
        <View style={panel(0, 0)}>
          <CourseContent data={data} />
        </View>

        {/* TR (306, 108): Pre-race notes — inside */}
        <View style={panel(1, 0)}>
          <NotesPanelContent label="Pre-race" prompt="intentions · goals · concerns" />
        </View>

        {/* BL (90, 396) ★: Pacing glance — OUTER FACE A (front of folded card) */}
        <View style={panel(0, 1)}>
          <PacingGlanceContent data={data} />
        </View>

        {/* BR (306, 396): Cover */}
        <View style={panel(1, 1)}>
          <CoverContent data={data} />
        </View>

        {/* Fold guides at true center of Letter sheet */}
        <View style={{ position: 'absolute', left: 0, top: 0, width: 612, height: 792 }}>
          <Svg width={612} height={792}>
            <Line x1={306} y1={0} x2={306} y2={792} stroke={FOLD_GUIDE} strokeWidth={0.3} strokeDasharray="3 3" />
            <Line x1={0} y1={396} x2={612} y2={396} stroke={FOLD_GUIDE} strokeWidth={0.3} strokeDasharray="3 3" />
          </Svg>
        </View>

        {/* Print + fold instructions — top margin (entirely outside panel grid) */}
        <Text style={{
          position: 'absolute', left: 0, top: 52, width: 612,
          textAlign: 'center', fontSize: 6.5, color: '#aaaaaa',
          fontFamily: 'Courier', letterSpacing: 0.4, textTransform: 'uppercase',
        }}>
          Print double-sided · flip on short edge · fold ① right behind left · fold ② top behind bottom
        </Text>

        {/* Fold number guide — right margin (outside panel grid at x>522) */}
        <Text style={{
          position: 'absolute', left: 528, top: 380,
          fontSize: 7, color: '#bbbbbb', fontFamily: 'Courier', lineHeight: 1.5,
        }}>
          {`① →\n② ↓`}
        </Text>
      </Page>

      {/* ── PAGE 2: BACK (short-edge duplex flip: top↔bottom mirror) ── */}
      <Page size="LETTER" style={st.page}>
        {/* TL (90, 108) ★: Fuel glance — OUTER FACE B (back of folded card) */}
        <View style={panel(0, 0)}>
          <FuelGlanceContent data={data} />
        </View>

        {/* TR (306, 108): Back cover */}
        <View style={panel(1, 0)}>
          <BackCoverContent refCode={data.refCode} />
        </View>

        {/* BL (90, 396): Weather + Checklist — inside */}
        <View style={panel(0, 1)}>
          <WeatherChecklistContent data={data} />
        </View>

        {/* BR (306, 396): Post-race notes — inside */}
        <View style={panel(1, 1)}>
          <NotesPanelContent label="Post-race" prompt="what happened · what to change" />
        </View>
      </Page>
    </Document>
  )
}

export async function generateBriefPdf(data: BriefData): Promise<Buffer> {
  return renderToBuffer(<BriefPDF data={data} />)
}
