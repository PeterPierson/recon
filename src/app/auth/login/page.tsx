import Link from 'next/link'
import { signInWithEmail, signInWithGoogle } from '@/lib/actions/auth'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const { error, message } = await searchParams

  return (
    <div className="mx-auto max-w-sm py-8">
      <div className="mb-10">
        <div className="label mb-4">Sign in</div>
        <h1 className="display text-3xl font-light text-[#f5f5f5]">Welcome back.</h1>
      </div>

      {message && (
        <div className="mb-6 border border-[#7dd87d]/30 bg-[#7dd87d]/5 px-4 py-3 text-sm text-[#7dd87d]">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <form action={signInWithEmail} className="space-y-4">
        <div>
          <label htmlFor="email" className="label mb-2 block">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="h-9 w-full border border-[#222222] bg-transparent px-3 py-2 text-sm text-[#f5f5f5] outline-none transition-colors placeholder:text-[#6e6e6e] focus:border-[#ff7a45]"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="label mb-2 block">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="h-9 w-full border border-[#222222] bg-transparent px-3 py-2 text-sm text-[#f5f5f5] outline-none transition-colors placeholder:text-[#6e6e6e] focus:border-[#ff7a45]"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          className="mt-2 w-full border border-[#ff7a45] px-4 py-2.5 text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
        >
          Sign in
        </button>
      </form>

      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-[#222222]" />
        <span className="label">or</span>
        <div className="h-px flex-1 bg-[#222222]" />
      </div>

      <form action={signInWithGoogle}>
        <button
          type="submit"
          className="w-full border border-[#2e2e2e] px-4 py-2.5 text-sm text-[#c8c8c8] transition-colors hover:border-[#f5f5f5] hover:text-[#f5f5f5]"
        >
          Continue with Google
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-[#9a9a9a]">
        No account?{' '}
        <Link href="/auth/signup" className="link-muted underline-thin">
          Sign up
        </Link>
      </p>
    </div>
  )
}
