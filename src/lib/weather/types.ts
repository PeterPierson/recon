import type { AiClaim } from '@/lib/ai/validate'

export interface HourlyWeather {
  hour: string      // ISO datetime
  temp_c: number
  wind_ms: number
  precip_prob: number
}

export interface ForecastSummary {
  temp_start_c: number   // temp at approx race start hour (07:00)
  temp_high_c: number
  temp_low_c: number
  wind_speed_ms: number  // max during race window
  wind_dir_deg: number   // at race start hour
  precip_prob_pct: number // max during race window
}

export interface WeatherForecast {
  summary: ForecastSummary
  hourly: HourlyWeather[]
  ai_interpretation?: AiClaim[]
}

export interface WeatherNormals {
  years_sampled: number
  avg_temp_high_c: number
  avg_temp_low_c: number
  avg_precip_mm: number
  avg_wind_speed_ms: number
}

export interface WeatherData {
  type: 'forecast' | 'normals'
  fetched_at: string
  lat: number
  lon: number
  location_source: 'gpx' | 'geocoded'
  forecast?: WeatherForecast
  normals?: WeatherNormals
}

export interface LatLon {
  lat: number
  lon: number
}
