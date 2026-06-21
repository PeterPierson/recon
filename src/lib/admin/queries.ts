import 'server-only'
import { requireAdmin } from './guard'
import { getAdminClient } from './supabase'
import { getAiCostData, type AiCostData } from './ai-cost'

export type RecentSignup = { id: string; email?: string; created_at: string }
export type RecentRace = { name: string; race_date: string | null; created_at: string }
export type DayCount = { date: string; count: number }

export interface AdminData {
  counts: { totalUsers: number; totalRaces: number; totalBriefs: number; urlImports: number }
  discipline: { mtb: number; gravel: number }
  status: { active: number; archived: number }
  recentSignups: RecentSignup[]
  recentRaces: RecentRace[]
  signupsPerDay: DayCount[]
  racesPerDay: DayCount[]
  aiCost: AiCostData
}

export type { AiCostData }

function aggregateByDay(dates: string[], days = 30): DayCount[] {
  const now = new Date()
  const result: DayCount[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    result.push({
      date: dateStr,
      count: dates.filter((date) => date.startsWith(dateStr)).length,
    })
  }
  return result
}

export async function getAdminData(): Promise<AdminData> {
  await requireAdmin()
  const supabase = getAdminClient()

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const [racesCountResult, briefsCountResult, urlImportsResult, allRacesResult, recentRacesResult, aiCost] =
    await Promise.all([
      supabase.from('races').select('*', { count: 'exact', head: true }),
      supabase.from('race_briefs').select('*', { count: 'exact', head: true }),
      supabase
        .from('races')
        .select('*', { count: 'exact', head: true })
        .eq('manual_entry', false),
      supabase.from('races').select('discipline, status, created_at'),
      supabase
        .from('races')
        .select('name, race_date, created_at')
        .order('created_at', { ascending: false })
        .limit(20),
      getAiCostData(30),
    ])

  const { data: usersData } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const allUsers = usersData?.users ?? []

  const allRaces = allRacesResult.data ?? []
  const disciplineCount = { mtb: 0, gravel: 0 }
  const statusCount = { active: 0, archived: 0 }
  for (const r of allRaces) {
    if (r.discipline === 'mtb') disciplineCount.mtb++
    else if (r.discipline === 'gravel') disciplineCount.gravel++
    if (r.status === 'active') statusCount.active++
    else if (r.status === 'archived') statusCount.archived++
  }

  const sortedUsers = [...allUsers].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const signupDates = allUsers
    .filter((u) => new Date(u.created_at) >= thirtyDaysAgo)
    .map((u) => u.created_at)
  const raceDates = allRaces
    .filter((r) => new Date(r.created_at) >= thirtyDaysAgo)
    .map((r) => r.created_at)

  return {
    counts: {
      totalUsers: allUsers.length,
      totalRaces: racesCountResult.count ?? 0,
      totalBriefs: briefsCountResult.count ?? 0,
      urlImports: urlImportsResult.count ?? 0,
    },
    discipline: disciplineCount,
    status: statusCount,
    recentSignups: sortedUsers.slice(0, 20).map((u) => ({
      id: u.id,
      email: u.email,
      created_at: u.created_at,
    })),
    recentRaces: (recentRacesResult.data ?? []) as RecentRace[],
    signupsPerDay: aggregateByDay(signupDates),
    racesPerDay: aggregateByDay(raceDates),
    aiCost,
  }
}
