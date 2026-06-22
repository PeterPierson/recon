import type { WeatherData } from '@/lib/weather/types'

export interface ConditionsResult {
  temp_c: number
  wind_ms: number
  wind_dir_deg: number
  precip_prob_pct: number
  isWet: boolean
  proximityHedge: string
  sourceHour: string    // ISO datetime of the matched hourly entry
}

export function extractStartHourConditions(
  weather: WeatherData | null,
  startTimeStr: string | null,   // "HH:MM" or "HH:MM:SS" from race_day.start_time
  raceDate: string | null,       // "YYYY-MM-DD"
  daysUntilRace: number | null,
): ConditionsResult | null {
  if (!weather || weather.type !== 'forecast' || !weather.forecast) return null

  const { hourly, summary } = weather.forecast
  if (!hourly || hourly.length === 0) return null

  // Resolve target hour: prefer explicit start time, else default 07
  let targetHour = 7
  if (startTimeStr) {
    const h = parseInt(startTimeStr.slice(0, 2))
    if (!isNaN(h)) targetHour = h
  }

  // Build ISO prefix to match against hourly.hour
  const datePrefix = raceDate?.slice(0, 10) ?? ''

  // Find entry closest to target hour (by absolute hour difference)
  let best = hourly[0]
  let bestDiff = Infinity
  for (const entry of hourly) {
    const entryHour = parseInt(entry.hour.slice(11, 13))
    const diff = Math.abs(entryHour - targetHour)
    // Prefer same date if raceDate is known
    const sameDate = datePrefix ? entry.hour.startsWith(datePrefix) : true
    const effectiveDiff = sameDate ? diff : diff + 24
    if (effectiveDiff < bestDiff) {
      bestDiff = effectiveDiff
      best = entry
    }
  }

  const proximityHedge =
    daysUntilRace === null
      ? 'Forecast — verify closer to race day'
      : daysUntilRace < 3
        ? 'Reliable forecast window'
        : daysUntilRace <= 7
          ? 'Forecast becoming reliable'
          : 'Beyond reliable forecast window — treat as indicative'

  return {
    temp_c: best.temp_c,
    wind_ms: best.wind_ms,
    wind_dir_deg: summary.wind_dir_deg,  // summary wind dir is at start hour; hourly doesn't store it
    precip_prob_pct: best.precip_prob,
    isWet: best.precip_prob > 40,
    proximityHedge,
    sourceHour: best.hour,
  }
}
