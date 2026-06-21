import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { displayPressure } from '@/lib/units'

type BikeRow = {
  id: string
  name: string
  type: 'mtb' | 'gravel'
  fork_model: string | null
  shock_model: string | null
  tire_size_front: string | null
  tire_size_rear: string | null
  tire_pressure_front_kpa: number | null
  tire_pressure_rear_kpa: number | null
  created_at: string
}

export default async function GaragePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // bikes is not in database.types.ts yet (added in migration 005 — regenerate after applying)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: bikes } = await (supabase as any).from('bikes')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false }) as { data: BikeRow[] | null }

  const { saved, deleted } = await searchParams
  const bikeList = bikes ?? []

  return (
    <div>
      <div className="mb-10 flex items-start justify-between">
        <div>
          <div className="label mb-1">Gear garage</div>
          <h1
            style={{
              fontFamily: "'Inter Tight', sans-serif",
              fontWeight: 300,
              fontSize: '32px',
              color: '#f5f5f5',
              lineHeight: 1.1,
            }}
          >
            Your bikes.
          </h1>
        </div>
        <Link
          href="/garage/new"
          className="mono text-xs border border-[#2e2e2e] px-3 py-2 text-[#b8b8b8] hover:border-[#ff7a45] hover:text-[#ff7a45] transition-colors"
        >
          + Add bike
        </Link>
      </div>

      {saved && (
        <div className="mb-6 border border-[#7dd87d]/30 bg-[#7dd87d]/5 px-4 py-3 text-sm text-[#7dd87d]">
          Bike saved.
        </div>
      )}
      {deleted && (
        <div className="mb-6 border border-[#707070]/30 bg-[#707070]/5 px-4 py-3 text-sm text-[#707070]">
          Bike removed.
        </div>
      )}

      {bikeList.length === 0 ? (
        <div className="border border-[#222222] px-6 py-12 text-center">
          <div className="label mb-3">No bikes yet</div>
          <p className="text-sm text-[#707070] mb-6">
            Add your bikes here. Race-Day Mode uses this data to calculate tire pressure and suspension settings.
          </p>
          <Link
            href="/garage/new"
            className="text-sm text-[#707070] underline decoration-[#4a4a4a] hover:text-[#b8b8b8]"
          >
            Add your first bike →
          </Link>
        </div>
      ) : (
        <div className="border border-[#222222]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#222222]">
                {['Name', 'Type', 'Fork', 'Front', 'Rear', ''].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-2.5 text-left"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '10.5px',
                      color: '#4a4a4a',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      fontWeight: 400,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bikeList.map((bike) => (
                <tr key={bike.id} className="border-b border-[#1a1a1a] last:border-0 hover:bg-[#111111]">
                  <td className="px-4 py-3 text-sm text-[#f5f5f5]">{bike.name}</td>
                  <td
                    className="px-4 py-3"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '10.5px',
                      color: '#707070',
                      textTransform: 'uppercase',
                    }}
                  >
                    {bike.type}
                  </td>
                  <td className="px-4 py-3 text-sm text-[#707070]">
                    {bike.fork_model ?? <span className="text-[#3a3a3a]">—</span>}
                  </td>
                  <td
                    className="px-4 py-3"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      color: '#b8b8b8',
                    }}
                  >
                    <div>{bike.tire_size_front ?? <span style={{ color: '#3a3a3a' }}>—</span>}</div>
                    {bike.tire_pressure_front_kpa && (
                      <div style={{ color: '#ff7a45', fontSize: '10.5px' }}>
                        {displayPressure(bike.tire_pressure_front_kpa)}
                      </div>
                    )}
                  </td>
                  <td
                    className="px-4 py-3"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      color: '#b8b8b8',
                    }}
                  >
                    <div>{bike.tire_size_rear ?? <span style={{ color: '#3a3a3a' }}>—</span>}</div>
                    {bike.tire_pressure_rear_kpa && (
                      <div style={{ color: '#ff7a45', fontSize: '10.5px' }}>
                        {displayPressure(bike.tire_pressure_rear_kpa)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/garage/${bike.id}/edit`}
                      className="mono text-xs text-[#4a4a4a] hover:text-[#b8b8b8] transition-colors"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
