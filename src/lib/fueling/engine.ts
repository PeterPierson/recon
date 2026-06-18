import type { FuelingInputs, FuelingPlan, HourlyTargets, FuelingTotals, TimelineEntry } from './types'

function carbRateByDurationH(durationH: number): { low: number; high: number } {
  if (durationH < 0.75) return { low: 0, high: 20 }
  if (durationH < 2) return { low: 30, high: 60 }
  if (durationH < 3) return { low: 60, high: 90 }
  return { low: 90, high: 120 }
}

// Interpolate distance along the course at a given elapsed time
function distanceAtTimeS(
  timeS: number,
  segments: FuelingInputs['segments'],
  totalKm: number,
): number {
  let cumulativeS = 0
  let cumulativeKm = 0

  for (const seg of segments) {
    const segLen = seg.end_km - seg.start_km
    const segEnd = cumulativeS + seg.estimated_time_s
    if (timeS <= segEnd) {
      const t = seg.estimated_time_s > 0 ? (timeS - cumulativeS) / seg.estimated_time_s : 0
      return cumulativeKm + t * segLen
    }
    cumulativeS = segEnd
    cumulativeKm += segLen
  }
  return totalKm
}

export function computeFueling(inputs: FuelingInputs): FuelingPlan {
  const midH = inputs.duration_mid_s / 3600
  const lowH = inputs.duration_low_s / 3600
  const highH = inputs.duration_high_s / 3600

  const { low: carbLow, high: carbHigh } = carbRateByDurationH(midH)

  const hourlyTargets: HourlyTargets = {
    carb_low_g: carbLow,
    carb_high_g: carbHigh,
    fluid_low_ml: 400,
    fluid_high_ml: 800,
    sodium_low_mg: 300,
    sodium_high_mg: 700,
  }

  // Totals: low-end rate × short duration, high-end rate × long duration
  const totals: FuelingTotals = {
    carb_low_g: Math.round(carbLow * lowH),
    carb_high_g: Math.round(carbHigh * highH),
    fluid_low_ml: Math.round(400 * lowH),
    fluid_high_ml: Math.round(800 * highH),
    sodium_low_mg: Math.round(300 * lowH),
    sodium_high_mg: Math.round(700 * highH),
  }

  // Timeline every 35 min
  const INTERVAL_S = 35 * 60
  const midCarbRate = (carbLow + carbHigh) / 2
  const midFluidRate = 600 // ml/hr midpoint
  // Per-entry amounts, rounded to nearest 5 g / 50 ml
  const carbPerEntry = Math.round(midCarbRate * (INTERVAL_S / 3600) / 5) * 5
  const fluidPerEntry = Math.round(midFluidRate * (INTERVAL_S / 3600) / 50) * 50

  const timeline: TimelineEntry[] = []
  let t = INTERVAL_S
  let entryCount = 0
  while (t < inputs.duration_mid_s) {
    entryCount++
    const dist = distanceAtTimeS(t, inputs.segments, inputs.total_distance_km)
    timeline.push({
      elapsed_time_s: t,
      distance_km: Math.round(dist * 100) / 100,
      carb_g: carbPerEntry,
      fluid_ml: fluidPerEntry,
      include_sodium: entryCount % 2 === 0, // every other entry (~70 min)
    })
    t += INTERVAL_S
  }

  const preRaceMeal = {
    carb_low_g: Math.round(1 * inputs.weight_kg),
    carb_high_g: Math.round(4 * inputs.weight_kg),
    weight_kg: inputs.weight_kg,
  }

  return {
    input_signature: '',
    hourly_targets: hourlyTargets,
    totals,
    timeline,
    pre_race_meal: preRaceMeal,
    duration_basis_low_s: inputs.duration_low_s,
    duration_basis_mid_s: inputs.duration_mid_s,
    duration_basis_high_s: inputs.duration_high_s,
  }
}
