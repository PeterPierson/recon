// Gear call engine — fully deterministic, no AI calls.
//
// Tire pressure: Silca tire-drop model (target deformation: ~15% of width for MTB tubeless,
// ~12% for gravel tubeless). Coefficients calibrated against Two Wheel Tales MTB reference data
// (trail/XC tubeless) and SRAM AXS gravel guidance for competitive hardpack racing.
// 45/55 front/rear weight split per Silca/SRAM documented methodology.
//
// Suspension: sag target + O-ring method only. Air pressure is NOT computed —
// curves vary by fork/shock model and Recon doesn't have them. Defers to manufacturer.

export interface TirePressureRange {
  low: number
  center: number
  high: number
}

export interface TirePressureResult {
  front: TirePressureRange
  rear: TirePressureRange
  surface_adjusted: boolean
  model_source: string
}

export interface SuspensionResult {
  fork_sag_pct_low: number
  fork_sag_pct_high: number
  rear_sag_pct_low: number | null   // null = hardtail (no rear shock)
  rear_sag_pct_high: number | null
  fork_model: string | null
  shock_model: string | null
  is_hardtail: boolean
}

export interface GearCallResult {
  system_weight_kg: number
  bike_weight_kg: number
  rider_weight_kg: number
  tire_pressure: TirePressureResult | null
  suspension: SuspensionResult | null
  missing_inputs: string[]
}

// Empirical coefficients — 45/55 front/rear weight split.
// MTB calibrated: Two Wheel Tales trail/XC tubeless table
//   80 kg rider + 12 kg bike, 2.4" → F 21.6, R 24.7 psi (reference: F 21–23, R 24–26)
//   90 kg rider + 12 kg bike, 2.4" → F 24.0, R 27.4 psi (reference: F 23–24, R 26–28)
// Gravel calibrated: SRAM AXS gravel guidance (competitive hardpack, system weight input)
//   75 kg rider +  9 kg bike, 40mm → F 41.3, R 45.5 psi (reference: F 40–44, R 44–48)
const COEFFS = {
  mtb:    { front: 1.76, rear: 1.88 },
  gravel: { front: 1.28, rear: 1.42 },
} as const

const FRONT_FRACTION = 0.45
const REAR_FRACTION  = 0.55

// Wet/mud: lower pressure = more contact patch = better grip on slick surfaces
const WET_FACTOR = 0.90

// Output range half-width around the computed center
const RANGE_HALF_PSI: Record<string, number> = {
  mtb:    2.0,
  gravel: 1.5,
}

// Type-based default bike weight when not recorded in the garage
const DEFAULT_BIKE_WEIGHT_KG: Record<string, number> = {
  mtb:    12,
  gravel: 10,
}

/**
 * Parse a user-entered tire size string and return width in inches.
 *
 * Accepted formats:
 *   "2.4"       → 2.4 in   (decimal < 10 → inches; covers all real tire widths)
 *   "29x2.35"   → 2.35 in  (wheel×width, MTB — extracts the width half)
 *   "27.5x2.4"  → 2.4 in
 *   "700x40"    → 1.575 in (wheel×width mm — extracts width, >=10 → mm)
 *   "700×40"    → 1.575 in (unicode ×)
 *   "45mm"      → 1.772 in (explicit mm suffix)
 *   "40c" "38C" → 1.575 in (road/gravel convention, always mm)
 *
 * NOT accepted (returns null):
 *   "29"  — bare integer ≥ 10 without a unit is ambiguous: 29-inch wheel diameter
 *           or 29 mm tire? The parser cannot safely distinguish them.
 *           Use "29×2.35" or just "2.35" for an MTB, or "29mm" if you mean 29 mm.
 *   "40"  — same ambiguity; use "40mm" for a 40 mm gravel tire.
 */
export function parseTireWidthIn(str: string | null | undefined): number | null {
  if (!str) return null
  const s = str.trim()

  // "WheelxWidth" — take the second number (the tire width, not the wheel diameter)
  const xMatch = s.match(/[\d.]+\s*[x×]\s*(\d+\.?\d*)/i)
  if (xMatch) {
    const w = parseFloat(xMatch[1])
    if (isNaN(w) || w <= 0) return null
    return w >= 10 ? w / 25.4 : w  // ≥10 on the width side → mm; <10 → inches
  }

  // "45mm" or "40c" / "38C" — explicit unit means definitely mm
  const unitMatch = s.match(/^(\d+\.?\d*)\s*(?:mm|c)$/i)
  if (unitMatch) {
    const w = parseFloat(unitMatch[1])
    if (isNaN(w) || w <= 0) return null
    return w / 25.4
  }

  // Plain number with no unit and no ×-separator:
  //   < 10  → clearly inches (all real tire widths are 0.9"–4.0")
  //   ≥ 10  → AMBIGUOUS: could be mm tire width (28mm, 40mm) or wheel diameter (29").
  //            Return null and let the engine surface a format-hint error.
  const numMatch = s.match(/^(\d+\.?\d*)$/)
  if (numMatch) {
    const w = parseFloat(numMatch[1])
    if (isNaN(w) || w <= 0) return null
    if (w >= 10) return null  // require explicit format ("40mm", "29×2.35", etc.)
    return w
  }

  return null
}

export interface GearCallInputs {
  bikeType: 'mtb' | 'gravel'
  discipline: string | null
  tireSizeFront: string | null
  tireSizeRear: string | null
  forkModel: string | null
  shockModel: string | null     // null = hardtail
  bikeWeightKg: number | null   // null → type-based default
  riderWeightKg: number | null  // from profile or race_day.race_weight_kg
  gearWeightKg?: number | null
  wet: boolean                  // from weather conditions; false until Stage C
}

export function computeGearCall(inputs: GearCallInputs): GearCallResult {
  const missing: string[] = []

  const bikeWt   = inputs.bikeWeightKg ?? DEFAULT_BIKE_WEIGHT_KG[inputs.bikeType] ?? 11
  const gearWt   = inputs.gearWeightKg ?? 0
  const riderWt  = inputs.riderWeightKg

  if (!riderWt) missing.push('rider weight (set in Profile or complete the wake check)')

  const systemKg  = (riderWt ?? 0) + bikeWt + gearWt
  const systemLbs = systemKg * 2.20462

  // ── Tire pressure ──────────────────────────────────────────────────────────
  let tirePressure: TirePressureResult | null = null

  if (riderWt) {
    const c    = COEFFS[inputs.bikeType]
    const sf   = inputs.wet ? WET_FACTOR : 1.0
    const half = RANGE_HALF_PSI[inputs.bikeType] ?? 2.0

    const frontWidthIn = parseTireWidthIn(inputs.tireSizeFront)
    const rearWidthIn  = parseTireWidthIn(inputs.tireSizeRear)

    if (!frontWidthIn) missing.push('front tire size — add to garage (format: "2.35" or "29×2.35" for MTB, "700×40" or "40mm" for gravel)')
    if (!rearWidthIn)  missing.push('rear tire size — add to garage (format: "2.4" or "29×2.4" for MTB, "700×42" or "42mm" for gravel)')

    if (frontWidthIn && rearWidthIn) {
      const fCenter = (systemLbs * FRONT_FRACTION) / (frontWidthIn * c.front) * sf
      const rCenter = (systemLbs * REAR_FRACTION)  / (rearWidthIn  * c.rear)  * sf

      const r1 = (n: number) => Math.round(n * 10) / 10

      tirePressure = {
        front: { low: r1(fCenter - half), center: r1(fCenter), high: r1(fCenter + half) },
        rear:  { low: r1(rCenter - half), center: r1(rCenter), high: r1(rCenter + half) },
        surface_adjusted: inputs.wet,
        model_source:
          'Silca tire-drop model · 45/55 load split · calibrated against Two Wheel Tales MTB reference (trail/XC tubeless) and SRAM AXS gravel guidance',
      }
    }
  }

  // ── Suspension sag ─────────────────────────────────────────────────────────
  // Gravel bikes typically have no suspension. MTB only.
  let suspension: SuspensionResult | null = null

  if (inputs.bikeType === 'mtb') {
    const disc = (inputs.discipline ?? '').toLowerCase()
    // Ultra/marathon disciplines run slightly more sag for comfort and traction on long efforts
    const isLong = disc.includes('ultra') || disc.includes('marathon')

    suspension = {
      fork_sag_pct_low:  isLong ? 25 : 20,
      fork_sag_pct_high: isLong ? 30 : 25,
      rear_sag_pct_low:  inputs.shockModel ? (isLong ? 30 : 25) : null,
      rear_sag_pct_high: inputs.shockModel ? (isLong ? 35 : 30) : null,
      fork_model:        inputs.forkModel,
      shock_model:       inputs.shockModel,
      is_hardtail:       !inputs.shockModel,
    }
  }

  return {
    system_weight_kg: Math.round(systemKg * 10) / 10,
    bike_weight_kg:   bikeWt,
    rider_weight_kg:  riderWt ?? 0,
    tire_pressure:    tirePressure,
    suspension,
    missing_inputs:   missing,
  }
}
