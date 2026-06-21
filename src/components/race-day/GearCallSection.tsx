import type { GearCallResult } from '@/lib/race-day/gear-call'
import type { BikeOption } from './RaceDaySection'

interface GearCallSectionProps {
  result: GearCallResult
  bike: BikeOption
  wet: boolean
}

export function GearCallSection({ result, bike, wet }: GearCallSectionProps) {
  const { tire_pressure: tp, suspension: susp, missing_inputs } = result

  const kgToLbs = (kg: number) => (kg * 2.20462).toFixed(1)

  return (
    <div className="mt-6 border-t border-[#222222] pt-6 space-y-8">
      {/* Sub-header */}
      <div className="flex items-baseline gap-4">
        <span className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070]">Gear call</span>
        <span className="text-sm text-[#b8b8b8]">{bike.name}</span>
        <span className="mono text-[10px] text-[#4a4a4a]">
          {result.system_weight_kg} kg system ({kgToLbs(result.system_weight_kg)} lb)
        </span>
        {wet && (
          <span className="mono text-[10px] text-[#ffb84d] border border-[#ffb84d]/40 px-1.5 py-0.5">
            Wet
          </span>
        )}
      </div>

      {/* Missing-input nudge */}
      {missing_inputs.length > 0 && (
        <div className="border border-[#2e2e2e] p-4 space-y-1">
          <p className="mono text-[10px] text-[#707070] uppercase tracking-[0.08em]">
            Incomplete — add to unlock full gear call
          </p>
          <ul className="space-y-0.5 mt-2">
            {missing_inputs.map((m) => (
              <li key={m} className="mono text-xs text-[#b8b8b8]">→ {m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Tire pressure */}
      {tp ? (
        <div>
          <div className="mb-3 flex items-center gap-3">
            <span className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070]">
              Tire pressure
            </span>
            {tp.surface_adjusted && (
              <span className="mono text-[9px] text-[#ffb84d]">Wet −10%</span>
            )}
          </div>

          {/* Pressure table */}
          <div className="font-mono text-sm">
            {/* Header row */}
            <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-6 pb-2 border-b border-[#222222]">
              <div />
              <div className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070]">Front</div>
              <div className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070]">Rear</div>
            </div>

            {/* Low */}
            <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-6 py-2 border-b border-[#1a1a1a]">
              <div className="mono text-[10px] text-[#4a4a4a] self-center">Low</div>
              <div className="text-[#707070] tabular-nums">{tp.front.low} <span className="text-[10px] text-[#4a4a4a]">psi</span></div>
              <div className="text-[#707070] tabular-nums">{tp.rear.low} <span className="text-[10px] text-[#4a4a4a]">psi</span></div>
            </div>

            {/* Target (center) */}
            <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-6 py-2.5 border-b border-[#1a1a1a] bg-[#0e0e0e]">
              <div className="mono text-[10px] text-[#707070] self-center">Target</div>
              <div className="text-[#ff7a45] font-medium tabular-nums">
                {tp.front.center} <span className="text-[11px] text-[#ff7a45]/60">psi</span>
              </div>
              <div className="text-[#ff7a45] font-medium tabular-nums">
                {tp.rear.center} <span className="text-[11px] text-[#ff7a45]/60">psi</span>
              </div>
            </div>

            {/* High */}
            <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-6 py-2 border-b border-[#222222]">
              <div className="mono text-[10px] text-[#4a4a4a] self-center">High</div>
              <div className="text-[#707070] tabular-nums">{tp.front.high} <span className="text-[10px] text-[#4a4a4a]">psi</span></div>
              <div className="text-[#707070] tabular-nums">{tp.rear.high} <span className="text-[10px] text-[#4a4a4a]">psi</span></div>
            </div>
          </div>

          {/* Hedging copy */}
          <div className="mt-3 space-y-1">
            <p className="mono text-[10px] text-[#707070]">
              Starting point for a pre-ride test, not race-day gospel. Adjust ±2 psi for terrain
              confidence. Too-high or too-low pressure have real consequences — verify on the ground.
            </p>
            <p className="mono text-[10px] text-[#4a4a4a]">
              ↳ {tp.model_source}
            </p>
          </div>
        </div>
      ) : missing_inputs.some(m => m.includes('tire size')) ? null : null}

      {/* Suspension sag */}
      {susp && (
        <div>
          <div className="mb-3">
            <span className="mono text-[10px] uppercase tracking-[0.1em] text-[#707070]">
              Suspension sag
            </span>
          </div>

          <div className="border border-[#222222] p-4 space-y-4">
            {/* Fork */}
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <div className="mono text-[10px] text-[#707070] mb-0.5">Fork sag target</div>
                {susp.fork_model && (
                  <div className="mono text-[10px] text-[#4a4a4a]">{susp.fork_model}</div>
                )}
              </div>
              <div className="mono text-base text-[#ff7a45] tabular-nums">
                {susp.fork_sag_pct_low}–{susp.fork_sag_pct_high}%
                <span className="text-xs text-[#707070] ml-1">of travel</span>
              </div>
            </div>

            {/* Rear shock */}
            {!susp.is_hardtail && susp.rear_sag_pct_low !== null && (
              <div className="flex items-baseline justify-between gap-4 pt-3 border-t border-[#1a1a1a]">
                <div>
                  <div className="mono text-[10px] text-[#707070] mb-0.5">Rear shock sag target</div>
                  {susp.shock_model && (
                    <div className="mono text-[10px] text-[#4a4a4a]">{susp.shock_model}</div>
                  )}
                </div>
                <div className="mono text-base text-[#ff7a45] tabular-nums">
                  {susp.rear_sag_pct_low}–{susp.rear_sag_pct_high}%
                  <span className="text-xs text-[#707070] ml-1">of travel</span>
                </div>
              </div>
            )}

            {susp.is_hardtail && (
              <p className="mono text-[10px] text-[#4a4a4a]">Hardtail — no rear shock.</p>
            )}
          </div>

          {/* O-ring method + manufacturer defer */}
          <div className="mt-3 space-y-1">
            <p className="mono text-[10px] text-[#b8b8b8]">
              O-ring method: push the fork down fully, mark the O-ring. Load to riding position
              (standing on the bike, full gear). Air up until the O-ring shows{' '}
              {susp.fork_sag_pct_low}–{susp.fork_sag_pct_high}% of total travel from the top.
            </p>
            <p className="mono text-[10px] text-[#707070]">
              Air pressure to achieve this sag varies by model — consult the{' '}
              {susp.fork_model ? `${susp.fork_model} ` : ''}manufacturer&apos;s chart for your weight.
              Recon deliberately does not fabricate model-specific curves.
            </p>
          </div>
        </div>
      )}

      {/* Gravel: no suspension note */}
      {bike.type === 'gravel' && !susp && (
        <p className="mono text-[10px] text-[#4a4a4a]">
          Gravel setup — no suspension sag calculation.
        </p>
      )}
    </div>
  )
}
