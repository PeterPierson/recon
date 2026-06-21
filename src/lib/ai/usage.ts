import 'server-only'

// Monthly usage limits per tier per AI endpoint.
// These are generous — only a heavily abusive user should ever hit them.
// Note: PREMIUM_GATES_OPEN does NOT affect these limits. Usage limits are always active.
export const USAGE_LIMITS: Record<string, Record<string, number>> = {
  free:    { 'course-analysis': 25, 'url-extraction': 25, 'weather-analysis': 25 },
  premium: { 'course-analysis': 200, 'url-extraction': 200, 'weather-analysis': 200 },
}

function nextResetDate(): string {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return next.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
}

function monthStart(): string {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
}

export interface UsageLimitResult {
  allowed: boolean
  remaining: number
  resetDate: string
}

// Check whether the user can make another AI call for this endpoint this month.
// Uses the user's own Supabase client (RLS enforced — users only count their own rows).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function checkUsageLimit(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  endpoint: string,
  tier: string,
): Promise<UsageLimitResult> {
  const limit = (USAGE_LIMITS[tier] ?? USAGE_LIMITS.free)[endpoint] ?? 25
  const resetDate = nextResetDate()

  const { count } = await supabase
    .from('ai_usage_events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('endpoint', endpoint)
    .gte('created_at', monthStart())

  const used = count ?? 0
  return {
    allowed: used < limit,
    remaining: Math.max(0, limit - used),
    resetDate,
  }
}

// Log a completed AI call with its real token counts.
// Best-effort: callers must wrap in try/catch so a logging failure never fails the request.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function logUsageEvent(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  endpoint: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
): Promise<void> {
  await supabase.from('ai_usage_events').insert({
    user_id: userId,
    endpoint,
    model,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
  })
}
