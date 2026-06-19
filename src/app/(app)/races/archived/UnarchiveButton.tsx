'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { unarchiveRaceAction } from '@/lib/actions/race-management'

export function UnarchiveButton({ raceId }: { raceId: string }) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleUnarchive() {
    startTransition(async () => {
      await unarchiveRaceAction(raceId)
      router.refresh()
    })
  }

  return (
    <button
      onClick={handleUnarchive}
      disabled={isPending}
      className="mono text-xs text-[#707070] hover:text-[#b8b8b8] transition-colors disabled:opacity-40 border border-[#2e2e2e] px-2.5 py-1"
    >
      {isPending ? '…' : 'Unarchive'}
    </button>
  )
}
