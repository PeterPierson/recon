'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { DayCount } from '@/lib/admin/queries'

function AdminBarChart({ data, sectionNum, title }: { data: DayCount[]; sectionNum: string; title: string }) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        <span className="label">{sectionNum}</span>
        <span className="label">{title}</span>
      </div>
      <div className="border border-[#222222]">
        <div className="p-5">
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
              <CartesianGrid stroke="#1a1a1a" strokeDasharray="none" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(v: string) => v.slice(5)}
                tick={{
                  fill: '#707070',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10,
                }}
                axisLine={{ stroke: '#2e2e2e' }}
                tickLine={false}
                interval={6}
              />
              <YAxis
                allowDecimals={false}
                tick={{
                  fill: '#707070',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: '#181818',
                  border: '1px solid #222222',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11,
                  color: '#f5f5f5',
                }}
                labelStyle={{ color: '#707070', marginBottom: 2 }}
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              />
              <Bar
                dataKey="count"
                fill="#ff7a45"
                isAnimationActive={false}
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  )
}

export function AdminCharts({
  signupsPerDay,
  racesPerDay,
}: {
  signupsPerDay: DayCount[]
  racesPerDay: DayCount[]
}) {
  return (
    <>
      <AdminBarChart data={signupsPerDay} sectionNum="02" title="Signups — last 30 days" />
      <AdminBarChart data={racesPerDay} sectionNum="03" title="Races created — last 30 days" />
    </>
  )
}
