import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { AI_CONFIG } from './config'
import { validateAndFilterClaims, type AiClaim } from './validate'
import type { WeatherForecast } from '@/lib/weather/types'

const client = new Anthropic()

const WEATHER_TOOL = {
  name: 'report_weather_interpretation',
  description:
    'Report 1–3 race-specific weather insights grounded in the actual forecast values. Each claim must cite specific forecast numbers as evidence.',
  input_schema: {
    type: 'object',
    properties: {
      claims: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            claim_id: { type: 'string', description: 'Short ID e.g. w1, w2' },
            claim: { type: 'string', description: 'The weather insight for this race' },
            evidence: {
              type: 'array',
              description: 'Must include specific forecast figures (temperature, wind speed, precip probability). Non-empty.',
              items: {
                type: 'object',
                properties: {
                  source: { type: 'string', description: 'e.g. "Open-Meteo forecast"' },
                  url: { type: 'string', description: 'Leave blank' },
                  excerpt: { type: 'string', description: 'Quote the actual numbers from the forecast data provided' },
                },
                required: ['source', 'excerpt'],
              },
            },
            confidence: {
              type: 'string',
              enum: ['high', 'medium', 'low', 'insufficient_data'],
              description: 'high=forecast value clearly actionable, medium=notable but uncertain, low=speculative',
            },
          },
          required: ['claim_id', 'claim', 'evidence', 'confidence'],
        },
      },
    },
    required: ['claims'],
  },
} as const

function buildPrompt(forecast: WeatherForecast, segments: unknown[]): string {
  const s = forecast.summary
  let prompt = `You are interpreting a real weather forecast for a mountain bike or gravel race. Write 1–3 brief, race-specific insights for the athlete.

ACTUAL FORECAST (Open-Meteo, verified data):
- Temperature at race start: ${s.temp_start_c}°C
- Temperature range during race: ${s.temp_low_c}°C – ${s.temp_high_c}°C
- Max wind speed during race window: ${s.wind_speed_ms} m/s
- Wind direction at start: ${s.wind_dir_deg}°
- Max precipitation probability: ${s.precip_prob_pct}%`

  if (forecast.hourly.length > 0) {
    prompt += '\n\nHOURLY (race window):'
    forecast.hourly.forEach(h => {
      prompt += `\n  ${h.hour}: ${h.temp_c}°C, wind ${h.wind_ms} m/s, precip ${h.precip_prob}%`
    })
  }

  if (segments && (segments as Array<{start_km?: number; label?: string}>).length > 0) {
    prompt += '\n\nCOURSE SEGMENTS (for context on exposed sections, descents):'
    const segs = segments as Array<{start_km?: number; end_km?: number; type?: string; label?: string; gain_m?: number; drop_m?: number; avg_grade_pct?: number}>
    segs.slice(0, 8).forEach((seg, i) => {
      if (seg.type && seg.start_km != null) {
        prompt += `\n  Segment ${i + 1}: ${seg.type} km ${seg.start_km}–${seg.end_km ?? '?'}${seg.label ? ` (${seg.label})` : ''}`
      }
    })
  }

  prompt += `

STRICT RULES:
- You must cite specific numbers from the forecast above (temperature values, wind speed, precip%). Do not infer from general knowledge.
- Only flag weather if it is meaningfully actionable (wind > 5 m/s, precip > 30%, temp start < 5°C or > 30°C, temp swing > 10°C).
- If conditions are benign (mild temp, light wind, no rain), return a single claim saying conditions are favorable with the cited figures.
- confidence "high" = clear actionable signal from forecast; "medium" = noteworthy; "low" = speculative.
- 1–3 claims maximum. Quality over quantity.`

  return prompt
}

export interface AIUsage {
  input_tokens: number
  output_tokens: number
}

interface CallAPIResult {
  claims: AiClaim[]
  usage: AIUsage
}

async function callAPI(forecast: WeatherForecast, segments: unknown[]): Promise<CallAPIResult> {
  const response = await client.messages.create({
    model: AI_CONFIG.analysisModel,
    max_tokens: 1024,
    tools: [WEATHER_TOOL as unknown as Anthropic.Tool],
    tool_choice: { type: 'tool', name: 'report_weather_interpretation' },
    messages: [{ role: 'user', content: buildPrompt(forecast, segments) }],
  })

  const toolUseBlock = response.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
  )

  if (!toolUseBlock) throw new Error('No tool_use block in response')

  return {
    claims: validateAndFilterClaims(toolUseBlock.input),
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  }
}

export async function interpretWeatherWithAI(
  forecast: WeatherForecast,
  segments: unknown[],
): Promise<{ claims: AiClaim[]; usage: AIUsage }> {
  const zero: AIUsage = { input_tokens: 0, output_tokens: 0 }
  try {
    return await callAPI(forecast, segments)
  } catch {
    try {
      return await callAPI(forecast, segments)
    } catch {
      return { claims: [], usage: zero }
    }
  }
}
