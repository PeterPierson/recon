import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { signOut } from '@/lib/actions/auth'

export async function Header() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <header className="sticky top-0 z-50 border-b border-[#222222] bg-[#0a0a0a]">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-4 md:px-8">
        {/* Brand mark */}
        <Link href={user ? '/dashboard' : '/'} className="flex flex-shrink-0 items-center gap-2.5">
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
              d="M2 18 L7 10 L12 14 L17 5 L22 11"
              stroke="#ff7a45"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="17" cy="5" r="2" fill="#ff7a45" />
          </svg>
          <span className="display text-lg font-medium text-[#f5f5f5]">Recon</span>
        </Link>

        {/* Nav */}
        {user && (
          <nav className="scroll-x flex items-center gap-5 overflow-x-auto md:gap-7">
            <NavLink href="/dashboard" label="Races" />
            <NavLink href="/profile" label="Profile" />
          </nav>
        )}

        {/* Session indicator */}
        <div className="mono hidden flex-shrink-0 items-center gap-3 text-xs text-[#707070] md:flex">
          {user ? (
            <>
              <span className="pulse h-1.5 w-1.5 rounded-full bg-[#7dd87d]" />
              <span className="text-[#b8b8b8]">{user.email?.split('@')[0]}</span>
              <form action={signOut}>
                <button
                  type="submit"
                  className="link-muted transition-colors"
                >
                  sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/auth/login" className="link-muted">
              sign in
            </Link>
          )}
        </div>

        {/* Mobile sign out */}
        {user && (
          <form action={signOut} className="md:hidden">
            <button type="submit" className="link-muted mono text-xs">
              sign out
            </button>
          </form>
        )}
      </div>
    </header>
  )
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="link relative pb-1 text-sm whitespace-nowrap text-[#b8b8b8] transition-colors hover:text-[#f5f5f5]"
    >
      {label}
    </Link>
  )
}
