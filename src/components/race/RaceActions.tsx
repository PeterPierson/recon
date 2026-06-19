'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { archiveRaceAction, unarchiveRaceAction, deleteRaceAction } from '@/lib/actions/race-management'

interface Props {
  raceId: string
  isArchived: boolean
}

export function RaceActions({ raceId, isArchived }: Props) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleArchive() {
    setError(null)
    setOpen(false)
    startTransition(async () => {
      const result = isArchived
        ? await unarchiveRaceAction(raceId)
        : await archiveRaceAction(raceId)
      if (result.error) setError(result.error)
    })
  }

  function handleDelete() {
    if (!window.confirm('Delete this race? This removes the brief, GPX file, and all analysis. This cannot be undone.')) return
    setError(null)
    setOpen(false)
    startTransition(async () => {
      const result = await deleteRaceAction(raceId)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        disabled={isPending}
        className="mono text-xs text-[#707070] hover:text-[#b8b8b8] transition-colors disabled:opacity-40 px-2 py-1"
        aria-label="Race actions"
      >
        {isPending ? '…' : '⋯'}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
          />
          <div
            className="absolute right-0 top-full mt-1 z-20 border border-[#2e2e2e] bg-[#121212] py-1 min-w-[160px]"
          >
            {!isArchived && (
              <Link
                href={`/races/${raceId}/edit`}
                onClick={() => setOpen(false)}
                className="block w-full px-4 py-2.5 text-left mono text-xs text-[#b8b8b8] hover:text-[#f5f5f5] hover:bg-[#1a1a1a] transition-colors"
              >
                Edit race
              </Link>
            )}
            <button
              onClick={handleArchive}
              className="w-full px-4 py-2.5 text-left mono text-xs text-[#b8b8b8] hover:text-[#f5f5f5] hover:bg-[#1a1a1a] transition-colors"
            >
              {isArchived ? 'Unarchive' : 'Archive'}
            </button>
            <div className="border-t border-[#222222] my-1" />
            <button
              onClick={handleDelete}
              className="w-full px-4 py-2.5 text-left mono text-xs text-[#ff6b6b] hover:bg-[#1a1a1a] transition-colors"
            >
              Delete race…
            </button>
          </div>
        </>
      )}

      {error && (
        <div className="absolute right-0 top-full mt-8 z-20 border border-[#ff6b6b]/40 bg-[#121212] px-3 py-2 min-w-[200px]">
          <p className="mono text-xs text-[#ff6b6b]">{error}</p>
        </div>
      )}
    </div>
  )
}
