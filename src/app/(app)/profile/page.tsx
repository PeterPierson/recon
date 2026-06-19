import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { updateProfile } from '@/lib/actions/profile'
import {
  weightToDisplay,
  weightUnit,
  type UnitPreference,
} from '@/lib/units'

type ProfileRow = {
  weight_kg?: number | null
  ftp?: number | null
  experience_level?: string | null
  unit_preference?: string | null
  gear_weight_kg?: number | null
  age?: number | null
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profileRaw } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  const profile = profileRaw as ProfileRow | null

  const { error, saved } = await searchParams
  const unitPref: UnitPreference = (profile?.unit_preference as UnitPreference) ?? 'imperial'

  return (
    <div className="max-w-2xl">
      <div className="mb-12">
        <div className="label mb-4">Athlete profile</div>
        <h1 className="display mb-4 text-4xl font-light leading-[1.05] text-[#f5f5f5] md:text-5xl">
          Calibrate the engine.
        </h1>
        <p className="leading-relaxed text-[#c8c8c8]">
          These numbers feed every calculation. Pacing, fueling, time estimates — all of it builds from here.
        </p>
      </div>

      {saved && (
        <div className="mb-6 border border-[#7dd87d]/30 bg-[#7dd87d]/5 px-4 py-3 text-sm text-[#7dd87d]">
          Profile saved.
        </div>
      )}

      {error && (
        <div className="mb-6 border border-[#ff6b6b]/30 bg-[#ff6b6b]/5 px-4 py-3 text-sm text-[#ff6b6b]">
          {decodeURIComponent(error)}
        </div>
      )}

      <form action={updateProfile}>
        <div className="label mb-3">You</div>
        <div className="mb-10 border border-[#222222]">
          <ProfileField
            label="Email"
            value={user.email ?? ''}
            readOnly
            detail="Managed by your sign-in method"
          />
          <ProfileField
            label={`Weight (${weightUnit(unitPref)})`}
            name="weight"
            defaultValue={weightToDisplay(profile?.weight_kg ?? null, unitPref)}
            placeholder={`Your weight in ${weightUnit(unitPref)}`}
            inputMode="decimal"
          />
          <ProfileField
            label={`Gear weight (${weightUnit(unitPref)})`}
            name="gear_weight"
            defaultValue={weightToDisplay(profile?.gear_weight_kg ?? null, unitPref)}
            placeholder="Bike + kit (optional)"
            detail="Replaces discipline default in pacing. Leave blank to use the default."
            inputMode="decimal"
          />
          <ProfileField
            label="Age"
            name="age"
            defaultValue={profile?.age?.toString() ?? ''}
            placeholder="Optional — affects physiology defaults"
            inputMode="numeric"
          />
          <ProfileField
            label="FTP (watts)"
            name="ftp"
            defaultValue={profile?.ftp?.toString() ?? ''}
            placeholder="e.g. 285"
            inputMode="numeric"
          />
          <ExperienceField current={profile?.experience_level ?? ''} />
          <UnitsField current={unitPref} />
        </div>

        <div className="label mb-3">Subscription</div>
        <div className="mb-10 border border-[#222222]">
          <div className="border-b border-[#222222] px-5 py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-28 flex-shrink-0 md:w-32">
                <span className="label">Tier</span>
              </div>
              <div className="flex flex-1 items-center gap-3">
                <span className="mono text-xs text-[#b8b8b8] border border-[#2e2e2e] px-2 py-0.5 uppercase tracking-wider">Free</span>
              </div>
            </div>
            <div className="mt-2 text-xs text-[#9a9a9a] md:ml-[152px]">
              Upgrade for race-day mode, offline access, competitor scout
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            className="border border-[#ff7a45] px-6 py-2.5 min-h-[44px] text-sm font-medium text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
          >
            Save changes
          </button>
        </div>
      </form>

      {/*
        TODO (Phase 7): account deletion + per-race delete UI

        Account deletion belongs here as a dedicated danger-zone section below the form.
        Per-race delete belongs on the race brief page (/races/[id]).

        Account deletion steps (see also 001_initial_schema.sql profiles TODO):
          1. Show confirmation dialog with typed email confirmation ("Type your email to confirm").
          2. Call a server action that:
               a. Lists and deletes all storage objects under gpx-files/{userId}/ via
                  supabase.storage.from('gpx-files').list(userId) → .remove([...paths])
               b. Calls supabase.auth.admin.deleteUser(userId) — cascades through all DB rows.
          3. Sign the user out client-side and redirect to /.
        Per-race delete:
          1. Confirm dialog on the brief page.
          2. Delete storage file gpx-files/{userId}/{raceId}.gpx if it exists.
          3. Delete the races row — cascade handles race_briefs and ai_sources.
          4. Redirect to /dashboard.

        Privacy note: treat account deletion as a first-class feature, not an afterthought.
        Once there are real users this is a GDPR/CCPA expectation. The cascade FKs are already
        in place (Phase 1); the only manual step is storage cleanup.
      */}
    </div>
  )
}

function ProfileField({
  label,
  name,
  value,
  defaultValue,
  placeholder,
  readOnly,
  detail,
  inputMode,
}: {
  label: string
  name?: string
  value?: string
  defaultValue?: string
  placeholder?: string
  readOnly?: boolean
  detail?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}) {
  return (
    <div className="border-b border-[#222222] px-5 py-4 last:border-b-0">
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-28 flex-shrink-0 md:w-32">
          <span className="label">{label}</span>
        </div>
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <input
            name={name}
            value={value}
            defaultValue={defaultValue}
            placeholder={placeholder}
            readOnly={readOnly}
            inputMode={inputMode}
            className="flex-1 min-w-0 bg-transparent text-base text-[#f5f5f5] outline-none placeholder:text-[#6e6e6e] focus:text-[#f5f5f5] read-only:cursor-default read-only:text-[#c8c8c8]"
          />
        </div>
      </div>
      {detail && (
        <div className="mt-2 text-xs text-[#9a9a9a] md:ml-[152px]">{detail}</div>
      )}
    </div>
  )
}

function ExperienceField({ current }: { current: string }) {
  const options = ['Beginner', 'Intermediate', 'Advanced', 'Expert']
  return (
    <div className="border-b border-[#222222] px-5 py-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-28 flex-shrink-0 md:w-32">
          <span className="label">Experience</span>
        </div>
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <select
            name="experience_level"
            defaultValue={current || ''}
            className="flex-1 min-w-0 bg-transparent text-base text-[#f5f5f5] outline-none appearance-none cursor-pointer"
          >
            <option value="" className="bg-[#181818]">Select level</option>
            {options.map((o) => (
              <option key={o} value={o.toLowerCase()} className="bg-[#181818]">
                {o}
              </option>
            ))}
          </select>
          <span className="text-xs text-[#9a9a9a] flex-shrink-0">▾</span>
        </div>
      </div>
    </div>
  )
}

function UnitsField({ current }: { current: UnitPreference }) {
  return (
    <div className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-28 flex-shrink-0 md:w-32">
          <span className="label">Units</span>
        </div>
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <select
            name="unit_preference"
            defaultValue={current}
            className="flex-1 min-w-0 bg-transparent text-base text-[#f5f5f5] outline-none appearance-none cursor-pointer"
          >
            <option value="imperial" className="bg-[#181818]">Imperial (mi · ft · lbs · °F)</option>
            <option value="metric" className="bg-[#181818]">Metric (km · m · kg · °C)</option>
          </select>
          <span className="text-xs text-[#9a9a9a] flex-shrink-0">▾</span>
        </div>
      </div>
    </div>
  )
}
