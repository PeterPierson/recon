import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { AI_CONFIG } from './config'
import { miToKm, ftToM } from '@/lib/units'

const client = new Anthropic()

// Each extracted field carries its raw value, the page text that grounded it,
// and a confidence level. The model never converts units — that's done in code below.
const FieldConfidence = z.enum(['high', 'medium', 'low', 'insufficient_data'])

const StringField = z.object({
  value: z.string().nullable(),
  source_excerpt: z.string().nullable(),
  confidence: FieldConfidence,
})

const MeasurementField = z.object({
  value: z.number().nullable(),
  unit: z.string().nullable(), // raw unit string as written on the page
  source_excerpt: z.string().nullable(),
  confidence: FieldConfidence,
})

const ExtractionSchema = z.object({
  name: StringField,
  race_date: StringField,       // ISO YYYY-MM-DD or null
  location: StringField,
  distance: MeasurementField,
  elevation_gain: MeasurementField,
  discipline: StringField,      // "mtb" | "gravel" | null
  gpx_url: StringField,         // secondary — href scan in fetchRacePage is primary
})

export type FieldExtraction = z.infer<typeof StringField>
export type MeasurementExtraction = z.infer<typeof MeasurementField>
export type ExtractionResult = z.infer<typeof ExtractionSchema>

const EXTRACTION_TOOL = {
  name: 'report_race_extraction',
  description:
    'Report structured fields extracted from a race page. Every non-null value must be directly stated on the page and backed by a source_excerpt. Return null + insufficient_data for any field the page does not state.',
  input_schema: {
    type: 'object',
    properties: {
      name: {
        type: 'object',
        description: 'The official race name.',
        properties: {
          value: { type: 'string', nullable: true },
          source_excerpt: { type: 'string', nullable: true, description: 'Exact quote from the page' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'source_excerpt', 'confidence'],
      },
      race_date: {
        type: 'object',
        description: 'Race date as ISO YYYY-MM-DD. Only set when a specific date is stated.',
        properties: {
          value: { type: 'string', nullable: true },
          source_excerpt: { type: 'string', nullable: true },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'source_excerpt', 'confidence'],
      },
      location: {
        type: 'object',
        description: 'City, state, or venue name.',
        properties: {
          value: { type: 'string', nullable: true },
          source_excerpt: { type: 'string', nullable: true },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'source_excerpt', 'confidence'],
      },
      distance: {
        type: 'object',
        description: 'Course distance. Return the numeric value and the unit exactly as written (e.g. "mi", "miles", "km"). Do NOT convert units.',
        properties: {
          value: { type: 'number', nullable: true },
          unit: { type: 'string', nullable: true, description: 'Unit as written: "mi", "miles", "km", "kilometers", etc.' },
          source_excerpt: { type: 'string', nullable: true },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'unit', 'source_excerpt', 'confidence'],
      },
      elevation_gain: {
        type: 'object',
        description: 'Total elevation gain. Return the numeric value and the unit exactly as written (e.g. "ft", "feet", "m", "meters"). Do NOT convert units.',
        properties: {
          value: { type: 'number', nullable: true },
          unit: { type: 'string', nullable: true, description: 'Unit as written: "ft", "feet", "m", "meters", etc.' },
          source_excerpt: { type: 'string', nullable: true },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'unit', 'source_excerpt', 'confidence'],
      },
      discipline: {
        type: 'object',
        description: 'Race discipline. Only set to "mtb" or "gravel" when the page makes it explicit.',
        properties: {
          value: { type: 'string', nullable: true, enum: ['mtb', 'gravel', null] },
          source_excerpt: { type: 'string', nullable: true },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'source_excerpt', 'confidence'],
      },
      gpx_url: {
        type: 'object',
        description: 'A GPX download URL if explicitly mentioned in the page text (distinct from href scanning).',
        properties: {
          value: { type: 'string', nullable: true },
          source_excerpt: { type: 'string', nullable: true },
          confidence: { type: 'string', enum: ['high', 'medium', 'low', 'insufficient_data'] },
        },
        required: ['value', 'source_excerpt', 'confidence'],
      },
    },
    required: ['name', 'race_date', 'location', 'distance', 'elevation_gain', 'discipline', 'gpx_url'],
  },
} as const

function buildExtractionPrompt(pageText: string, pageUrl: string): string {
  return `Extract structured race information from the following page text. The page is from: ${pageUrl}

RULES — read these carefully:
- Return null + "insufficient_data" for any field the page does not explicitly state.
- Never infer, estimate, or fill in gaps. If the page says "challenging mountain course" but no distance number, distance is null.
- For distance and elevation: return the NUMERIC VALUE and the UNIT EXACTLY AS WRITTEN on the page. Do NOT convert units.
- For race_date: only set when a specific date appears (e.g. "June 14, 2026" → "2026-06-14"). Do not guess from a year alone.
- For discipline: only "mtb" or "gravel" when the page is explicit. Null if unclear.
- source_excerpt must be a short verbatim quote from the page text that directly supports the value. If you cannot find one, the value must be null.
- confidence: "high" = stated explicitly and unambiguously; "medium" = clearly implied; "low" = uncertain (will be discarded); "insufficient_data" = not found.

PAGE TEXT:
${pageText}`
}

// Drop fields whose value is present but has no grounding excerpt, or whose confidence is low.
// This mirrors the Phase 2 claim validation: no evidence → field does not exist.
function validateExtraction(raw: ExtractionResult): ExtractionResult {
  function cleanString(f: FieldExtraction): FieldExtraction {
    if (f.value !== null && (!f.source_excerpt || f.source_excerpt.trim() === '')) {
      return { value: null, source_excerpt: null, confidence: 'insufficient_data' }
    }
    if (f.confidence === 'low') {
      return { value: null, source_excerpt: null, confidence: 'insufficient_data' }
    }
    return f
  }

  function cleanMeasurement(f: MeasurementExtraction): MeasurementExtraction {
    if (f.value !== null && (!f.source_excerpt || f.source_excerpt.trim() === '')) {
      return { value: null, unit: null, source_excerpt: null, confidence: 'insufficient_data' }
    }
    if (f.confidence === 'low') {
      return { value: null, unit: null, source_excerpt: null, confidence: 'insufficient_data' }
    }
    return f
  }

  return {
    name: cleanString(raw.name),
    race_date: cleanString(raw.race_date),
    location: cleanString(raw.location),
    distance: cleanMeasurement(raw.distance),
    elevation_gain: cleanMeasurement(raw.elevation_gain),
    discipline: cleanString(raw.discipline),
    gpx_url: cleanString(raw.gpx_url),
  }
}

export interface AIUsage {
  input_tokens: number
  output_tokens: number
}

interface CallExtractionResult {
  result: ExtractionResult
  usage: AIUsage
}

async function callExtractionAPI(pageText: string, pageUrl: string): Promise<CallExtractionResult> {
  const response = await client.messages.create({
    model: AI_CONFIG.extractionModel,
    max_tokens: 1024,
    tools: [EXTRACTION_TOOL as unknown as Anthropic.Tool],
    tool_choice: { type: 'tool', name: 'report_race_extraction' },
    messages: [{ role: 'user', content: buildExtractionPrompt(pageText, pageUrl) }],
  })

  const toolUseBlock = response.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use',
  )
  if (!toolUseBlock) throw new Error('No tool_use block in extraction response')

  const parsed = ExtractionSchema.parse(toolUseBlock.input)
  return {
    result: validateExtraction(parsed),
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  }
}

const NULL_EXTRACTION: ExtractionResult = {
  name: { value: null, source_excerpt: null, confidence: 'insufficient_data' },
  race_date: { value: null, source_excerpt: null, confidence: 'insufficient_data' },
  location: { value: null, source_excerpt: null, confidence: 'insufficient_data' },
  distance: { value: null, unit: null, source_excerpt: null, confidence: 'insufficient_data' },
  elevation_gain: { value: null, unit: null, source_excerpt: null, confidence: 'insufficient_data' },
  discipline: { value: null, source_excerpt: null, confidence: 'insufficient_data' },
  gpx_url: { value: null, source_excerpt: null, confidence: 'insufficient_data' },
}

export async function extractRaceFields(
  pageText: string,
  pageUrl: string,
): Promise<{ result: ExtractionResult; usage: AIUsage }> {
  const zero: AIUsage = { input_tokens: 0, output_tokens: 0 }
  try {
    return await callExtractionAPI(pageText, pageUrl)
  } catch {
    // Retry once, then return an all-null result — never fabricate
    try {
      return await callExtractionAPI(pageText, pageUrl)
    } catch {
      return { result: NULL_EXTRACTION, usage: zero }
    }
  }
}

// Deterministic unit conversion — model extracts raw value+unit, code converts.
// Returns null if the unit is unrecognized or ambiguous, signaling the user to fill manually.
export function toMetricDistance(value: number | null, unit: string | null): number | null {
  if (value === null) return null
  const u = unit?.toLowerCase().trim() ?? ''
  if (u === 'mi' || u === 'mile' || u === 'miles') return Math.round(miToKm(value) * 100) / 100
  if (u === 'km' || u === 'kilometer' || u === 'kilometers') return Math.round(value * 100) / 100
  return null // ambiguous or missing unit → leave for user
}

export function toMetricElevation(value: number | null, unit: string | null): number | null {
  if (value === null) return null
  const u = unit?.toLowerCase().trim() ?? ''
  if (u === 'ft' || u === 'foot' || u === 'feet') return Math.round(ftToM(value))
  if (u === 'm' || u === 'meter' || u === 'meters' || u === 'metre' || u === 'metres') return Math.round(value)
  return null
}
