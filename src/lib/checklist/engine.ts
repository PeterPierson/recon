import { generateDeterministicItems } from './rules'
import type { ChecklistData, ChecklistItem } from './types'
import type { FuelingPlan } from '@/lib/fueling/types'
import type { WeatherData } from '@/lib/weather/types'

function hashInputs(
  discipline: string,
  durationMidS: number,
  fuelingTotals: string,
  weatherType: string,
): string {
  const str = [discipline, Math.round(durationMidS / 60), fuelingTotals, weatherType].join('|')
  let h = 5381
  for (let i = 0; i < str.length; i++) {
    h = (((h << 5) + h) ^ str.charCodeAt(i)) >>> 0
  }
  return h.toString(16)
}

export function generateChecklist(
  fuelingPlan: FuelingPlan,
  weather: WeatherData | null,
  discipline: string,
): ChecklistData {
  const totals = fuelingPlan.totals
  const durationMidS = fuelingPlan.duration_basis_mid_s
  const weightKg = fuelingPlan.pre_race_meal.weight_kg

  const sig = hashInputs(
    discipline,
    durationMidS,
    JSON.stringify(totals),
    weather?.type ?? 'none',
  )

  const items = generateDeterministicItems(totals, weather, discipline, durationMidS, weightKg)

  return {
    generated_at: new Date().toISOString(),
    input_signature: sig,
    start_time: null,
    items,
    custom_items: [],
  }
}

// Merge new generated items with existing persisted state (preserve checked/removed/custom)
export function mergeChecklist(
  fresh: ChecklistData,
  stored: ChecklistData,
): ChecklistData {
  const storedById = new Map(stored.items.map(i => [i.id, i]))

  const merged: ChecklistItem[] = fresh.items.map(freshItem => {
    const prev = storedById.get(freshItem.id)
    if (prev) {
      return { ...freshItem, checked: prev.checked, removed: prev.removed }
    }
    return freshItem
  })

  return {
    ...fresh,
    start_time: stored.start_time,
    items: merged,
    custom_items: stored.custom_items,
  }
}
