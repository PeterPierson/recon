'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { completeOnboarding } from '@/lib/actions/onboarding'
import type { UnitPreference } from '@/lib/units'

const TOTAL_STEPS = 3

interface Props {
  defaultUnitPref: UnitPreference
}

export function OnboardingFlow({ defaultUnitPref }: Props) {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Collected values across steps
  const [unitPref, setUnitPref] = useState<UnitPreference>(defaultUnitPref)
  const [weight, setWeight] = useState('')
  const [ftp, setFtp] = useState('')
  const [experience, setExperience] = useState('')
  const [age, setAge] = useState('')
  const [gearWeight, setGearWeight] = useState('')

  const distUnit = unitPref === 'imperial' ? 'mi' : 'km'
  const weightUnit = unitPref === 'imperial' ? 'lbs' : 'kg'

  function submit(skipRemaining = false) {
    setError(null)
    startTransition(async () => {
      const fd = new FormData()
      fd.set('unit_preference', unitPref)
      fd.set('weight', weight)
      fd.set('ftp', ftp)
      fd.set('experience_level', experience)
      fd.set('age', age)
      fd.set('gear_weight', skipRemaining ? '' : gearWeight)

      const result = await completeOnboarding(fd)
      if (result.error) {
        setError(result.error)
      } else {
        router.push('/dashboard')
      }
    })
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0a0a0a' }}>
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Step indicator */}
          <div className="flex items-center gap-3 mb-10">
            <span className="mono text-[10px] text-[#ff7a45]">SETUP</span>
            <div className="flex gap-1.5 flex-1">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className="h-px flex-1"
                  style={{ background: s <= step ? '#ff7a45' : '#2e2e2e' }}
                />
              ))}
            </div>
            <span className="mono text-[10px] text-[#707070]">
              {String(step).padStart(2, '0')}/{String(TOTAL_STEPS).padStart(2, '0')}
            </span>
          </div>

          {/* Step 1: Unit preference */}
          {step === 1 && (
            <div>
              <p className="mono text-xs text-[#707070] mb-3 uppercase tracking-[0.1em]">Step 01</p>
              <h1 className="display text-3xl font-light text-[#f5f5f5] mb-2 leading-tight">
                How should we show distances and weights?
              </h1>
              <p className="text-sm text-[#707070] mb-8">
                You can change this any time in your profile.
              </p>

              <div className="space-y-3 mb-10">
                {(['imperial', 'metric'] as const).map((pref) => (
                  <button
                    key={pref}
                    onClick={() => setUnitPref(pref)}
                    className="w-full border px-5 py-4 text-left transition-colors"
                    style={{
                      borderColor: unitPref === pref ? '#ff7a45' : '#222222',
                      background: unitPref === pref ? 'rgba(255,122,69,0.06)' : 'transparent',
                    }}
                  >
                    <div className="mono text-sm text-[#f5f5f5] mb-0.5">
                      {pref === 'imperial' ? 'Imperial' : 'Metric'}
                    </div>
                    <div className="mono text-xs text-[#707070]">
                      {pref === 'imperial' ? 'mi · ft · lbs · °F' : 'km · m · kg · °C'}
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => setStep(2)}
                className="w-full border border-[#ff7a45] py-3 mono text-sm text-[#ff7a45] hover:bg-[rgba(255,122,69,0.08)] transition-colors"
              >
                Continue →
              </button>
            </div>
          )}

          {/* Step 2: Baseline rider data */}
          {step === 2 && (
            <div>
              <p className="mono text-xs text-[#707070] mb-3 uppercase tracking-[0.1em]">Step 02</p>
              <h1 className="display text-3xl font-light text-[#f5f5f5] mb-2 leading-tight">
                Your baseline.
              </h1>
              <p className="text-sm text-[#707070] mb-8">
                All fields optional — fill in what you know. These unlock pacing and fueling.
              </p>

              <div className="border border-[#222222] mb-6">
                <OnboardingField
                  label={`Weight (${weightUnit})`}
                  value={weight}
                  onChange={setWeight}
                  placeholder={`e.g. ${unitPref === 'imperial' ? '165' : '75'}`}
                  inputMode="decimal"
                  hint="Enables fueling plan"
                />
                <OnboardingField
                  label="FTP (watts)"
                  value={ftp}
                  onChange={setFtp}
                  placeholder="e.g. 280"
                  inputMode="numeric"
                  hint="Tightens pacing estimate significantly"
                />
                <OnboardingField
                  label="Age"
                  value={age}
                  onChange={setAge}
                  placeholder="e.g. 34"
                  inputMode="numeric"
                  hint="Subtle physiology adjustment"
                />
                <ExperienceSelect value={experience} onChange={setExperience} />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 border border-[#ff7a45] py-3 mono text-sm text-[#ff7a45] hover:bg-[rgba(255,122,69,0.08)] transition-colors"
                >
                  Continue →
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="mono text-xs text-[#4a4a4a] hover:text-[#707070] transition-colors px-4"
                >
                  Skip
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Gear weight */}
          {step === 3 && (
            <div>
              <p className="mono text-xs text-[#707070] mb-3 uppercase tracking-[0.1em]">Step 03</p>
              <h1 className="display text-3xl font-light text-[#f5f5f5] mb-2 leading-tight">
                Your gear.
              </h1>
              <p className="text-sm text-[#707070] mb-8">
                Optional. When set, the pacing engine uses your actual bike and kit weight instead of a discipline default.
              </p>

              <div className="border border-[#222222] mb-6">
                <OnboardingField
                  label={`Bike + kit (${weightUnit})`}
                  value={gearWeight}
                  onChange={setGearWeight}
                  placeholder={`e.g. ${unitPref === 'imperial' ? '22' : '10'}`}
                  inputMode="decimal"
                  hint="Improves pacing accuracy on hilly courses"
                  last
                />
              </div>

              {error && (
                <div className="mb-4 border border-[#ff6b6b]/40 p-3">
                  <p className="mono text-xs text-[#ff6b6b]">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => submit(false)}
                  disabled={isPending}
                  className="flex-1 border border-[#ff7a45] py-3 mono text-sm text-[#ff7a45] hover:bg-[rgba(255,122,69,0.08)] transition-colors disabled:opacity-40"
                >
                  {isPending ? 'Saving…' : 'Go to dashboard →'}
                </button>
                <button
                  onClick={() => submit(true)}
                  disabled={isPending}
                  className="mono text-xs text-[#4a4a4a] hover:text-[#707070] transition-colors px-4 disabled:opacity-40"
                >
                  Skip
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="px-6 py-4 border-t border-[#181818]">
        <span className="mono text-[10px] text-[#4a4a4a]">
          RECON · You can edit any of this later in your profile.
        </span>
      </footer>
    </div>
  )
}

function OnboardingField({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
  hint,
  last,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  hint?: string
  last?: boolean
}) {
  return (
    <div className={`px-5 py-4 ${!last ? 'border-b border-[#222222]' : ''}`}>
      <div className="flex items-center gap-4">
        <div className="w-32 flex-shrink-0">
          <span className="label">{label}</span>
        </div>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          inputMode={inputMode}
          className="flex-1 bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#4a4a4a] min-h-[44px]"
        />
      </div>
      {hint && (
        <div className="mono text-[10px] text-[#4a4a4a] mt-1 ml-36">{hint}</div>
      )}
    </div>
  )
}

function ExperienceSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = ['Beginner', 'Intermediate', 'Advanced', 'Expert']
  return (
    <div className="px-5 py-4">
      <div className="flex items-center gap-4">
        <div className="w-32 flex-shrink-0">
          <span className="label">Experience</span>
        </div>
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 bg-transparent text-base text-[#f5f5f5] outline-none appearance-none cursor-pointer min-h-[44px]"
          >
            <option value="" className="bg-[#181818]">Select level (optional)</option>
            {options.map((o) => (
              <option key={o} value={o.toLowerCase()} className="bg-[#181818]">
                {o}
              </option>
            ))}
          </select>
          <span className="text-xs text-[#9a9a9a] flex-shrink-0">▾</span>
        </div>
      </div>
      <div className="mono text-[10px] text-[#4a4a4a] mt-1 ml-36">
        Used when no FTP is set
      </div>
    </div>
  )
}
