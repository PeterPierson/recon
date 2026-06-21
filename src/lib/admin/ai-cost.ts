import 'server-only'
import { getAdminClient } from './supabase'

// $/token rates — verified 2026-06-04 via Anthropic API pricing table. Update when pricing changes.
const MODEL_RATES: Record<string, { input: number; output: number }> = {
  'claude-sonnet-4-6':         { input: 3.00 / 1_000_000, output: 15.00 / 1_000_000 },
  'claude-haiku-4-5-20251001': { input: 1.00 / 1_000_000, output:  5.00 / 1_000_000 },
}

function costForEvent(model: string, inputTokens: number, outputTokens: number): number {
  const rates = MODEL_RATES[model] ?? { input: 3.00 / 1_000_000, output: 15.00 / 1_000_000 }
  return inputTokens * rates.input + outputTokens * rates.output
}

export interface EndpointStat {
  endpoint: string
  calls: number
  cost: number
}

export interface ModelStat {
  model: string
  calls: number
  inputTokens: number
  outputTokens: number
  cost: number
}

export interface TopUser {
  userId: string
  calls: number
  cost: number
}

export interface AiCostData {
  totalCalls: number
  totalCostUsd: number
  byEndpoint: EndpointStat[]
  byModel: ModelStat[]
  topUsers: TopUser[]
  periodDays: number
}

export async function getAiCostData(periodDays = 30): Promise<AiCostData> {
  const supabase = getAdminClient()

  const since = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000).toISOString()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase.from('ai_usage_events') as any)
    .select('endpoint, model, input_tokens, output_tokens, user_id')
    .gte('created_at', since)

  const rows: Array<{ endpoint: string; model: string; input_tokens: number; output_tokens: number; user_id: string }> =
    data ?? []

  const endpointMap = new Map<string, { calls: number; cost: number }>()
  const modelMap = new Map<string, { calls: number; inputTokens: number; outputTokens: number; cost: number }>()
  const userMap = new Map<string, { calls: number; cost: number }>()

  let totalCalls = 0
  let totalCostUsd = 0

  for (const row of rows) {
    const cost = costForEvent(row.model, row.input_tokens, row.output_tokens)
    totalCalls++
    totalCostUsd += cost

    const ep = endpointMap.get(row.endpoint) ?? { calls: 0, cost: 0 }
    ep.calls++
    ep.cost += cost
    endpointMap.set(row.endpoint, ep)

    const m = modelMap.get(row.model) ?? { calls: 0, inputTokens: 0, outputTokens: 0, cost: 0 }
    m.calls++
    m.inputTokens += row.input_tokens
    m.outputTokens += row.output_tokens
    m.cost += cost
    modelMap.set(row.model, m)

    const u = userMap.get(row.user_id) ?? { calls: 0, cost: 0 }
    u.calls++
    u.cost += cost
    userMap.set(row.user_id, u)
  }

  const byEndpoint: EndpointStat[] = Array.from(endpointMap.entries())
    .map(([endpoint, s]) => ({ endpoint, ...s }))
    .sort((a, b) => b.cost - a.cost)

  const byModel: ModelStat[] = Array.from(modelMap.entries())
    .map(([model, s]) => ({ model, ...s }))
    .sort((a, b) => b.cost - a.cost)

  const topUsers: TopUser[] = Array.from(userMap.entries())
    .map(([userId, s]) => ({ userId, ...s }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 5)

  return { totalCalls, totalCostUsd, byEndpoint, byModel, topUsers, periodDays }
}
