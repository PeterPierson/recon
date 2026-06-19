import Link from 'next/link'
import { LandingHeader } from './LandingHeader'
import { InViewSection } from './InViewSection'
import { DynamicElevation } from './DynamicElevation'

const ContourMark = () => (
  <svg viewBox="0 0 512 512" aria-hidden="true" className="h-full w-full">
    <path d="M256 108 C 330 110 404 176 402 252 C 400 332 332 402 256 404 C 178 406 110 334 108 256 C 106 180 182 106 256 108 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.30" strokeWidth="9"/>
    <path d="M256 146 C 318 148 368 200 366 258 C 364 322 314 364 256 366 C 196 368 146 320 144 258 C 142 200 196 144 256 146 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.50" strokeWidth="10"/>
    <path d="M256 184 C 300 186 330 218 328 258 C 326 298 296 326 256 328 C 218 330 186 302 184 262 C 182 222 214 182 256 184 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.80" strokeWidth="11"/>
    <path d="M256 220 C 280 220 296 238 295 258 C 294 282 278 296 256 296 C 234 296 218 280 217 258 C 216 238 232 220 256 220 Z" fill="#ff7a45"/>
  </svg>
)

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]" style={{ color: '#f5f5f5' }}>
      <LandingHeader />

      {/* ── HERO ─────────────────────────────────────────────────────── */}
      <section className="relative flex min-h-[90vh] items-center overflow-hidden">
        {/* Faint contour bg */}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="w-[520px] opacity-[0.05]">
            <ContourMark />
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 py-24 md:px-8">
          <div className="max-w-3xl">
            <div className="label mb-6">Race intelligence · MTB + Gravel</div>
            <h1
              className="display mb-6 text-5xl font-light leading-[1.04] text-[#f5f5f5] md:text-6xl lg:text-7xl"
            >
              Your next race.<br />
              <span className="text-[#ff7a45]">Fully briefed.</span>
            </h1>
            <p className="mb-10 max-w-xl text-[#9a9a9a] text-base leading-relaxed md:text-lg">
              Paste a race link. Get calibrated pacing, fueling, weather, and a checklist.
              Every claim sourced. Nothing invented.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/auth/signup"
                className="mono text-sm border border-[#ff7a45] px-6 py-3 text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
              >
                Get started →
              </Link>
              <Link
                href="/auth/login"
                className="mono text-sm text-[#9a9a9a] transition-colors hover:text-[#f5f5f5]"
              >
                Log in
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom edge divider */}
        <div className="absolute bottom-0 left-0 right-0 border-b border-[#222222]" />
      </section>

      <div className="mx-auto max-w-[1280px] px-6 md:px-8">

        {/* ── 01: NO GUESSING ──────────────────────────────────────────── */}
        <InViewSection className="py-24 md:py-32">
          <div className="label mb-5">01 · No guessing</div>
          <div className="grid gap-16 lg:grid-cols-2 lg:gap-24 lg:items-start">
            <div>
              <h2 className="display mb-6 text-3xl font-light leading-tight text-[#f5f5f5] md:text-4xl">
                Thin data is shown<br />as thin data.
              </h2>
              <p className="mb-4 text-[#9a9a9a] leading-relaxed">
                Most tools fill knowledge gaps with confident-sounding estimates.
                Recon doesn&apos;t. Every AI-generated claim carries a confidence rating.
              </p>
              <p className="text-[#9a9a9a] leading-relaxed">
                High confidence renders. Medium renders with a source badge. Low
                renders nothing. Insufficient data shows a designed empty state —
                not a placeholder, not a guess.
              </p>
              <p className="mt-4 text-[#c8c8c8]">
                You see exactly what is known. Nothing more.
              </p>
            </div>

            {/* Mock claim card */}
            <div className="space-y-3">
              {/* High confidence claim */}
              <div className="border border-[#222222] bg-[#121212] p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="mono text-[10px] border border-[#7dd87d]/50 px-1.5 py-0.5 text-[#7dd87d]">HIGH</span>
                  <span className="label">Course condition</span>
                </div>
                <p className="mb-3 text-[#f5f5f5] text-sm leading-relaxed">
                  The final climb averages 8.4% grade over 2.1 miles. Sand and loose
                  granite dominate the upper third. Three race reports from 2024 cite
                  significant traction loss above 7,200 ft.
                </p>
                <div className="mono text-xs text-[#9a9a9a]">
                  <span className="text-[#ff7a45]">↳ </span>
                  Bikereg race report · Trail Forks segment data · 2024 race journal (3 sources)
                </div>
              </div>

              {/* Medium confidence claim */}
              <div className="border border-[#2e2e2e] bg-[#121212] p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="mono text-[10px] border border-[#ffb84d]/50 px-1.5 py-0.5 text-[#ffb84d]">MEDIUM</span>
                  <span className="label">Field size</span>
                </div>
                <p className="mb-3 text-[#c8c8c8] text-sm leading-relaxed">
                  Approximately 140 — 180 starters in your category based on prior
                  year registrations. Registration is still open.
                </p>
                <div className="mono text-xs text-[#9a9a9a]">
                  <span className="text-[#ff7a45]">↳ </span>
                  Bikereg 2023 results · 2024 pre-reg count (limited data)
                </div>
              </div>

              {/* Insufficient data empty state */}
              <div className="border border-[#1a1a1a] bg-[#0f0f0f] p-5">
                <div className="mb-2 flex items-center gap-3">
                  <span className="mono text-[10px] border border-[#4a4a4a] px-1.5 py-0.5 text-[#4a4a4a]">LOW</span>
                  <span className="label text-[#4a4a4a]">Competitor profiles</span>
                </div>
                <p className="text-[#4a4a4a] text-sm italic">
                  Not enough data to surface findings for this race.
                </p>
              </div>
            </div>
          </div>
        </InViewSection>

        <div className="border-t border-[#222222]" />

        {/* ── 02: HOW IT WORKS ─────────────────────────────────────────── */}
        <section className="py-24 md:py-32">
          <InViewSection>
            <div className="label mb-5">02 · How it works</div>
            <h2 className="display mb-16 text-3xl font-light leading-tight text-[#f5f5f5] md:text-4xl">
              One race in. A full brief out.
            </h2>
          </InViewSection>

          <div className="space-y-0 border border-[#222222]">
            {/* Step 01 */}
            <InViewSection delay={50}>
              <div className="border-b border-[#222222] px-6 py-8 md:grid md:grid-cols-[120px_1fr] md:gap-12 md:px-8">
                <div className="mb-4 flex items-center gap-4 md:mb-0 md:flex-col md:items-start md:gap-2 md:pt-1">
                  <span className="mono text-xs text-[#4a4a4a]">01</span>
                  <span className="label text-[#9a9a9a]">Input</span>
                </div>
                <div>
                  <p className="text-[#c8c8c8] leading-relaxed">
                    Paste a race URL, upload a GPX file, or enter details manually.
                    Recon extracts the course, distance, elevation, and date — or reads
                    them directly from your GPS file.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {['Race URL', 'GPX upload', 'Manual entry'].map((m) => (
                      <span key={m} className="mono text-[10px] border border-[#222222] px-2 py-1 text-[#707070]">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </InViewSection>

            {/* Step 02 — with elevation canvas */}
            <InViewSection delay={100}>
              <div className="border-b border-[#222222] px-6 py-8 md:grid md:grid-cols-[120px_1fr] md:gap-12 md:px-8">
                <div className="mb-4 flex items-center gap-4 md:mb-0 md:flex-col md:items-start md:gap-2 md:pt-1">
                  <span className="mono text-xs text-[#4a4a4a]">02</span>
                  <span className="label text-[#9a9a9a]">Course</span>
                </div>
                <div>
                  <p className="mb-5 text-[#c8c8c8] leading-relaxed">
                    Elevation profile, critical sections, terrain classification. Every
                    data point cited. Recon surfaces the sections that actually determine
                    your race — the climbs where you can make time, the descents where
                    fitness won&apos;t save you.
                  </p>
                  {/* Elevation canvas / fallback */}
                  <div className="h-[200px]">
                    <DynamicElevation />
                  </div>
                </div>
              </div>
            </InViewSection>

            {/* Step 03 */}
            <InViewSection delay={150}>
              <div className="border-b border-[#222222] px-6 py-8 md:grid md:grid-cols-[120px_1fr] md:gap-12 md:px-8">
                <div className="mb-4 flex items-center gap-4 md:mb-0 md:flex-col md:items-start md:gap-2 md:pt-1">
                  <span className="mono text-xs text-[#4a4a4a]">03</span>
                  <span className="label text-[#9a9a9a]">Pacing</span>
                </div>
                <div>
                  <p className="text-[#c8c8c8] leading-relaxed">
                    Power targets per segment, calibrated to your weight and FTP. Math
                    first — no AI where a formula does the job. Pacing plans are
                    deterministic calculations, not suggestions.
                  </p>
                  <div className="mt-5 border border-[#1a1a1a] bg-[#121212]">
                    {[
                      { seg: '0.0 – 4.2 mi', zone: 'Z2', note: 'Conservative start. Hold here.' },
                      { seg: '4.2 – 7.8 mi', zone: 'Z3–4', note: 'The climb. Spikes cost you later.', accent: true },
                      { seg: '7.8 – 13.0 mi', zone: 'Z3', note: 'Rolling. Recover, push false flats.' },
                    ].map(({ seg, zone, note, accent }, i, arr) => (
                      <div
                        key={seg}
                        className={`flex items-center gap-6 px-4 py-3 ${i < arr.length - 1 ? 'border-b border-[#1a1a1a]' : ''} ${accent ? 'bg-[rgba(255,122,69,0.04)]' : ''}`}
                      >
                        <span className="mono text-xs text-[#707070] w-28 flex-shrink-0">{seg}</span>
                        <span className={`mono text-xs font-medium w-10 flex-shrink-0 ${accent ? 'text-[#ff7a45]' : 'text-[#c8c8c8]'}`}>{zone}</span>
                        <span className="text-xs text-[#707070]">{note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </InViewSection>

            {/* Step 04 */}
            <InViewSection delay={200}>
              <div className="border-b border-[#222222] px-6 py-8 md:grid md:grid-cols-[120px_1fr] md:gap-12 md:px-8">
                <div className="mb-4 flex items-center gap-4 md:mb-0 md:flex-col md:items-start md:gap-2 md:pt-1">
                  <span className="mono text-xs text-[#4a4a4a]">04</span>
                  <span className="label text-[#9a9a9a]">Fueling</span>
                </div>
                <div>
                  <p className="text-[#c8c8c8] leading-relaxed">
                    Carbs per hour, sodium, timing. Built from established sports
                    science formulas, adjusted for your race duration, intensity, and
                    conditions. No guesses. Sources cited.
                  </p>
                </div>
              </div>
            </InViewSection>

            {/* Step 05 */}
            <InViewSection delay={250}>
              <div className="px-6 py-8 md:grid md:grid-cols-[120px_1fr] md:gap-12 md:px-8">
                <div className="mb-4 flex items-center gap-4 md:mb-0 md:flex-col md:items-start md:gap-2 md:pt-1">
                  <span className="mono text-xs text-[#4a4a4a]">05</span>
                  <span className="label text-[#9a9a9a]">Brief</span>
                </div>
                <div>
                  <p className="text-[#c8c8c8] leading-relaxed">
                    Live weather with race-day impact analysis. A generated gear and
                    prep checklist. A one-page printable PDF brief — everything you need
                    at the startline, nothing you don&apos;t.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {['Weather', 'Checklist', 'PDF export', 'Offline cache'].map((f) => (
                      <span key={f} className="mono text-[10px] border border-[#222222] px-2 py-1 text-[#707070]">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </InViewSection>
          </div>
        </section>

        <div className="border-t border-[#222222]" />

        {/* ── 03: DISCIPLINES ──────────────────────────────────────────── */}
        <InViewSection className="py-24 md:py-28">
          <div className="label mb-5">03 · Disciplines</div>
          <div className="grid gap-px border border-[#222222] bg-[#222222] sm:grid-cols-2">
            <div className="bg-[#0a0a0a] px-8 py-10">
              <div className="display mb-2 text-2xl font-light text-[#f5f5f5]">MTB</div>
              <div className="mono text-xs text-[#707070]">XC · Marathon · Ultra</div>
            </div>
            <div className="bg-[#0a0a0a] px-8 py-10">
              <div className="display mb-2 text-2xl font-light text-[#f5f5f5]">Gravel</div>
              <div className="mono text-xs text-[#707070]">All distances</div>
            </div>
          </div>
          <p className="mt-5 text-[#707070] text-sm">
            Built for mountain and gravel racing. Not road, not triathlon.
          </p>
        </InViewSection>

        <div className="border-t border-[#222222]" />

        {/* ── 04: CLOSING CTA ──────────────────────────────────────────── */}
        <InViewSection className="py-24 md:py-32">
          <div className="label mb-5">04 · Get started</div>
          <h2 className="display mb-8 text-3xl font-light leading-tight text-[#f5f5f5] md:text-5xl">
            Start your first<br />race brief.
          </h2>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/auth/signup"
              className="mono text-sm border border-[#ff7a45] px-8 py-4 text-[#ff7a45] transition-colors hover:bg-[rgba(255,122,69,0.08)]"
            >
              Create your account →
            </Link>
            <Link
              href="/auth/login"
              className="mono text-sm text-[#9a9a9a] transition-colors hover:text-[#f5f5f5]"
            >
              Already have an account? Log in.
            </Link>
          </div>
        </InViewSection>

      </div>

      {/* ── FOOTER ───────────────────────────────────────────────────── */}
      <footer className="border-t border-[#222222] bg-[#0a0a0a] px-6 py-5 md:px-8">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 512 512" className="h-4 w-4" aria-hidden="true">
              <path d="M256 108 C 330 110 404 176 402 252 C 400 332 332 402 256 404 C 178 406 110 334 108 256 C 106 180 182 106 256 108 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.30" strokeWidth="9"/>
              <path d="M256 146 C 318 148 368 200 366 258 C 364 322 314 364 256 366 C 196 368 146 320 144 258 C 142 200 196 144 256 146 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.50" strokeWidth="10"/>
              <path d="M256 184 C 300 186 330 218 328 258 C 326 298 296 326 256 328 C 218 330 186 302 184 262 C 182 222 214 182 256 184 Z" fill="none" stroke="#ff7a45" strokeOpacity="0.80" strokeWidth="11"/>
              <path d="M256 220 C 280 220 296 238 295 258 C 294 282 278 296 256 296 C 234 296 218 280 217 258 C 216 238 232 220 256 220 Z" fill="#ff7a45"/>
            </svg>
            <span className="mono text-xs text-[#707070]">Recon</span>
          </div>
          <div className="mono flex items-center gap-4 text-xs text-[#707070]">
            <Link href="/privacy" className="transition-colors hover:text-[#f5f5f5]">Privacy</Link>
            <span className="text-[#4a4a4a]">·</span>
            <Link href="/terms" className="transition-colors hover:text-[#f5f5f5]">Terms</Link>
            <span className="text-[#4a4a4a]">·</span>
            <Link href="/auth/login" className="transition-colors hover:text-[#f5f5f5]">Log in</Link>
            <span className="text-[#4a4a4a]">·</span>
            <Link href="/auth/signup" className="transition-colors hover:text-[#f5f5f5]">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
