import { requireAdmin } from '@/lib/admin/guard'
import { getAdminData } from '@/lib/admin/queries'
import { AdminCharts } from './AdminCharts'

export const dynamic = 'force-dynamic'

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="px-6 py-5">
      <div className="label mb-2">{label}</div>
      <div
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontFeatureSettings: "'tnum' 1, 'zero' 1",
          fontSize: '28px',
          fontWeight: 500,
          color: '#f5f5f5',
          lineHeight: 1,
        }}
      >
        {value.toLocaleString()}
      </div>
    </div>
  )
}

export default async function AdminPage() {
  await requireAdmin()
  const data = await getAdminData()

  const now = new Date()
  const refCode = `ADM-${now.toISOString().split('T')[0].replace(/-/g, '')}`
  const timestamp = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC'

  return (
    <div>
      {/* Page header */}
      <div className="flex items-start justify-between mb-10">
        <div>
          <div className="label mb-1">Admin</div>
          <h1
            style={{
              fontFamily: "'Inter Tight', sans-serif",
              fontWeight: 300,
              fontSize: '32px',
              color: '#f5f5f5',
              lineHeight: 1.1,
            }}
          >
            Dashboard
          </h1>
        </div>
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '10.5px',
            color: '#4a4a4a',
            textAlign: 'right',
            lineHeight: 1.6,
          }}
        >
          <div>{refCode}</div>
          <div>{timestamp}</div>
        </div>
      </div>

      <div className="space-y-10">
        {/* 01 OVERVIEW */}
        <section>
          <div className="flex items-center gap-3 mb-4">
            <span className="label">01</span>
            <span className="label">Overview</span>
          </div>
          <div className="border border-[#222222]">
            <div className="grid grid-cols-2 md:grid-cols-4 border-b border-[#222222] divide-x divide-[#222222]">
              <StatCell label="Users" value={data.counts.totalUsers} />
              <StatCell label="Races" value={data.counts.totalRaces} />
              <StatCell label="Briefs" value={data.counts.totalBriefs} />
              <StatCell label="URL imports" value={data.counts.urlImports} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-[#222222]">
              <StatCell label="MTB" value={data.discipline.mtb} />
              <StatCell label="Gravel" value={data.discipline.gravel} />
              <StatCell label="Active" value={data.status.active} />
              <StatCell label="Archived" value={data.status.archived} />
            </div>
          </div>
        </section>

        {/* 02 + 03 Charts (client component) */}
        <AdminCharts signupsPerDay={data.signupsPerDay} racesPerDay={data.racesPerDay} />

        {/* 04 RECENT ACTIVITY */}
        <section>
          <div className="flex items-center gap-3 mb-4">
            <span className="label">04</span>
            <span className="label">Recent activity</span>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Recent signups */}
            <div className="border border-[#222222]">
              <div className="border-b border-[#222222] px-4 py-2.5">
                <span className="label">Signups</span>
              </div>
              <table className="w-full">
                <tbody>
                  {data.recentSignups.map((u) => (
                    <tr key={u.id} className="border-b border-[#1a1a1a] last:border-0">
                      <td
                        className="px-4 py-2 text-sm truncate max-w-0"
                        style={{ color: '#b8b8b8', width: '70%' }}
                      >
                        {u.email ?? '—'}
                      </td>
                      <td
                        className="px-4 py-2 text-right whitespace-nowrap"
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '10.5px',
                          color: '#707070',
                        }}
                      >
                        {new Date(u.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                    </tr>
                  ))}
                  {data.recentSignups.length === 0 && (
                    <tr>
                      <td className="px-4 py-4 label text-center" colSpan={2}>
                        No signups yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Recent races */}
            <div className="border border-[#222222]">
              <div className="border-b border-[#222222] px-4 py-2.5">
                <span className="label">Races created</span>
              </div>
              <table className="w-full">
                <tbody>
                  {data.recentRaces.map((r, i) => (
                    <tr key={i} className="border-b border-[#1a1a1a] last:border-0">
                      <td
                        className="px-4 py-2 text-sm truncate max-w-0"
                        style={{ color: '#b8b8b8', width: '70%' }}
                      >
                        {r.name}
                      </td>
                      <td
                        className="px-4 py-2 text-right whitespace-nowrap"
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '10.5px',
                          color: '#707070',
                        }}
                      >
                        {new Date(r.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                    </tr>
                  ))}
                  {data.recentRaces.length === 0 && (
                    <tr>
                      <td className="px-4 py-4 label text-center" colSpan={2}>
                        No races yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
