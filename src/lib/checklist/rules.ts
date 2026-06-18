import type { ChecklistItem } from './types'
import type { FuelingTotals } from '@/lib/fueling/types'
import type { WeatherData } from '@/lib/weather/types'

// Derive meal timing offsets from pre-race carb target (g/kg)
// Linear interpolation between: 1g/kg→{90,60}, 2g/kg→{120,90}, 4g/kg→{180,120}
export function preRaceMealTimingMin(carbPerKg: number): { meal_min: number; cutoff_min: number } {
  const clipped = Math.max(1, Math.min(4, carbPerKg))
  if (clipped <= 2) {
    // 1→{90,60} to 2→{120,90}
    const t = (clipped - 1) / 1
    return {
      meal_min: Math.round(90 + t * 30),
      cutoff_min: Math.round(60 + t * 30),
    }
  } else {
    // 2→{120,90} to 4→{180,120}
    const t = (clipped - 2) / 2
    return {
      meal_min: Math.round(120 + t * 60),
      cutoff_min: Math.round(90 + t * 30),
    }
  }
}

function item(
  id: string,
  category: ChecklistItem['category'],
  label: string,
  detail?: string,
): ChecklistItem {
  return { id, category, label, detail, source: 'deterministic', checked: false, removed: false }
}

// Effective temperature for clothing rules: use forecast start temp, or normals low, or null
function effectiveTempC(weather: WeatherData | null): number | null {
  if (!weather) return null
  if (weather.type === 'forecast' && weather.forecast) return weather.forecast.summary.temp_start_c
  if (weather.type === 'normals' && weather.normals) return weather.normals.avg_temp_low_c
  return null
}

function effectiveWindMs(weather: WeatherData | null): number | null {
  if (!weather) return null
  if (weather.type === 'forecast' && weather.forecast) return weather.forecast.summary.wind_speed_ms
  if (weather.type === 'normals' && weather.normals) return weather.normals.avg_wind_speed_ms
  return null
}

function effectivePrecipPct(weather: WeatherData | null): number | null {
  if (!weather) return null
  if (weather.type === 'forecast' && weather.forecast) return weather.forecast.summary.precip_prob_pct
  return null  // normals don't have precip probability
}

export function generateDeterministicItems(
  totals: FuelingTotals,
  weather: WeatherData | null,
  discipline: string,
  durationMidS: number,
  weightKg: number,
): ChecklistItem[] {
  const items: ChecklistItem[] = []
  const durationH = durationMidS / 3600
  const isLong = durationH >= 4
  const isGravel = discipline === 'gravel'

  // ── Nutrition ──────────────────────────────────────────────────────────────
  // Carbs: estimate gels at ~25g carbs each (rough guide, not "carry all of them")
  const gelaEquiv = Math.round(totals.carb_high_g / 25)
  items.push(item('n-gels', 'nutrition',
    `~${gelaEquiv} gels (25g carbs ea)`,
    `${totals.carb_high_g}g carb race target · refuel along your fueling timeline`
  ))

  // Fluid: show race-total as reference, not carry quantity
  const fluidOz = Math.round(totals.fluid_high_ml / 29.574)
  items.push(item('n-fluid', 'nutrition',
    `${fluidOz} oz total fluid target`,
    'Refill at aid stations — do not carry all at once'
  ))

  // Bottles to carry (standard)
  if (isGravel && isLong) {
    items.push(item('n-bottles', 'nutrition', '2 bottles + hydration pack', 'Carry 2 cages + pack for long gravel'))
  } else {
    items.push(item('n-bottles', 'nutrition', '2 bottles', 'Standard carry; refill each lap / aid station'))
  }

  // Sodium
  if (totals.sodium_high_mg > 1000) {
    const pills = Math.round(totals.sodium_high_mg / 500)
    items.push(item('n-sodium', 'nutrition',
      `${pills} sodium pills (~500mg ea)`,
      `${totals.sodium_high_mg}mg sodium race target`
    ))
  }

  // Pre-race gel
  items.push(item('n-prerace-gel', 'nutrition', '1 pre-race gel', '5–15 min before the gun; already in your number plate pocket'))

  // ── Clothing ────────────────────────────────────────────────────────────────
  const tempC = effectiveTempC(weather)
  const windMs = effectiveWindMs(weather)
  const precipPct = effectivePrecipPct(weather)

  if (tempC === null) {
    items.push(item('c-unknown', 'clothing', 'Clothing — check weather', 'Fetch weather to get clothing recommendations'))
  } else {
    // Arm warmers
    if (tempC < 10) {
      items.push(item('c-warmers', 'clothing', 'Arm warmers', `Start temp ${Math.round(tempC * 9/5 + 32)}°F — likely to peel mid-race`))
    }
    // Vest
    if (tempC < 7) {
      items.push(item('c-vest', 'clothing', 'Wind vest', `${Math.round(tempC * 9/5 + 32)}°F start`))
    }
    // Jacket + gloves
    if (tempC < 4) {
      items.push(item('c-jacket', 'clothing', 'Jacket + gloves', `${Math.round(tempC * 9/5 + 32)}°F — jacket recommended at start`))
    }
    // Wind vest from wind
    if (windMs !== null && windMs > 8 && tempC >= 7) {
      items.push(item('c-wind-vest', 'clothing', 'Wind vest', `Wind ${Math.round(windMs * 2.237)} mph — exposed sections`))
    }
    // Rain jacket
    if (precipPct !== null && precipPct > 40) {
      items.push(item('c-rain', 'clothing', 'Rain jacket', `${precipPct}% precipitation chance`))
    }
    // Base layer reminder if cold
    if (tempC < 5) {
      items.push(item('c-base', 'clothing', 'Thermal base layer', 'Sub-40°F start'))
    }
  }

  // Always: kit
  items.push(item('c-kit', 'clothing', 'Jersey + bib shorts', 'Race kit'))
  items.push(item('c-shoes', 'clothing', 'Shoes + helmet', 'Pre-check straps and fit'))

  // ── Gear / Essentials ───────────────────────────────────────────────────────
  items.push(item('g-helmet', 'gear', 'Helmet', 'Confirm straps, visor, fit'))
  items.push(item('g-gloves', 'gear', 'Riding gloves', ''))
  items.push(item('g-number', 'gear', 'Race number + timing chip', 'Confirm bib/ankle placement rules'))
  items.push(item('g-hydration', 'gear', 'Bottles filled + cages secure', ''))
  if (isLong) {
    items.push(item('g-lights', 'gear', 'Front + rear lights (charged)', `${durationH.toFixed(1)}h race — lights required or strongly advised`))
  }

  // ── Spares ──────────────────────────────────────────────────────────────────
  items.push(item('s-multitool', 'spares', 'Multitool', 'Hex keys, chain breaker'))
  items.push(item('s-pump', 'spares', 'Hand pump', 'Confirm tire seating before start'))

  if (isGravel) {
    items.push(item('s-tubes', 'spares', '2 tubes + 2 CO2', 'Gravel standard — one more than you think you need'))
    items.push(item('s-lube', 'spares', 'Chain lube', 'Apply night before'))
    items.push(item('s-lever', 'spares', 'Tire levers x2', ''))
  } else {
    // MTB
    items.push(item('s-plug', 'spares', 'Tubeless plug kit + CO2', 'MTB standard'))
    items.push(item('s-lever', 'spares', 'Tire levers', 'In case of full flat'))
  }

  // Sealant check for tubeless (both disciplines)
  items.push(item('s-sealant', 'spares', 'Check sealant (shake tires)', 'Shake night before to distribute; top up if low'))

  return items
}

// Compute timeline entries from a HH:MM start time and fueling plan's pre-race carb/kg ratio
export function generateTimeline(
  startTimeHHMM: string,
  carbPerKg: number,
): Array<{ offset_min: number; label: string; detail: string }> {
  const { meal_min, cutoff_min } = preRaceMealTimingMin(carbPerKg)

  return [
    { offset_min: 0, label: 'Gun', detail: 'Z2 for the first segment. Do not chase.' },
    { offset_min: -5, label: 'On the line', detail: 'Front third of grid.' },
    { offset_min: -25, label: 'Pre-race gel', detail: '1 gel + water. In your kit pocket, ready.' },
    { offset_min: -45, label: 'Warm-up', detail: '15–20 min easy with 3–4 short efforts at threshold.' },
    { offset_min: -cutoff_min, label: 'Solid food cutoff', detail: 'No more solid food after this. Gels and liquid only.' },
    { offset_min: -(cutoff_min + 20), label: 'Arrive at venue', detail: 'Park, register, calm.' },
    { offset_min: -meal_min, label: 'Race breakfast', detail: `~${Math.round(carbPerKg * 70)}g carbs (oatmeal, banana, honey). Nothing new.` },
    { offset_min: -(meal_min + 30), label: 'Coffee window', detail: 'Last good window for caffeine. Save the rest for race gels.' },
  ]
}

export function addStartTime(
  entries: ReturnType<typeof generateTimeline>,
  startTimeHHMM: string,
): Array<{ time: string; label: string; detail: string }> {
  const [startH, startM] = startTimeHHMM.split(':').map(Number)
  const startTotalMin = startH * 60 + startM

  return entries
    .map(e => {
      const totalMin = startTotalMin + e.offset_min
      const h = Math.floor(((totalMin % 1440) + 1440) % 1440 / 60)
      const m = ((totalMin % 60) + 60) % 60
      return {
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
        label: e.label,
        detail: e.detail,
      }
    })
    .sort((a, b) => a.time.localeCompare(b.time))
}
