'use client'

import { useState, useTransition } from 'react'
import { runAnalysisAction, saveDescriptionAction } from '@/lib/actions/briefs'

interface AnalyzeButtonProps {
  raceId: string
  existingDescription: string | null
  hasExistingAnalysis: boolean
}

export function AnalyzeButton({ raceId, existingDescription, hasExistingAnalysis }: AnalyzeButtonProps) {
  const [description, setDescription] = useState(existingDescription ?? '')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [lastClaimsCount, setLastClaimsCount] = useState<number | null>(null)

  function handleAnalyze() {
    setError(null)
    setLastClaimsCount(null)
    startTransition(async () => {
      // Save description first if it changed
      if (description !== (existingDescription ?? '')) {
        const saveResult = await saveDescriptionAction(raceId, description)
        if (saveResult?.error) {
          setError(saveResult.error)
          return
        }
      }
      const result = await runAnalysisAction(raceId)
      if (result?.error) {
        setError(result.error)
      } else if (result?.success) {
        setLastClaimsCount(result.claimsCount ?? 0)
      }
    })
  }

  return (
    <div className="border border-[#222222] p-6">
      <div className="mb-4">
        <label className="label mb-2 block">Race description</label>
        <p className="mb-3 text-xs text-[#707070]">
          Paste race website copy, course notes, or prior-year reports. AI claims require a text
          source — without one, only GPX-derived metrics are shown.
        </p>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Paste course description, race website copy, or prior year reports here…"
          rows={6}
          className="w-full resize-y border border-[#222222] bg-[#121212] px-4 py-3 font-[inherit] text-sm text-[#f5f5f5] placeholder-[#4a4a4a] outline-none transition-colors focus:border-[#2e2e2e]"
          disabled={isPending}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={handleAnalyze}
          disabled={isPending}
          className="mono border border-[#ff7a45] px-5 py-2 min-h-[44px] text-xs uppercase tracking-wider text-[#ff7a45] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending
            ? 'Analyzing…'
            : hasExistingAnalysis
              ? 'Re-analyze course'
              : 'Analyze course'}
        </button>
        {error && <span className="mono text-xs text-[#ff6b6b]">{error}</span>}
        {lastClaimsCount !== null && !isPending && (
          <span className="mono text-xs text-[#7dd87d]">
            {lastClaimsCount === 0
              ? 'No claims found — try a more detailed description.'
              : `${lastClaimsCount} claim${lastClaimsCount === 1 ? '' : 's'} generated.`}
          </span>
        )}
      </div>
    </div>
  )
}
