import 'server-only'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function requireAdmin() {
  const supabase = await createClient()
  // getUser() verifies the JWT with Supabase — not getSession(), which only reads the cookie
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const ids = (process.env.ADMIN_USER_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!user || !ids.includes(user.id)) notFound()
  return user
}
