import { Document, Page, View, Text, Svg, Path, Line, Font, StyleSheet, renderToBuffer } from '@react-pdf/renderer'
import type { WeatherData } from '@/lib/weather/types'
import type { FuelingPlan } from '@/lib/fueling/types'
import type { ChecklistData } from '@/lib/checklist/types'
import {
  displayTemperature,
  displayWindSpeed,
  displayFluid,
  displayDistance,
  type UnitPreference,
} from '@/lib/units'

// Register fonts — fall back to Helvetica silently
try {
  Font.register({
    family: 'Inter Tight',
    fonts: [
      { src: 'https://fonts.gstatic.com/s/intertight/v7/NGSnv5HMAFg6IuGlBNMjxLsC.woff2', fontWeight: 300 },
      { src: 'https://fonts.gstatic.com/s/intertight/v7/NGSnv5HMAFg6IuGlBNMjxJsC.woff2', fontWeight: 400 },
      { src: 'https://fonts.gstatic.com/s/intertight/v7/NGSnv5HMAFg6IuGlBNMjxKEC.woff2', fontWeight: 500 },
    ],
  })
  Font.register({
    family: 'JetBrains Mono',
    src: 'https://fonts.gstatic.com/s/jetbrainsmono/v18/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD3.woff2',
  })
} catch {
  // non-fatal — Helvetica fallback
}

const ACCENT = '#ff7a45'
const TEXT_PRIMARY = '#1a1a1a'
const TEXT_SECONDARY = '#555555'
const TEXT_TERTIARY = '#888888'
const BORDER = '#dddddd'

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 36,
    paddingVertical: 32,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: TEXT_PRIMARY,
  },
  header: {
    marginBottom: 14,
    paddingBottom: 10,
    borderBottom: `1pt solid ${BORDER}`,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  raceName: { fontSize: 16, fontWeight: 'bold', color: TEXT_PRIMARY, marginBottom: 3, letterSpacing: -0.3 },
  refCode: { fontSize: 8, color: TEXT_TERTIARY, fontFamily: 'Courier', letterSpacing: 0.5 },
  headerRight: { alignItems: 'flex-end' },
  headerDetail: { fontSize: 9, color: TEXT_SECONDARY, marginBottom: 2 },
  sectionTitle: {
    fontSize: 8, color: TEXT_TERTIARY, textTransform: 'uppercase', letterSpacing: 1,
    marginBottom: 5, marginTop: 10, fontFamily: 'Courier',
  },
  row: { flexDirection: 'row', paddingVertical: 3, borderBottom: `0.5pt solid ${BORDER}` },
  label: { width: 100, fontSize: 8, color: TEXT_TERTIARY, fontFamily: 'Courier' },
  value: { flex: 1, fontSize: 9, color: TEXT_PRIMARY },
  mono: { fontFamily: 'Courier' },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  checkbox: { width: 8, height: 8, border: `0.5pt solid ${BORDER}`, marginRight: 5, marginTop: 0.5, flexShrink: 0 },
  checkLabel: { flex: 1, fontSize: 8, color: TEXT_PRIMARY, lineHeight: 1.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  gridCell: { width: '25%', paddingRight: 8, marginBottom: 6 },
  gridLabel: { fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  gridValue: { fontSize: 13, color: TEXT_PRIMARY, fontWeight: 'bold', letterSpacing: -0.3 },
  footerText: { fontSize: 7, color: TEXT_TERTIARY, fontFamily: 'Courier' },
})

export interface BriefData {
  race: { id: string; name: string; race_date: string | null; location: string | null; discipline: string | null }
  pacing: Record<string, unknown> | null
  fueling: FuelingPlan | null
  weather: WeatherData | null
  checklist: ChecklistData | null
  refCode: string
  profilePoints: Array<{ distance_km: number; elevation_m: number }>
  unitPref: UnitPreference
}

function ElevationProfile({ points }: { points: Array<{ distance_km: number; elevation_m: number }> }) {
  if (points.length < 2) return null
  const W = 350
  const H = 50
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
  return (
    <Svg width={W} height={H + 2} style={{ marginBottom: 4 }}>
      <Path d={fillD} fill="rgba(255,122,69,0.08)" />
      <Path d={pathD} stroke={ACCENT} strokeWidth={1} fill="none" />
      <Line x1={0} y1={H} x2={W} y2={H} stroke={BORDER} strokeWidth={0.5} />
    </Svg>
  )
}

function BriefPDF({ data }: { data: BriefData }) {
  const { race, pacing, fueling, weather, checklist, refCode, profilePoints, unitPref } = data

  type Segment = { start_km: number; end_km: number; label?: string; zone?: string; power_low_w?: number; power_high_w?: number; estimated_time_s?: number }
  const segments: Segment[] = (pacing?.segments as Segment[] | undefined) ?? []

  const visibleCheckItems = checklist?.items.filter(i => !i.removed && !i.checked) ?? []
  const nutritionItems = visibleCheckItems.filter(i => i.category === 'nutrition')
  const clothingItems = visibleCheckItems.filter(i => i.category === 'clothing')
  const gearItems = visibleCheckItems.filter(i => i.category === 'gear')
  const spareItems = visibleCheckItems.filter(i => i.category === 'spares')

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : '—'
  const formatTime = (s: number) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return h > 0 ? `${h}h ${m}m` : `${m}m` }

  return (
    <Document>
      <Page size="LETTER" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.raceName}>{race.name}</Text>
            <Text style={styles.refCode}>{refCode} · {race.discipline?.toUpperCase() ?? 'RACE'} · {race.location ?? '—'}</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerDetail}>{formatDate(race.race_date)}</Text>
            <Text style={[styles.refCode, { color: ACCENT }]}>RECON BRIEF</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 20 }}>
          {/* Left column */}
          <View style={{ flex: 1.2 }}>
            {profilePoints.length > 1 && (
              <View>
                <Text style={styles.sectionTitle}>Course profile</Text>
                <ElevationProfile points={profilePoints} />
              </View>
            )}

            {segments.length > 0 && (
              <View>
                <Text style={styles.sectionTitle}>Pacing</Text>
                {pacing && (
                  <View style={{ marginBottom: 4 }}>
                    <Text style={styles.footerText}>
                      Est. time: {formatTime((pacing.total_time_low_s as number) ?? 0)} – {formatTime((pacing.total_time_high_s as number) ?? 0)}
                    </Text>
                  </View>
                )}
                {segments.slice(0, 6).map((seg, i) => (
                  <View key={i} style={styles.row}>
                    <Text style={[styles.label, { width: 80 }]}>{displayDistance(seg.start_km, unitPref)}–{displayDistance(seg.end_km, unitPref)}</Text>
                    <Text style={[styles.value, { width: 30, color: TEXT_TERTIARY }]}>{seg.zone ?? '—'}</Text>
                    <Text style={styles.value}>{seg.power_low_w && seg.power_high_w ? `${seg.power_low_w}–${seg.power_high_w}w` : seg.label ?? '—'}</Text>
                    <Text style={[styles.value, { color: TEXT_TERTIARY, textAlign: 'right' }]}>{seg.estimated_time_s ? formatTime(seg.estimated_time_s) : ''}</Text>
                  </View>
                ))}
              </View>
            )}

            {fueling && (
              <View>
                <Text style={styles.sectionTitle}>Fueling</Text>
                <View style={styles.grid}>
                  <View style={styles.gridCell}><Text style={styles.gridLabel}>Carbs</Text><Text style={styles.gridValue}>{fueling.totals.carb_low_g}–{fueling.totals.carb_high_g}g</Text></View>
                  <View style={styles.gridCell}><Text style={styles.gridLabel}>Fluid</Text><Text style={styles.gridValue}>{displayFluid(fueling.totals.fluid_low_ml, unitPref)}–{displayFluid(fueling.totals.fluid_high_ml, unitPref)}</Text></View>
                  <View style={styles.gridCell}><Text style={styles.gridLabel}>Sodium (mg)</Text><Text style={styles.gridValue}>{fueling.totals.sodium_low_mg}–{fueling.totals.sodium_high_mg}</Text></View>
                  <View style={styles.gridCell}><Text style={styles.gridLabel}>Pre-race carbs</Text><Text style={styles.gridValue}>{fueling.pre_race_meal.carb_low_g}–{fueling.pre_race_meal.carb_high_g}g</Text></View>
                </View>
                {fueling.timeline.slice(0, 5).map((entry, i) => (
                  <View key={i} style={styles.row}>
                    <Text style={[styles.label, styles.mono, { width: 70 }]}>+{Math.round(entry.elapsed_time_s / 60)}m / {displayDistance(entry.distance_km, unitPref)}</Text>
                    <Text style={styles.value}>{entry.carb_g}g carbs · {displayFluid(entry.fluid_ml, unitPref)}{entry.include_sodium ? ' · sodium' : ''}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Right column */}
          <View style={{ flex: 1 }}>
            {weather && (
              <View>
                <Text style={styles.sectionTitle}>
                  Weather · {weather.type === 'forecast' ? 'FORECAST' : 'HISTORICAL NORMALS — NOT A FORECAST'}
                </Text>
                {weather.type === 'forecast' && weather.forecast ? (
                  <View style={styles.grid}>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>At start</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{displayTemperature(weather.forecast.summary.temp_start_c, unitPref)}</Text></View>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>High</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{displayTemperature(weather.forecast.summary.temp_high_c, unitPref)}</Text></View>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>Wind</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{displayWindSpeed(weather.forecast.summary.wind_speed_ms, unitPref)}</Text></View>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>Precip %</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{weather.forecast.summary.precip_prob_pct}%</Text></View>
                  </View>
                ) : weather.type === 'normals' && weather.normals ? (
                  <View style={styles.grid}>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>Avg high</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{displayTemperature(weather.normals.avg_temp_high_c, unitPref)}</Text></View>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>Avg low</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{displayTemperature(weather.normals.avg_temp_low_c, unitPref)}</Text></View>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>Avg wind</Text><Text style={[styles.gridValue, { fontSize: 11 }]}>{displayWindSpeed(weather.normals.avg_wind_speed_ms, unitPref)}</Text></View>
                    <View style={styles.gridCell}><Text style={styles.gridLabel}>{weather.normals.years_sampled}-yr avg</Text><Text style={[styles.gridValue, { fontSize: 9, color: TEXT_TERTIARY }]}>normals only</Text></View>
                  </View>
                ) : null}
              </View>
            )}

            {(nutritionItems.length > 0 || clothingItems.length > 0 || gearItems.length > 0 || spareItems.length > 0) && (
              <View>
                <Text style={styles.sectionTitle}>Checklist</Text>
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  {[
                    { label: 'Nutrition', items: nutritionItems },
                    { label: 'Clothing', items: clothingItems },
                    { label: 'Gear & Spares', items: [...gearItems, ...spareItems] },
                  ].map(group =>
                    group.items.length > 0 ? (
                      <View key={group.label} style={{ flex: 1 }}>
                        <Text style={[styles.footerText, { marginBottom: 4, color: TEXT_SECONDARY }]}>{group.label}</Text>
                        {group.items.map(item => (
                          <View key={item.id} style={styles.checkRow}>
                            <View style={styles.checkbox} />
                            <Text style={styles.checkLabel}>{item.label}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null
                  )}
                </View>
              </View>
            )}

            <View style={{ marginTop: 'auto', paddingTop: 10, borderTop: `0.5pt solid ${BORDER}`, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={styles.footerText}>ridewithrecon.com</Text>
              <Text style={styles.footerText}>{refCode} · Generated {new Date().toLocaleDateString()}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export async function generateBriefPdf(data: BriefData): Promise<Buffer> {
  return renderToBuffer(<BriefPDF data={data} />)
}
