import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  // In production Vercel terminates TLS at the edge and proxies internally over
  // HTTP, so new URL(request.url).origin can be "http://..." — which causes
  // browsers to drop Secure session cookies on the redirect response.
  // x-forwarded-host always contains the correct public hostname.
  const forwardedHost = request.headers.get('x-forwarded-host')
  const baseUrl =
    process.env.NODE_ENV === 'development'
      ? origin
      : `https://${forwardedHost}`

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Check whether this user has completed onboarding
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_complete')
          .eq('id', user.id)
          .single()
        const done = (profile as { onboarding_complete?: boolean | null } | null)?.onboarding_complete
        return NextResponse.redirect(`${baseUrl}${done ? '/dashboard' : '/onboarding'}`)
      }
      return NextResponse.redirect(`${baseUrl}/onboarding`)
    }
  }

  return NextResponse.redirect(
    `${baseUrl}/auth/login?error=${encodeURIComponent('Could not complete sign-in. Try again.')}`
  )
}
