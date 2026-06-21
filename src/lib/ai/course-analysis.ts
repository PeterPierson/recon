import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { AI_CONFIG } from './config'
import { validateAndFilterClaims, type AiClaim } from './validate'

const client = new Anthropic()

const COURSE_ANALYSIS_TOOL = {
  name: 'report_course_analysis',
  description:
    'Report structured AI claims about course character and race strategy. Every claim must be grounded in evidence from the race description text.',
  input_schema: {
    type: 'object',
    properties: {
      claims: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            claim_id: { type: 'string', description: 'Short ID e.g. c1, c2' },
            claim: { type: 'string', description: 'The claim statement' },
            evidence: {
              type: 'array',
              description: 'Source evidence for this claim — must be non-empty',
              items: {
                type: 'object',
                properties: {
                  source: { type: 'string', description: 'e.g. "Race description"' },
                  url: { type: 'string', description: 'Source URL if available' },
                  excerpt: { type: 'string', description: 'Quoted text from the source' },
                },
                required: ['source', 'excerpt'],
              },
            },
            confidence: {
              type: 'string',
              enum: ['high', 'medium', 'low', 'insufficient_data'],
              description:
                'high=clearly stated in source, medium=implied, low=speculative, insufficient_data=no source text available',
            },
          },
          required: ['claim_id', 'claim', 'evidence', 'confidence'],
        },
      },
    },
    required: ['claims'],
  },
} as const

export interface ClimbData {
  start_km: number
  end_km: number
  gain_m: number
  length_km: number
  avg_grade_pct: number
  label?: string
}

export interface DescentData {
  start_km: number
  end_km: number
  drop_m: number
  length_km: number
  avg_grade_pct: number
}

export interface CourseAnalysisInput {
  distance_km: number
  elevation_gain_m: number
  max_grade_pct: number
  climbs: ClimbData[]
  descents: DescentData[]
  raceDescription: string | null
}

function buildPrompt(input: CourseAnalysisInput): string {
  const { distance_km, elevation_gain_m, max_grade_pct, climbs, descents, raceDescription } = input

  let prompt = `You are analyzing a mountain bike or gravel race course for an athlete's race brief.

DETERMINISTIC COURSE DATA (computed from GPS/elevation — math, not AI):
- Distance: ${distance_km.toFixed(1)} km
- Elevation gain: ${elevation_gain_m} m
- Max grade: ${max_grade_pct.toFixed(1)}%
- Sustained climbs (≥3% grade, ≥500m): ${climbs.length}`

  if (climbs.length > 0) {
    prompt += '\n\nCLIMBS:'
    climbs.forEach((c, i) => {
      prompt += `\n  Climb ${i + 1}: ${c.length_km.toFixed(1)} km, +${c.gain_m} m, avg ${c.avg_grade_pct.toFixed(1)}%${c.label ? ` [${c.label}]` : ''} (km ${c.start_km.toFixed(1)}–${c.end_km.toFixed(1)})`
    })
  }

  if (descents.length > 0) {
    prompt += '\n\nDESCENTS:'
    descents.forEach((d, i) => {
      prompt += `\n  Descent ${i + 1}: ${d.length_km.toFixed(1)} km, -${d.drop_m} m, avg ${d.avg_grade_pct.toFixed(1)}% (km ${d.start_km.toFixed(1)}–${d.end_km.toFixed(1)})`
    })
  }

  if (raceDescription && raceDescription.trim().length > 0) {
    prompt += `\n\nRACE DESCRIPTION (provided by user — use as your evidence source):\n${raceDescription}

Using ONLY the race description above as evidence, report AI claims about:
1. Technical character of sections (rocky, loose, off-camber, exposed) — only when explicitly mentioned
2. Race-defining sections or key decision points
3. Strategic notes for racing this course

STRICT RULES:
- Every claim MUST have evidence from the race description. Quote the exact text as your excerpt.
- Never infer technical character from elevation data alone — that requires a text source.
- confidence "high" = clearly and explicitly stated; "medium" = reasonably implied; "low" = speculative.
- Low-confidence claims will be filtered and not shown to the user.
- claim_ids must be short strings like "c1", "c2", "c3".
- Aim for 3–6 high-quality claims rather than many weak ones.`
  } else {
    prompt += `\n\nNo race description was provided. Without source text, you cannot make technical or strategic claims — GPX elevation data alone cannot tell you if terrain is rocky, loose, or technically demanding.

Return a single claim with confidence "insufficient_data" stating that a race description is needed to enable AI course analysis.`
  }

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

async function callAPI(input: CourseAnalysisInput): Promise<CallAPIResult> {
  const response = await client.messages.create({
    model: AI_CONFIG.analysisModel,
    max_tokens: AI_CONFIG.maxTokens,
    tools: [COURSE_ANALYSIS_TOOL as unknown as Anthropic.Tool],
    tool_choice: { type: 'tool', name: 'report_course_analysis' },
    messages: [{ role: 'user', content: buildPrompt(input) }],
  })

  const toolUseBlock = response.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
  )

  if (!toolUseBlock) {
    throw new Error('No tool_use block in API response')
  }

  return {
    claims: validateAndFilterClaims(toolUseBlock.input),
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  }
}

export async function analyzeCourseWithAI(input: CourseAnalysisInput): Promise<{ claims: AiClaim[]; usage: AIUsage }> {
  const zero: AIUsage = { input_tokens: 0, output_tokens: 0 }
  try {
    return await callAPI(input)
  } catch {
    // Retry once before giving up — never return fake data
    try {
      return await callAPI(input)
    } catch {
      return { claims: [], usage: zero }
    }
  }
}
