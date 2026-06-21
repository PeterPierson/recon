import type { GearCallResult } from '@/lib/race-day/gear-call'
import type { BikeOption } from './RaceDaySection'

interface GearCallSectionProps {
  result: GearCallResult
  bike: BikeOption
  wet: boolean
}

export function GearCallSection({ result, bike, wet }: GearCallSectionProps) {
  const { tire_pressure: tp, suspension: susp, missing_inputs } = result

  return (
    <div className="mt-8 space-y-4">
      {/* Sub-header row */}
      <div className="flex flex-wrap items-baseline gap-4">
        <span className="label">Gear call</span>
        <span className="mono text-xs text-[#b8b8b8]">{bike.name}</span>
        <span className="mono text-[10px] text-[#4a4a4a]">
          {result.system_weight_kg} kg system
          {result.bike_weight_kg > 0 && result.rider_weight_kg > 0 && (
            <> · {result.rider_weight_kg} kg rider + {result.bike_weight_kg} kg bike</>
          )}
        </span>
        {wet && (
          <span className="mono text-[9px] uppercase tracking-[0.1em] border border-[#ffb84d]/40 text-[#ffb84d] px-1.5 py-0.5">
            Wet
          </span>
        )}
      </div>

      {/* Missing-input nudge */}
      {missing_inputs.length > 0 && (
        <div className="border border-[#222222] px-5 py-4 space-y-2">
          <div className="label">Incomplete — gear call requires</div>
          <ul className="mt-2 space-y-1">
            {missing_inputs.map((m) => (
              <li key={m} className="mono text-xs text-[#b8b8b8]">→ {m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Tire pressure ─────────────────────────────────────────────────── */}
      {tp && (
        <div>
          {/* Header */}
          <div className="border border-[#222222] border-b-0">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#121212]">
              <span className="label">Tire pressure</span>
              <div className="flex items-center gap-3">
                {tp.surface_adjusted && (
                  <span className="mono text-[9px] text-[#ffb84d]">Wet ×0.90</span>
                )}
                <span className="mono text-[9px] text-[#4a4a4a]">tubeless</span>
              </div>
            </div>
          </div>

          {/* Column headers */}
          <div className="border border-[#222222] border-b-0">
            <div className="grid grid-cols-[80px_1fr_1fr] gap-4 px-5 py-3 bg-[#121212] border-b border-[#222222]">
              <div />
              <div className="label">Front</div>
              <div className="label">Rear</div>
            </div>

            {/* Low */}
            <div className="grid grid-cols-[80px_1fr_1fr] gap-4 px-5 py-4 border-b border-[#222222]">
              <div className="label self-center">Low</div>
              <div className="mono text-sm text-[#707070] tabular-nums">{tp.front.low} <span className="text-[10px]">psi</span></div>
              <div className="mono text-sm text-[#707070] tabular-nums">{tp.rear.low} <span className="text-[10px]">psi</span></div>
            </div>

            {/* Target */}
            <div className="grid grid-cols-[80px_1fr_1fr] gap-4 px-5 py-4 border-b border-[#222222] bg-[rgba(255,122,69,0.04)]">
              <div className="label self-center">Target</div>
              <div className="mono text-lg text-[#ff7a45] tabular-nums font-medium">
                {tp.front.center} <span className="text-xs font-normal text-[#ff7a45]/60">psi</span>
              </div>
              <div className="mono text-lg text-[#ff7a45] tabular-nums font-medium">
                {tp.rear.center} <span className="text-xs font-normal text-[#ff7a45]/60">psi</span>
              </div>
            </div>

            {/* High */}
            <div className="grid grid-cols-[80px_1fr_1fr] gap-4 px-5 py-4">
              <div className="label self-center">High</div>
              <div className="mono text-sm text-[#707070] tabular-nums">{tp.front.high} <span className="text-[10px]">psi</span></div>
              <div className="mono text-sm text-[#707070] tabular-nums">{tp.rear.high} <span className="text-[10px]">psi</span></div>
            </div>
          </div>

          {/* Source + hedge */}
          <div className="border border-[#222222] border-t-0 px-5 py-4 space-y-1.5">
            <p className="mono text-[10.5px] text-[#707070]">
              Starting point for a pre-ride test — adjust ±2 psi for terrain and confidence.
              Too-high or too-low pressure have real consequences; verify on the ground before you race.
            </p>
            <p className="mono text-[10.5px] text-[#4a4a4a]">
              <span className="text-[#ff7a45]">↳ </span>
              {tp.model_source}
            </p>
          </div>
        </div>
      )}

      {/* ── Suspension sag ────────────────────────────────────────────────── */}
      {susp && (
        <div>
          {/* Header */}
          <div className="border border-[#222222] border-b-0">
            <div className="px-5 py-3.5 bg-[#121212]">
              <span className="label">Suspension sag</span>
            </div>
          </div>

          <div className="border border-[#222222]">
            {/* Fork */}
            <div className={`flex items-center justify-between gap-4 px-5 py-4 ${!susp.is_hardtail ? 'border-b border-[#222222]' : ''}`}>
              <div>
                <div className="label">Fork sag target</div>
                {susp.fork_model && (
                  <div className="mono text-[10px] text-[#4a4a4a] mt-0.5">{susp.fork_model}</div>
                )}
              </div>
              <div className="mono text-lg text-[#ff7a45] tabular-nums font-medium whitespace-nowrap">
                {susp.fork_sag_pct_low}–{susp.fork_sag_pct_high}
                <span className="text-xs font-normal text-[#707070] ml-1">% of travel</span>
              </div>
            </div>

            {/* Rear shock */}
            {!susp.is_hardtail && susp.rear_sag_pct_low !== null && (
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <div className="label">Rear shock sag target</div>
                  {susp.shock_model && (
                    <div className="mono text-[10px] text-[#4a4a4a] mt-0.5">{susp.shock_model}</div>
                  )}
                </div>
                <div className="mono text-lg text-[#ff7a45] tabular-nums font-medium whitespace-nowrap">
                  {susp.rear_sag_pct_low}–{susp.rear_sag_pct_high}
                  <span className="text-xs font-normal text-[#707070] ml-1">% of travel</span>
                </div>
              </div>
            )}

            {susp.is_hardtail && (
              <div className="px-5 py-3">
                <span className="mono text-[10.5px] text-[#4a4a4a]">Hardtail — no rear shock.</span>
              </div>
            )}
          </div>

          {/* O-ring method + manufacturer defer */}
          <div className="border border-[#222222] border-t-0 px-5 py-4 space-y-1.5">
            <p className="mono text-[10.5px] text-[#b8b8b8]">
              O-ring method: push the fork all the way down, mark the O-ring at the stanchion.
              Stand on the bike with full race gear. Air up until the O-ring settles at{' '}
              {susp.fork_sag_pct_low}–{susp.fork_sag_pct_high}% of total travel from the top.
            </p>
            <p className="mono text-[10.5px] text-[#707070]">
              <span className="text-[#ff7a45]">↳ </span>
              Air pressure to achieve this sag varies by model — consult the{' '}
              {susp.fork_model ? `${susp.fork_model} ` : ''}manufacturer&apos;s chart for your
              weight. Recon does not fabricate model-specific pressure curves.
            </p>
          </div>
        </div>
      )}

      {/* Gravel — no suspension */}
      {bike.type === 'gravel' && !susp && tp && (
        <p className="mono text-[10.5px] text-[#4a4a4a]">
          Gravel setup — no suspension sag calculation.
        </p>
      )}
    </div>
  )
}
