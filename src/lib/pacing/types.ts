import type { ClimbData, DescentData, ProfilePoint } from '@/lib/gpx/parse'

export interface PacingInputs {
  distance_km: number
  climbs: ClimbData[]
  descents: DescentData[]
  profile_points: ProfilePoint[]
  ftp: number | null
  weight_kg: number
  experience_level: string | null
  discipline: string
  gear_weight_kg?: number | null
  age?: number | null
}

export interface Assumptions {
  bike_mass_kg: number
  total_mass_kg: number
  crr: number
  cda: number
  eta: number
  rho: number
  avg_elevation_m: number
  altitude_factor: number
  age_factor: number
  intensity_factor: number
  sustainable_power_w: number
  power_source: 'ftp' | 'experience_level'
  ftp_used: number | null
  experience_level_used: string | null
}

export interface SegmentPace {
  type: 'climb' | 'descent' | 'flat'
  start_km: number
  end_km: number
  length_km: number
  grade_pct: number
  target_power_w: number | null
  target_pct_ftp: number | null
  zone: string | null
  rpe: number
  estimated_time_s: number
}

export interface PacingPlan {
  input_signature: string
  power_source: 'ftp' | 'experience_level'
  sustainable_power_w: number
  total_time_low_s: number
  total_time_mid_s: number
  total_time_high_s: number
  uncertainty_pct: number
  segments: SegmentPace[]
  assumptions: Assumptions
  converged: boolean
}
