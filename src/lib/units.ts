export type UnitPreference = 'imperial' | 'metric'

// Pure conversions
export const kgToLb = (kg: number): number => kg * 2.20462
export const lbToKg = (lb: number): number => lb / 2.20462
export const kmToMi = (km: number): number => km * 0.621371
export const miToKm = (mi: number): number => mi / 0.621371
export const mToFt = (m: number): number => m * 3.28084
export const ftToM = (ft: number): number => ft / 3.28084
export const cToF = (c: number): number => (c * 9) / 5 + 32
export const fToC = (f: number): number => ((f - 32) * 5) / 9

// Display helpers — accept metric storage values, return formatted strings
export function displayWeight(kg: number | null, pref: UnitPreference): string {
  if (kg === null) return '—'
  return pref === 'imperial'
    ? `${kgToLb(kg).toFixed(1)} lbs`
    : `${kg.toFixed(1)} kg`
}

export function displayDistance(km: number | null, pref: UnitPreference): string {
  if (km === null) return '—'
  return pref === 'imperial'
    ? `${kmToMi(km).toFixed(1)} mi`
    : `${km.toFixed(1)} km`
}

export function displayElevation(m: number | null, pref: UnitPreference): string {
  if (m === null) return '—'
  return pref === 'imperial'
    ? `${Math.round(mToFt(m)).toLocaleString()} ft`
    : `${Math.round(m).toLocaleString()} m`
}

// Unit labels for form inputs
export function weightUnit(pref: UnitPreference): string {
  return pref === 'imperial' ? 'lbs' : 'kg'
}

export function distanceUnit(pref: UnitPreference): string {
  return pref === 'imperial' ? 'mi' : 'km'
}

export function elevationUnit(pref: UnitPreference): string {
  return pref === 'imperial' ? 'ft' : 'm'
}

// Display-unit values for form pre-population (metric DB value → display unit string)
export function weightToDisplay(kg: number | null, pref: UnitPreference): string {
  if (kg === null) return ''
  return pref === 'imperial' ? kgToLb(kg).toFixed(1) : kg.toFixed(1)
}

export function distanceToDisplay(km: number | null, pref: UnitPreference): string {
  if (km === null) return ''
  return pref === 'imperial' ? kmToMi(km).toFixed(1) : km.toFixed(1)
}

export function elevationToDisplay(m: number | null, pref: UnitPreference): string {
  if (m === null) return ''
  return pref === 'imperial' ? Math.round(mToFt(m)).toString() : Math.round(m).toString()
}

// Form parse helpers — parse display-unit string input, return metric value for storage
export function parseWeightToKg(value: string, pref: UnitPreference): number | null {
  const n = parseFloat(value)
  if (isNaN(n) || n <= 0) return null
  return pref === 'imperial' ? lbToKg(n) : n
}

export function parseDistanceToKm(value: string, pref: UnitPreference): number | null {
  const n = parseFloat(value)
  if (isNaN(n) || n <= 0) return null
  return pref === 'imperial' ? miToKm(n) : n
}

export function parseElevationToM(value: string, pref: UnitPreference): number | null {
  const n = parseFloat(value)
  if (isNaN(n) || n < 0) return null
  return pref === 'imperial' ? ftToM(n) : n
}

export function displayFluid(ml: number | null, pref: UnitPreference): string {
  if (ml === null) return '—'
  if (pref === 'imperial') return `${Math.round(ml * 0.033814)} fl oz`
  return `${Math.round(ml)} ml`
}

export function displayTemperature(c: number | null, pref: UnitPreference): string {
  if (c === null) return '—'
  return pref === 'imperial' ? `${Math.round(c * 9 / 5 + 32)}°F` : `${Math.round(c)}°C`
}

export function displayWindSpeed(ms: number | null, pref: UnitPreference): string {
  if (ms === null) return '—'
  return pref === 'imperial' ? `${Math.round(ms * 2.237)} mph` : `${Math.round(ms)} m/s`
}

export function displayPrecipitation(mm: number | null, pref: UnitPreference): string {
  if (mm === null) return '—'
  return pref === 'imperial'
    ? `${(mm * 0.0394).toFixed(1)} in`
    : `${mm} mm`
}

// ─── Tire pressure ───────────────────────────────────────────────────────────
// Always stored kPa; always displayed psi (universal cycling standard).

export const kpaToPsi = (kpa: number): number => kpa / 6.89476
export const psiToKpa = (psi: number): number => psi * 6.89476

export function displayPressure(kpa: number | null, _pref?: UnitPreference): string {
  if (kpa === null) return '—'
  return `${kpaToPsi(kpa).toFixed(1)} psi`
}

export function parsePressureToKpa(value: string): number | null {
  const n = parseFloat(value)
  if (isNaN(n) || n <= 0) return null
  return psiToKpa(n)
}

export function pressureToDisplay(kpa: number | null): string {
  if (kpa === null) return ''
  return kpaToPsi(kpa).toFixed(1)
}
