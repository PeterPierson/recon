import type { WeatherForecast, WeatherNormals, ForecastSummary } from './types'

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
const NORMALS_YEARS = 5
const RACE_WINDOW_HOURS = 8  // hours of race window to scan for wind/precip max

function windDir(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

// Returns forecast for race date (must be within forecast horizon)
export async function getForecast(lat: number, lon: number, raceDateStr: string): Promise<WeatherForecast> {
  const url = new URL(FORECAST_URL)
  url.searchParams.set('latitude', lat.toString())
  url.searchParams.set('longitude', lon.toString())
  url.searchParams.set('hourly', 'temperature_2m,wind_speed_10m,wind_direction_10m,precipitation_probability')
  url.searchParams.set('wind_speed_unit', 'ms')
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '16')

  const res = await fetch(url.toString())
  if (!res.ok) throw new Error(`Open-Meteo forecast failed: ${res.status}`)
  const data = await res.json()

  const times: string[] = data.hourly.time
  const temps: number[] = data.hourly.temperature_2m
  const winds: number[] = data.hourly.wind_speed_10m
  const windDirs: number[] = data.hourly.wind_direction_10m
  const precipProbs: number[] = data.hourly.precipitation_probability

  // Filter to race date hours 06:00–18:00 (generous window for any race start)
  const raceDatePrefix = raceDateStr.slice(0, 10)
  const raceHours = times
    .map((t, i) => ({ t, i, hour: parseInt(t.slice(11, 13)) }))
    .filter(({ t, hour }) => t.startsWith(raceDatePrefix) && hour >= 6 && hour < 6 + RACE_WINDOW_HOURS)

  if (raceHours.length === 0) {
    throw new Error(`No hourly data found for ${raceDateStr}`)
  }

  // Start hour = first race hour (07:00 preferred, else first available)
  const startEntry = raceHours.find(e => e.hour === 7) ?? raceHours[0]

  const summary: ForecastSummary = {
    temp_start_c: Math.round(temps[startEntry.i] * 10) / 10,
    temp_high_c: Math.round(Math.max(...raceHours.map(e => temps[e.i])) * 10) / 10,
    temp_low_c: Math.round(Math.min(...raceHours.map(e => temps[e.i])) * 10) / 10,
    wind_speed_ms: Math.round(Math.max(...raceHours.map(e => winds[e.i])) * 10) / 10,
    wind_dir_deg: windDirs[startEntry.i],
    precip_prob_pct: Math.max(...raceHours.map(e => precipProbs[e.i] ?? 0)),
  }

  const hourly = raceHours.map(e => ({
    hour: times[e.i],
    temp_c: Math.round(temps[e.i] * 10) / 10,
    wind_ms: Math.round(winds[e.i] * 10) / 10,
    precip_prob: precipProbs[e.i] ?? 0,
  }))

  return { summary, hourly }
}

// Returns historical normals for that calendar date across last N years
export async function getNormals(lat: number, lon: number, raceDateStr: string): Promise<WeatherNormals> {
  const raceMMDD = raceDateStr.slice(5, 10) // MM-DD
  const currentYear = new Date().getFullYear()

  const yearResults: Array<{ high: number; low: number; precip: number; wind: number }> = []

  for (let y = currentYear - NORMALS_YEARS; y < currentYear; y++) {
    const dateStr = `${y}-${raceMMDD}`
    try {
      const url = new URL(ARCHIVE_URL)
      url.searchParams.set('latitude', lat.toString())
      url.searchParams.set('longitude', lon.toString())
      url.searchParams.set('start_date', dateStr)
      url.searchParams.set('end_date', dateStr)
      url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max')
      url.searchParams.set('wind_speed_unit', 'ms')
      url.searchParams.set('timezone', 'auto')

      const res = await fetch(url.toString())
      if (!res.ok) continue
      const data = await res.json()

      const high = data.daily?.temperature_2m_max?.[0]
      const low = data.daily?.temperature_2m_min?.[0]
      const precip = data.daily?.precipitation_sum?.[0]
      const wind = data.daily?.wind_speed_10m_max?.[0]

      if (high != null && low != null) {
        yearResults.push({ high, low, precip: precip ?? 0, wind: wind ?? 0 })
      }
    } catch {
      // skip years that fail
    }
  }

  if (yearResults.length === 0) {
    throw new Error(`No historical data found for ${raceMMDD}`)
  }

  const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length

  return {
    years_sampled: yearResults.length,
    avg_temp_high_c: Math.round(avg(yearResults.map(r => r.high)) * 10) / 10,
    avg_temp_low_c: Math.round(avg(yearResults.map(r => r.low)) * 10) / 10,
    avg_precip_mm: Math.round(avg(yearResults.map(r => r.precip)) * 10) / 10,
    avg_wind_speed_ms: Math.round(avg(yearResults.map(r => r.wind)) * 10) / 10,
  }
}

export { windDir }
