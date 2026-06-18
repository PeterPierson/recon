'use client'

import { useState, useTransition } from 'react'
import { fetchWeatherAction } from '@/lib/actions/weather'
import type { WeatherData } from '@/lib/weather/types'
import type { UnitPreference } from '@/lib/units'

// Unit conversions
function cToF(c: number): number {
  return Math.round(c * 9 / 5 + 32)
}

function msToMph(ms: number): number {
  return Math.round(ms * 2.237)
}

function mmToIn(mm: number): number {
  return Math.round(mm * 0.0394 * 10) / 10
}

function displayTemp(c: number, unit: UnitPreference): string {
  return unit === 'imperial' ? `${cToF(c)}°F` : `${c}°C`
}

function displayWind(ms: number, unit: UnitPreference): string {
  return unit === 'imperial' ? `${msToMph(ms)} mph` : `${ms} m/s`
}

function displayPrecip(mm: number, unit: UnitPreference): string {
  return unit === 'imperial' ? `${mmToIn(mm)} in` : `${mm} mm`
}

function windDirLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

interface WeatherSectionProps {
  raceId: string
  weather: WeatherData | null
  unitPref: UnitPreference
  briefId: string | null
}

export function WeatherSection({ raceId, weather, unitPref, briefId }: WeatherSectionProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleRefresh() {
    setError(null)
    startTransition(async () => {
      const result = await fetchWeatherAction(raceId)
      if (result.error) setError(result.error)
    })
  }

  return (
    <section className="mb-12">
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-4">
          <span className="mono text-xs text-[#707070]">05</span>
          <h2 className="display text-2xl font-light text-[#f5f5f5]">Weather</h2>
          {weather && (
            <button
              onClick={handleRefresh}
              disabled={isPending}
              className="ml-auto mono text-[10px] text-[#707070] hover:text-[#b8b8b8] transition-colors disabled:opacity-40"
            >
              {isPending ? 'Fetching…' : '↻ Refresh'}
            </button>
          )}
        </div>
        {weather && (
          <div className="pl-9 text-sm text-[#b8b8b8]">
            {weather.type === 'forecast'
              ? `Forecast · fetched ${relativeTime(weather.fetched_at)}${weather.location_source === 'geocoded' ? ' · location geocoded from race address' : ''}`
              : `Historical normals · ${weather.normals?.years_sampled ?? 0}-year average${weather.location_source === 'geocoded' ? ' · location geocoded from race address' : ''}`}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 border border-[#ff6b6b]/40 p-4">
          <p className="mono text-xs text-[#ff6b6b]">{error}</p>
        </div>
      )}

      {!briefId ? (
        <WeatherEmpty reason="no-brief" onFetch={handleRefresh} isPending={isPending} />
      ) : !weather ? (
        <WeatherEmpty reason="not-fetched" onFetch={handleRefresh} isPending={isPending} />
      ) : weather.type === 'forecast' && weather.forecast ? (
        <ForecastView forecast={weather.forecast} unitPref={unitPref} />
      ) : weather.type === 'normals' && weather.normals ? (
        <NormalsView normals={weather.normals} unitPref={unitPref} />
      ) : null}
    </section>
  )
}

function WeatherEmpty({ reason, onFetch, isPending }: { reason: string; onFetch: () => void; isPending: boolean }) {
  if (reason === 'no-brief') {
    return (
      <div className="border border-[#222222] p-6">
        <p className="text-sm text-[#707070]">Upload a GPX file to enable weather — location comes from the course start point.</p>
      </div>
    )
  }
  return (
    <div className="border border-[#222222] p-6 flex items-center justify-between gap-4">
      <p className="text-sm text-[#b8b8b8]">Weather not yet fetched for this race.</p>
      <button
        onClick={onFetch}
        disabled={isPending}
        className="mono text-xs text-[#ff7a45] border border-[#ff7a45] px-3 py-1.5 hover:bg-[rgba(255,122,69,0.08)] transition-colors disabled:opacity-40"
      >
        {isPending ? 'Fetching…' : 'Fetch weather'}
      </button>
    </div>
  )
}

function ForecastView({ forecast, unitPref }: { forecast: NonNullable<WeatherData['forecast']>; unitPref: UnitPreference }) {
  const s = forecast.summary
  return (
    <div>
      <div className="border border-[#222222] p-6 mb-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <WeatherStat label="At start" value={displayTemp(s.temp_start_c, unitPref)} detail={`${displayTemp(s.temp_low_c, unitPref)} low`} />
          <WeatherStat label="Race high" value={displayTemp(s.temp_high_c, unitPref)} detail="peak during race window" />
          <WeatherStat label="Wind" value={displayWind(s.wind_speed_ms, unitPref)} detail={`${windDirLabel(s.wind_dir_deg)} · max in window`} warn={s.wind_speed_ms > 8} />
          <WeatherStat label="Precip chance" value={`${s.precip_prob_pct}%`} detail="max in race window" warn={s.precip_prob_pct > 40} />
        </div>
      </div>

      {forecast.ai_interpretation && forecast.ai_interpretation.length > 0 && (
        <div className="border border-[#222222] bg-[#121212] p-5 mb-4">
          <div className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070] mb-4">AI read · grounded in forecast</div>
          <div className="space-y-4">
            {forecast.ai_interpretation.map((claim) => (
              <div key={claim.claim_id}>
                <p className="text-sm text-[#f5f5f5] mb-1.5 leading-relaxed">{claim.claim}</p>
                {claim.evidence.map((ev, i) => (
                  <div key={i} className="text-xs text-[#707070] flex gap-2">
                    <span className="text-[#ff7a45] flex-shrink-0">↳</span>
                    <span>{ev.source} — {ev.excerpt}</span>
                  </div>
                ))}
                {claim.confidence === 'medium' && (
                  <span className="mono text-[9px] text-[#707070] border border-[#2e2e2e] px-1.5 py-0.5 mt-1 inline-block">BASED ON LIMITED DATA</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function NormalsView({ normals, unitPref }: { normals: NonNullable<WeatherData['normals']>; unitPref: UnitPreference }) {
  return (
    <div>
      <div className="border border-[#ffb84d]/40 bg-[rgba(255,184,77,0.04)] px-5 py-3 mb-4 flex items-start gap-3">
        <span className="mono text-[10px] text-[#ffb84d] border border-[#ffb84d]/60 px-1.5 py-0.5 flex-shrink-0 mt-0.5">NOT A FORECAST</span>
        <p className="text-sm text-[#b8b8b8] leading-relaxed">
          The race is outside the forecast window. Showing {normals.years_sampled}-year historical averages for this calendar date. Actual race-day conditions may differ.
        </p>
      </div>
      <div className="border border-[#222222] p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <WeatherStat label="Typical high" value={displayTemp(normals.avg_temp_high_c, unitPref)} detail={`${normals.years_sampled}-yr avg`} />
          <WeatherStat label="Typical low" value={displayTemp(normals.avg_temp_low_c, unitPref)} detail={`${normals.years_sampled}-yr avg`} />
          <WeatherStat label="Avg wind" value={displayWind(normals.avg_wind_speed_ms, unitPref)} detail="daily max" />
          <WeatherStat label="Avg precip" value={displayPrecip(normals.avg_precip_mm, unitPref)} detail="daily total" />
        </div>
      </div>
    </div>
  )
}

function WeatherStat({ label, value, detail, warn }: { label: string; value: string; detail?: string; warn?: boolean }) {
  return (
    <div>
      <div className="label mb-2">{label}</div>
      <div className={`display text-2xl font-light mb-1 ${warn ? 'text-[#ffb84d]' : 'text-[#f5f5f5]'}`}>{value}</div>
      {detail && <div className="mono text-[10px] text-[#707070] uppercase tracking-[0.05em]">{detail}</div>}
    </div>
  )
}

function relativeTime(iso: string): string {
  const ageH = (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60)
  if (ageH < 1) return 'just now'
  if (ageH < 24) return `${Math.round(ageH)}h ago`
  return `${Math.round(ageH / 24)}d ago`
}
