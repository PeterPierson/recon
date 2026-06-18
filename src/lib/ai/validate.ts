import { z } from 'zod'

const EvidenceSchema = z.object({
  source: z.string(),
  url: z.string().nullable().optional(),
  excerpt: z.string(),
})

const ClaimSchema = z.object({
  claim_id: z.string(),
  claim: z.string(),
  evidence: z.array(EvidenceSchema),
  confidence: z.enum(['high', 'medium', 'low', 'insufficient_data']),
})

const AnalysisSchema = z.object({
  claims: z.array(ClaimSchema),
})

export type Evidence = z.infer<typeof EvidenceSchema>
export type AiClaim = z.infer<typeof ClaimSchema>

export function validateAndFilterClaims(raw: unknown): AiClaim[] {
  const parsed = AnalysisSchema.parse(raw)
  return parsed.claims.filter((c) => {
    // Hard rule: no evidence means the claim does not exist
    if (c.evidence.length === 0) return false
    // low confidence claims are dropped, never rendered
    if (c.confidence === 'low') return false
    return true
  })
}
