import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export async function Footer() {
  let raceCount = 0

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      const { count } = await supabase
        .from('races')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      raceCount = count ?? 0
    }
  } catch {
    // Not signed in or DB unavailable — show 0
  }

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#222222] bg-[#0a0a0a] px-6 py-2.5 md:px-8">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between">
        <div className="mono flex items-center gap-3 text-xs text-[#9a9a9a]">
          <span>{raceCount} indexed</span>
          <span className="hidden text-[#6e6e6e] md:inline">·</span>
          <span className="hidden md:inline">0 cached for offline</span>
        </div>
        <div className="mono flex items-center gap-3 text-xs text-[#9a9a9a]">
          <span>v0.1.0</span>
          <span className="text-[#6e6e6e]">·</span>
          <button className="link-muted">help</button>
          <span className="text-[#6e6e6e]">·</span>
          <Link href="/terms" className="link-muted">terms</Link>
          <span className="text-[#6e6e6e]">·</span>
          <Link href="/privacy" className="link-muted">privacy</Link>
        </div>
      </div>
    </footer>
  )
}
