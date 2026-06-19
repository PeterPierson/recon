import Link from 'next/link'
import { signUpWithEmail, signInWithGoogle } from '@/lib/actions/auth'

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams

  return (
    <div className="mx-auto max-w-sm py-8">
      <div className="mb-10">
        <div className="label mb-4">Create account</div>
        <h1 className="display text-3xl font-light text-[#f5f5f5]">Start racing smarter.</h1>
        <p className="mt-3 text-sm text-[#9a9a9a]">
          Free account. No credit card.
        </p>
      </div>

      {error && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <form action={signUpWithEmail} className="space-y-4">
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
            autoComplete="new-password"
            minLength={6}
            className="h-9 w-full border border-[#222222] bg-transparent px-3 py-2 text-sm text-[#f5f5f5] outline-none transition-colors placeholder:text-[#6e6e6e] focus:border-[#ff7a45]"
            placeholder="Min 6 characters"
          />
        </div>

        <button
          type="submit"
          className="mt-2 w-full border border-[#ff7a45] px-4 py-2.5 text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
        >
          Create account
        </button>
        <p className="mt-3 text-center text-xs text-[#707070]">
          By creating an account you agree to our{' '}
          <Link href="/terms" className="text-[#9a9a9a] underline underline-offset-4 decoration-[#2e2e2e] hover:text-[#ff7a45] hover:decoration-[#ff7a45] transition-colors">
            Terms
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-[#9a9a9a] underline underline-offset-4 decoration-[#2e2e2e] hover:text-[#ff7a45] hover:decoration-[#ff7a45] transition-colors">
            Privacy Policy
          </Link>.
        </p>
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
        Already have an account?{' '}
        <Link href="/auth/login" className="link-muted underline-thin">
          Sign in
        </Link>
      </p>
    </div>
  )
}
