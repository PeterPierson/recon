export interface FuelingInputs {
  duration_low_s: number
  duration_mid_s: number
  duration_high_s: number
  weight_kg: number
  segments: Array<{
    start_km: number
    end_km: number
    estimated_time_s: number
  }>
  total_distance_km: number
}

export interface HourlyTargets {
  carb_low_g: number
  carb_high_g: number
  fluid_low_ml: number
  fluid_high_ml: number
  sodium_low_mg: number
  sodium_high_mg: number
}

export interface FuelingTotals {
  carb_low_g: number
  carb_high_g: number
  fluid_low_ml: number
  fluid_high_ml: number
  sodium_low_mg: number
  sodium_high_mg: number
}

export interface TimelineEntry {
  elapsed_time_s: number
  distance_km: number
  carb_g: number
  fluid_ml: number
  include_sodium: boolean
}

export interface PreRaceMeal {
  carb_low_g: number
  carb_high_g: number
  weight_kg: number
}

export interface FuelingPlan {
  input_signature: string
  hourly_targets: HourlyTargets
  totals: FuelingTotals
  timeline: TimelineEntry[]
  pre_race_meal: PreRaceMeal
  duration_basis_low_s: number
  duration_basis_mid_s: number
  duration_basis_high_s: number
}
