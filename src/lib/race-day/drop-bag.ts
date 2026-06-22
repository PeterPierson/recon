import type { FuelingPlan } from '@/lib/fueling/types'
import type { ConditionsResult } from './conditions'

export interface DropBagItem {
  label: string
  quantity_low: string
  quantity_high: string
  category: 'nutrition' | 'hydration' | 'gear'
  note?: string
}

export interface DropBagZone {
  km: number
  label: string
  items: DropBagItem[]
}

/**
 * Compute the drop-bag manifest from the fueling plan.
 *
 * Reconciliation guarantee:
 *   For a lapped race with N laps and one feed zone per lap:
 *     Each zone gets totals / N (not totals / N / feedZones, which would double-divide).
 *   The sum of all zone quantities = fuelingPlan.totals exactly (modulo integer rounding).
 *
 *   feedZoneKms are the per-lap or per-race km positions of feed zones.
 *   For a lapped race, these are positions within ONE lap.
 *   Total zones rendered = feedZoneKms.length × lapCount.
 *   Each zone share = 1 / (feedZoneKms.length × lapCount).
 */
export function computeDropBag(
  fuelingPlan: FuelingPlan,
  conditions: ConditionsResult | null,
  feedZoneKms: number[],     // km positions (within one lap for lapped; absolute for single)
  totalDistanceKm: number,
  lapCount: number,           // 1 for non-lapped races
): DropBagZone[] {
  const laps = Math.max(1, lapCount)

  // Default to midpoint if no feed zones specified
  const lapDistKm = totalDistanceKm / laps
  const zones: number[] = feedZoneKms.length > 0
    ? feedZoneKms
    : [Math.round(lapDistKm / 2 * 10) / 10]

  // Total zones across all laps
  const totalZones = zones.length * laps

  // Per-zone fractions — each zone gets an equal share
  const fraction = 1 / totalZones

  const { totals } = fuelingPlan

  const result: DropBagZone[] = []

  for (let lap = 0; lap < laps; lap++) {
    for (let z = 0; z < zones.length; z++) {
      const zoneKm = laps === 1
        ? zones[z]
        : lap * lapDistKm + zones[z]

      const zoneLabel = laps > 1
        ? `Lap ${lap + 1} — ${zones[z]} km`
        : zones.length === 1
          ? `${zones[z]} km (midpoint)`
          : `Feed zone ${z + 1} — ${zones[z]} km`

      const carbLow  = Math.round(totals.carb_low_g  * fraction)
      const carbHigh = Math.round(totals.carb_high_g * fraction)
      const fluidLow  = Math.round(totals.fluid_low_ml  * fraction / 100) * 100  // round to 100ml
      const fluidHigh = Math.round(totals.fluid_high_ml * fraction / 100) * 100

      // Carb quantities — rough gel/bar estimates (gel ≈ 25g carbs, bar ≈ 40g carbs)
      const gelsLow  = Math.round(carbLow  / 25)
      const gelsHigh = Math.round(carbHigh / 25)
      const fluidLowL  = (fluidLow  / 1000).toFixed(1)
      const fluidHighL = (fluidHigh / 1000).toFixed(1)

      const items: DropBagItem[] = [
        {
          label:         'Carbohydrates',
          quantity_low:  `${carbLow} g`,
          quantity_high: `${carbHigh} g`,
          category:      'nutrition',
          note:          `≈ ${gelsLow}–${gelsHigh} gels (25 g carbs each) or equivalent`,
        },
        {
          label:         'Fluid',
          quantity_low:  `${fluidLowL} L`,
          quantity_high: `${fluidHighL} L`,
          category:      'hydration',
          note:          'Includes electrolyte mix if possible',
        },
      ]

      // Cold-weather gear addition at the first zone only
      if (lap === 0 && z === 0 && conditions && conditions.temp_c < 10) {
        items.push({
          label:         'Spare layer / arm warmers',
          quantity_low:  '1',
          quantity_high: '1',
          category:      'gear',
          note:          `Start temp ${Math.round(conditions.temp_c)}°C — keep option to shed or add at this stop`,
        })
      }

      result.push({ km: Math.round(zoneKm * 10) / 10, label: zoneLabel, items })
    }
  }

  return result
}

/**
 * Verify that the sum of all zone quantities reconciles with fuelingPlan.totals.
 * Returns null if reconciled; returns a diagnostic string if there is a discrepancy.
 *
 * Used internally for verification; exposed for testing convenience.
 */
export function reconcileDropBag(zones: DropBagZone[], fuelingPlan: FuelingPlan): string | null {
  let sumCarbLow = 0, sumCarbHigh = 0
  for (const zone of zones) {
    for (const item of zone.items) {
      if (item.category === 'nutrition') {
        sumCarbLow  += parseInt(item.quantity_low)
        sumCarbHigh += parseInt(item.quantity_high)
      }
    }
  }
  const expectedLow  = fuelingPlan.totals.carb_low_g
  const expectedHigh = fuelingPlan.totals.carb_high_g
  const diffLow  = Math.abs(sumCarbLow  - expectedLow)
  const diffHigh = Math.abs(sumCarbHigh - expectedHigh)
  // Allow ±zones.length in rounding error (1 g per zone max)
  if (diffLow > zones.length || diffHigh > zones.length) {
    return `Carb mismatch: staged ${sumCarbLow}–${sumCarbHigh} g but plan totals ${expectedLow}–${expectedHigh} g (diff ${diffLow}/${diffHigh} g)`
  }
  return null
}
