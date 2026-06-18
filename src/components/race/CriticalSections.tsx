import type { AiClaim } from '@/lib/ai/validate'

interface CriticalSectionsProps {
  claims: AiClaim[]
}

export function CriticalSections({ claims: allClaims }: CriticalSectionsProps) {
  const visibleClaims = allClaims.filter(
    (c) => c.confidence === 'high' || c.confidence === 'medium',
  )
  const hasInsufficient = allClaims.some((c) => c.confidence === 'insufficient_data')

  if (visibleClaims.length === 0) {
    if (hasInsufficient) {
      return (
        <div className="border border-[#222222] p-8 text-center">
          <div className="mono mb-2 text-xs uppercase tracking-wider text-[#707070]">
            Insufficient data
          </div>
          <p className="mx-auto max-w-sm text-sm text-[#707070]">
            We don't have enough sourced data for AI analysis yet. Paste a race description below
            and re-analyze to enable course intelligence.
          </p>
        </div>
      )
    }
    return (
      <div className="border border-[#222222] p-8 text-center">
        <p className="text-sm text-[#707070]">No sourced claims available for this course.</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-[#222222] border border-[#222222]">
      {visibleClaims.map((claim) => (
        <ClaimRow key={claim.claim_id} claim={claim} />
      ))}
    </div>
  )
}

function ClaimRow({ claim }: { claim: AiClaim }) {
  const isMedium = claim.confidence === 'medium'

  return (
    <div className="p-5">
      <div className="mb-3 flex flex-wrap items-start gap-2">
        <span
          className={`mono text-[10px] border px-1.5 py-0.5 uppercase tracking-wider ${
            isMedium
              ? 'border-[#ffb84d]/40 text-[#ffb84d]'
              : 'border-[#2e2e2e] text-[#707070]'
          }`}
        >
          {isMedium ? 'MED' : 'HIGH'}
        </span>
        {isMedium && (
          <span className="mono text-[10px] text-[#707070]">Based on limited data</span>
        )}
      </div>
      <p className="mb-4 text-sm leading-relaxed text-[#f5f5f5]">{claim.claim}</p>
      <div className="space-y-2">
        {claim.evidence.map((ev, i) => (
          <div key={i} className="flex gap-2 text-xs">
            <span className="mt-0.5 flex-shrink-0 text-[#ff7a45]">↳</span>
            <div>
              <span className="text-[#707070]">{ev.source}</span>
              {ev.url && (
                <>
                  {' · '}
                  <a
                    href={ev.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mono text-[#707070] underline decoration-[#4a4a4a] hover:text-[#b8b8b8]"
                  >
                    source ↗
                  </a>
                </>
              )}
              {ev.excerpt && (
                <span className="ml-1 text-[#b8b8b8]">"{ev.excerpt}"</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
