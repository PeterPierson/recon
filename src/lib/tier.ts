// ─── THE ONE SWITCH ──────────────────────────────────────────────────────────
// true  → all premium feature checks pass for everyone (current state).
// false → checks enforce the actual tier. Flip this when Stripe is wired up.
export const PREMIUM_GATES_OPEN = true

// Feature → minimum tier required to use it
const FEATURE_TIERS: Record<string, 'free' | 'premium'> = {
  'race-day-mode':    'premium',
  'ride-calibration': 'premium',
  'field-estimation': 'premium',
}

export function canUseFeature(userTier: string, feature: string): boolean {
  if (PREMIUM_GATES_OPEN) return true
  const required = FEATURE_TIERS[feature] ?? 'free'
  if (required === 'free') return true
  return userTier === 'premium'
}
