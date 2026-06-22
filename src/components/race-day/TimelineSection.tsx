import type { TimelineItem } from '@/lib/race-day/timeline'
import { formatOffset } from '@/lib/race-day/timeline'

interface TimelineSectionProps {
  items: TimelineItem[]
  hasStartTime: boolean
}

export function TimelineSection({ items, hasStartTime }: TimelineSectionProps) {
  return (
    <div className="mt-8 space-y-0">
      {/* Sub-header */}
      <div className="flex flex-wrap items-baseline gap-4 mb-4">
        <span className="label">Pre-race timeline</span>
        {!hasStartTime && (
          <span className="mono text-[10px] text-[#4a4a4a]">
            Set race start time above for absolute times
          </span>
        )}
      </div>

      {/* Timeline rows */}
      <div className="border border-[#222222] border-b-0">
        {/* Column headers */}
        <div className={`grid px-5 py-3 bg-[#121212] border-b border-[#222222] ${hasStartTime ? 'grid-cols-[100px_120px_1fr]' : 'grid-cols-[100px_1fr]'} gap-4`}>
          <div className="label">Offset</div>
          {hasStartTime && <div className="label">Time</div>}
          <div className="label">Event</div>
        </div>

        {items.map((item, i) => {
          const isRaceStart = item.offset_min === 0
          return (
            <div
              key={i}
              className={`px-5 py-4 border-b border-[#222222] ${hasStartTime ? 'grid grid-cols-[100px_120px_1fr]' : 'grid grid-cols-[100px_1fr]'} gap-4 ${isRaceStart ? 'bg-[rgba(255,122,69,0.04)]' : ''}`}
            >
              <div className={`mono text-sm tabular-nums self-center font-medium ${isRaceStart ? 'text-[#ff7a45]' : 'text-[#707070]'}`}>
                {formatOffset(item.offset_min)}
              </div>
              {hasStartTime && (
                <div className={`mono text-sm tabular-nums self-center ${isRaceStart ? 'text-[#ff7a45] font-medium' : 'text-[#b8b8b8]'}`}>
                  {item.absolute_time ?? '—'}
                </div>
              )}
              <div className="self-center">
                <div className={`text-sm ${isRaceStart ? 'text-[#ff7a45] font-medium' : 'text-[#f5f5f5]'}`}>
                  {item.label}
                </div>
                {item.note && (
                  <div className="mono text-[10.5px] text-[#4a4a4a] mt-0.5 leading-relaxed">
                    {item.note}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Source note */}
      <div className="border border-[#222222] border-t-0 px-5 py-4">
        <p className="mono text-[10.5px] text-[#707070]">
          Standard sports-science pre-race offsets. Adjust breakfast timing if you prefer a longer digestion window.
        </p>
        <p className="mono text-[10.5px] text-[#4a4a4a] mt-1.5">
          <span className="text-[#ff7a45]">↳ </span>
          Offsets based on discipline — ultra/marathon wake at T−3:30, XC/gravel at T−3:00
        </p>
      </div>
    </div>
  )
}
