import React, { useState } from 'react';

export default function ReconV5() {
  const [view, setView] = useState('dashboard');
  const [selectedRace, setSelectedRace] = useState(null);

  const races = [
    {
      id: 1,
      ref: '25HFH-26',
      name: '25 Hours of Frog Hollow',
      date: '01 Nov 2026',
      location: 'Hurricane, UT',
      distance: 13.0,
      elevation: 1247,
      discipline: 'MTB',
      daysOut: 180,
      tier: 'A',
      readiness: 0.42,
      starters: 184,
      intel: 'High',
      offline: false,
    },
    {
      id: 2,
      ref: 'IMC-03',
      name: 'Intermountain Cup · Round 3',
      date: '23 May 2026',
      location: 'Soldier Hollow, UT',
      distance: 18.4,
      elevation: 2890,
      discipline: 'MTB',
      daysOut: 18,
      tier: 'B',
      readiness: 0.78,
      starters: 67,
      intel: 'Complete',
      offline: true,
    },
    {
      id: 3,
      ref: 'CRUSH-26',
      name: 'Crusher in the Tushar',
      date: '11 Jul 2026',
      location: 'Beaver, UT',
      distance: 69.0,
      elevation: 10500,
      discipline: 'GRAVEL',
      daysOut: 67,
      tier: 'A',
      readiness: 0.61,
      starters: 412,
      intel: 'High',
      offline: false,
    },
  ];

  const pastRaces = [
    { id: 101, name: 'IMC Round 2', date: '11 Apr 2026', planned: '1:32', actual: '1:28', delta: '-4', placement: '7/52' },
    { id: 102, name: 'True Grit Epic 50', date: '15 Mar 2026', planned: '4:18', actual: '4:31', delta: '+13', placement: '23/89' },
    { id: 103, name: 'Sea Otter MTB', date: '08 Feb 2026', planned: '1:48', actual: '1:51', delta: '+3', placement: '14/67' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a]" style={{ color: '#f5f5f5', fontFamily: "'Inter Tight', system-ui, sans-serif", fontSize: '14px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
        
        body { font-feature-settings: 'tnum' 1, 'zero' 1, 'ss01' 1; }
        
        .mono { font-family: 'JetBrains Mono', monospace; font-feature-settings: 'tnum' 1, 'zero' 1; }
        .display { font-family: 'Inter Tight', sans-serif; letter-spacing: -0.02em; }
        
        .text-primary { color: #f5f5f5; }
        .text-secondary { color: #b8b8b8; }
        .text-tertiary { color: #707070; }
        .text-quaternary { color: #4a4a4a; }
        .text-accent { color: #ff7a45; }
        .text-success { color: #7dd87d; }
        .text-warn { color: #ffb84d; }
        .text-danger { color: #ff6b6b; }
        
        .bg-base { background: #0a0a0a; }
        .bg-elev { background: #121212; }
        .bg-elev-2 { background: #181818; }
        .bg-accent-soft { background: rgba(255, 122, 69, 0.08); }
        
        .border-line { border-color: #222222; }
        .border-line-2 { border-color: #2e2e2e; }
        .border-accent { border-color: #ff7a45; }
        
        button { font-family: inherit; font-size: inherit; color: inherit; }
        input { background: transparent; border: none; outline: none; color: #f5f5f5; font-family: inherit; font-size: inherit; }
        
        .row-hover { transition: background 100ms; cursor: pointer; }
        .row-hover:hover { background: #161616; }
        .row-hover:hover .row-arrow { transform: translateX(3px); color: #ff7a45; }
        
        .link { color: #f5f5f5; transition: color 100ms; }
        .link:hover { color: #ff7a45; }
        .link-muted { color: #b8b8b8; transition: color 100ms; }
        .link-muted:hover { color: #ff7a45; }
        
        .label {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #707070;
        }

        .label-strong {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #b8b8b8;
        }

        .pulse { animation: pulse 2s ease-in-out infinite; }
        @keyframes pulse { 50% { opacity: 0.4; } }

        .underline-thin { text-decoration: underline; text-decoration-color: #2e2e2e; text-underline-offset: 4px; transition: text-decoration-color 100ms; }
        .underline-thin:hover { text-decoration-color: #ff7a45; }

        .scroll-x { scrollbar-width: none; }
        .scroll-x::-webkit-scrollbar { display: none; }
      `}</style>

      <header className="border-b border-line bg-base sticky top-0 z-50">
        <div className="px-6 md:px-8 py-4 flex items-center justify-between max-w-[1280px] mx-auto gap-4">
          <button onClick={() => { setView('dashboard'); setSelectedRace(null); }} className="flex items-center gap-2.5 flex-shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5">
              <path d="M2 18 L7 10 L12 14 L17 5 L22 11" stroke="#ff7a45" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="17" cy="5" r="2" fill="#ff7a45"/>
            </svg>
            <span className="display text-lg font-medium text-primary">Recon</span>
          </button>
          
          <nav className="flex items-center gap-5 md:gap-7 overflow-x-auto scroll-x">
            <NavItem label="Races" active={view === 'dashboard'} onClick={() => { setView('dashboard'); setSelectedRace(null); }} />
            <NavItem label="Brief" active={view === 'brief'} onClick={() => { setSelectedRace(races[1]); setView('brief'); }} />
            <NavItem label="Race Day" active={view === 'raceday'} onClick={() => { setSelectedRace(races[1]); setView('raceday'); }} badge="LIVE" />
            <NavItem label="Report" active={view === 'report'} onClick={() => setView('report')} />
            <NavItem label="Profile" active={view === 'profile'} onClick={() => setView('profile')} />
          </nav>

          <div className="hidden md:flex items-center gap-2 mono text-xs text-tertiary flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7dd87d] pulse" />
            <span>peter</span>
          </div>
        </div>
      </header>

      <main className="px-6 md:px-8 py-12 max-w-[1280px] mx-auto pb-32">
        {view === 'dashboard' && <Dashboard races={races} pastRaces={pastRaces} onSelect={(r) => { setSelectedRace(r); setView('brief'); }} onRaceDay={(r) => { setSelectedRace(r); setView('raceday'); }} />}
        {view === 'brief' && selectedRace && <Brief race={selectedRace} onBack={() => { setView('dashboard'); setSelectedRace(null); }} onRaceDay={() => setView('raceday')} />}
        {view === 'raceday' && selectedRace && <RaceDay race={selectedRace} onBack={() => setView('brief')} />}
        {view === 'report' && <Report pastRaces={pastRaces} />}
        {view === 'profile' && <Profile />}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 border-t border-line bg-base px-6 md:px-8 py-2.5 flex items-center justify-between text-xs text-tertiary mono">
        <div className="flex items-center gap-3">
          <span>3 indexed</span>
          <span className="text-quaternary hidden md:inline">·</span>
          <span className="hidden md:inline">1 cached for offline</span>
        </div>
        <div className="flex items-center gap-3">
          <span>v0.1.0</span>
          <span className="text-quaternary">·</span>
          <button className="link-muted">help</button>
        </div>
      </footer>
    </div>
  );
}

function NavItem({ label, active, onClick, badge }) {
  return (
    <button onClick={onClick} className={`text-sm transition relative pb-1 flex items-center gap-2 whitespace-nowrap ${active ? 'text-primary' : 'text-secondary hover:text-primary'}`}>
      {label}
      {badge && <span className="mono text-[9px] text-accent border border-accent px-1 leading-tight">{badge}</span>}
      {active && <span className="absolute -bottom-[17px] left-0 right-0 h-px bg-[#ff7a45]" />}
    </button>
  );
}

/* ====== DASHBOARD ====== */
function Dashboard({ races, pastRaces, onSelect, onRaceDay }) {
  const nextRace = races[1];

  return (
    <div>
      <div className="mb-16 max-w-3xl">
        <div className="label mb-5">Dashboard / 05 May 2026</div>
        <h1 className="display text-4xl md:text-5xl font-light text-primary mb-5 leading-[1.05]">
          Eighteen days until <span className="text-accent">Soldier Hollow</span>.
        </h1>
        <p className="text-secondary text-base leading-relaxed">
          Your brief is current. Three race reports synthesized, 67 likely starters mapped, weather window opens in eleven days. Your last three races have calibrated your pacing zones — Recon is now 7% more conservative on climbs than your stated FTP suggests.
        </p>
      </div>

      {/* Race day reminder card */}
      <div className="border border-accent bg-accent-soft p-6 mb-10 flex items-center gap-5 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="label-strong text-accent mb-1">Race day mode unlocks at T-1</div>
          <div className="text-primary">Wake check, gear call, drop bag manifest, pre-race timeline. Already cached for offline.</div>
        </div>
        <button onClick={() => onRaceDay(nextRace)} className="text-accent border border-accent hover:bg-accent-soft px-4 py-2 transition font-medium whitespace-nowrap">
          Preview →
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#222] border border-line mb-16">
        <Stat label="Next race" value="18d" detail="Soldier Hollow" highlight />
        <Stat label="Calibrated readiness" value="78%" detail="Ahead of pace" success />
        <Stat label="A-races" value="2" detail="Frog Hollow · Crusher" />
        <Stat label="Season vert" value="14,637" detail="feet of climbing" />
      </div>

      <div className="mb-6 flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="label mb-2">Upcoming</div>
          <h2 className="display text-2xl font-light text-primary">Three races on deck</h2>
        </div>
        <div className="flex items-center gap-4 text-sm text-secondary">
          <button className="link underline-thin">Date</button>
          <button className="link-muted">Readiness</button>
        </div>
      </div>

      <div className="border border-line mb-16">
        {races.map((race, i) => (
          <RaceRow key={race.id} race={race} onClick={() => onSelect(race)} last={i === races.length - 1} />
        ))}
      </div>

      <div className="mb-6">
        <div className="label mb-2">Recent races</div>
        <h2 className="display text-2xl font-light text-primary">The calibration set</h2>
        <p className="text-secondary text-sm mt-2 max-w-xl">Your last three races are the basis for current pacing predictions. Patterns Recon has detected: you start 11% too hot on lap 1, you fuel reliably, your descents underperform your climbs.</p>
      </div>

      <div className="border border-line">
        {pastRaces.map((r, i) => (
          <div key={r.id} className={`px-6 py-4 flex items-center gap-6 ${i < pastRaces.length - 1 ? 'border-b border-line' : ''}`}>
            <div className="flex-1 min-w-0">
              <div className="text-primary">{r.name}</div>
              <div className="text-tertiary text-xs mt-0.5 mono">{r.date}</div>
            </div>
            <div className="text-right">
              <div className="label mb-0.5">Planned</div>
              <div className="mono text-secondary text-sm">{r.planned}</div>
            </div>
            <div className="text-right">
              <div className="label mb-0.5">Actual</div>
              <div className="mono text-primary text-sm">{r.actual}</div>
            </div>
            <div className="text-right w-14">
              <div className="label mb-0.5">Delta</div>
              <div className={`mono text-sm font-medium ${r.delta.startsWith('-') ? 'text-success' : 'text-warn'}`}>{r.delta}</div>
            </div>
            <div className="text-right hidden md:block">
              <div className="label mb-0.5">Placement</div>
              <div className="mono text-secondary text-sm">{r.placement}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center gap-6 text-sm flex-wrap">
        <button className="text-accent flex items-center gap-2"><span className="text-lg leading-none">+</span><span>Add a race</span></button>
        <span className="text-quaternary">·</span>
        <button className="link-muted">Paste race URL</button>
        <span className="text-quaternary">·</span>
        <button className="link-muted">Upload GPX</button>
      </div>
    </div>
  );
}

function Stat({ label, value, detail, highlight, success }) {
  return (
    <div className="bg-base px-5 md:px-6 py-5">
      <div className="label mb-3">{label}</div>
      <div className={`display text-2xl md:text-3xl font-light mb-2 ${highlight ? 'text-accent' : success ? 'text-success' : 'text-primary'}`}>{value}</div>
      <div className="text-tertiary text-xs leading-relaxed">{detail}</div>
    </div>
  );
}

function RaceRow({ race, onClick, last }) {
  return (
    <button onClick={onClick} className={`row-hover w-full px-6 py-6 text-left flex items-center gap-6 ${!last ? 'border-b border-line' : ''}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className={`mono text-xs px-2 py-0.5 ${race.tier === 'A' ? 'text-accent border border-accent' : 'text-secondary border border-line-2'}`}>Tier {race.tier}</span>
          <span className="label">{race.discipline}</span>
          <span className="text-quaternary">·</span>
          <span className="text-tertiary text-xs mono">{race.ref}</span>
          {race.offline && (
            <span className="mono text-[10px] text-success border border-[#7dd87d]/40 px-1.5 py-0.5 ml-1 flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#7dd87d]" />
              OFFLINE READY
            </span>
          )}
        </div>
        <div className="display text-lg md:text-xl text-primary font-medium mb-1.5 truncate">{race.name}</div>
        <div className="text-secondary text-sm">{race.location} · <span className="mono">{race.date}</span></div>
      </div>
      <div className="hidden md:flex items-center gap-8 flex-shrink-0">
        <DataPoint label="Distance" value={race.distance.toFixed(1)} unit="mi" />
        <DataPoint label="Climb" value={race.elevation.toLocaleString()} unit="ft" />
        <DataPoint label="Field" value={race.starters.toString()} unit="riders" />
        <div className="text-right">
          <div className="label mb-1.5">T-minus</div>
          <div className="mono text-accent text-lg font-medium">{race.daysOut}d</div>
        </div>
      </div>
      <span className="row-arrow text-quaternary text-xl transition-all flex-shrink-0">→</span>
    </button>
  );
}

function DataPoint({ label, value, unit }) {
  return (
    <div>
      <div className="label mb-1.5">{label}</div>
      <div className="flex items-baseline gap-1">
        <span className="mono text-primary text-base">{value}</span>
        <span className="mono text-tertiary text-xs">{unit}</span>
      </div>
    </div>
  );
}

/* ====== BRIEF (condensed, with sandbag scout) ====== */
function Brief({ race, onBack, onRaceDay }) {
  return (
    <div>
      <div className="mb-10 flex items-center gap-3 text-sm flex-wrap">
        <button onClick={onBack} className="link-muted flex items-center gap-2"><span>←</span><span>Races</span></button>
        <span className="text-quaternary">/</span>
        <span className="text-tertiary mono text-xs">{race.ref}</span>
        {race.offline && (
          <span className="mono text-[10px] text-success border border-[#7dd87d]/40 px-1.5 py-0.5 flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-[#7dd87d]" />
            CACHED
          </span>
        )}
        <span className="ml-auto text-tertiary text-xs mono">Refreshed 2 min ago</span>
      </div>

      <div className="mb-10 max-w-4xl">
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <span className="mono text-xs px-2 py-1 text-accent border border-accent">TIER {race.tier}</span>
          <span className="label-strong">{race.discipline}</span>
          <span className="text-quaternary">·</span>
          <span className="text-secondary text-sm">{race.location}</span>
        </div>
        <h1 className="display text-4xl md:text-5xl font-light text-primary mb-5 leading-[1.05]">{race.name}</h1>
        <div className="flex items-baseline gap-6 md:gap-8 text-sm flex-wrap">
          <div>
            <span className="label">Race day</span>
            <div className="mono text-primary text-base mt-1">{race.date}</div>
          </div>
          <div>
            <span className="label">T-minus</span>
            <div className="text-accent text-base mt-1">
              <span className="display text-2xl font-light">{race.daysOut}</span>
              <span className="text-sm ml-1">days</span>
            </div>
          </div>
          <div>
            <span className="label">Intel</span>
            <div className="text-success text-base mt-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7dd87d]" />
              <span>{race.intel}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-12 border border-accent bg-accent-soft p-5 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="label-strong text-accent mb-1">Race day mode</div>
          <div className="text-primary text-sm">Wake check, gear call, drop bag, timeline. Cached and ready for offline.</div>
        </div>
        <button onClick={onRaceDay} className="text-accent border border-accent hover:bg-accent-soft px-4 py-2 transition font-medium whitespace-nowrap">Open →</button>
      </div>

      <Section number="01" title="The competition" subtitle="67 likely starters · 3 sandbag flags" locked={false}>
        <div className="border border-line bg-elev p-7 mb-3">
          <div className="flex items-start gap-4 mb-5 pb-5 border-b border-line">
            <div className="w-1 self-stretch bg-danger flex-shrink-0" />
            <div className="flex-1">
              <div className="text-danger font-medium mb-2 flex items-center gap-3">
                <span>3 riders flagged for category mismatch</span>
                <span className="mono text-[10px] text-tertiary border border-line-2 px-1.5 py-0.5">SANDBAG</span>
              </div>
              <p className="text-secondary text-sm leading-relaxed max-w-2xl">
                These riders signed up for Cat 2 here, but their public results in the last six months suggest Cat 1 capability. Recon flags inconsistencies, never accuses. All sources are linked.
              </p>
            </div>
          </div>

          <SandbagRow name="J. Mendez" reason="3rd Cat 1 at IMC #2 (Apr 2026), 1st Cat 1 at Cactus Hugger" confidence="high" />
          <SandbagRow name="K. Andersson" reason="Top 5 Cat 1 at three races in 2025 season, switched to Cat 2 only this year" confidence="medium" />
          <SandbagRow name="T. Reyes" reason="Climbing power on similar gradient courses puts him in front of Cat 1 field" confidence="medium" last />

          <div className="mt-5 pt-4 border-t border-line text-xs mono">
            <span className="text-accent">↳ </span>
            <span className="text-tertiary">Bikereg public results · USAC rankings · 2025-2026 season data</span>
          </div>
        </div>
      </Section>

      <Section number="02" title="Pacing" subtitle="Calibrated from your last 3 races · 7% conservative on climbs">
        <div className="border border-line">
          <PaceRow seg="Mile 0.0 — 4.2" zone="Z2" pwr="220 — 245w" note="Conservative. Don't chase the early movers off the line. Your last three lap-1 power readings averaged 11% above plan." />
          <PaceRow seg="Mile 4.2 — 7.8" zone="Z3 — Z4" pwr="265 — 290w" note="The climb. Hold steady. Spikes above threshold here cost you twenty minutes later." highlight />
          <PaceRow seg="Mile 7.8 — 12.1" zone="Z3" pwr="250 — 275w" note="Rolling. Recover where you can, push the false flats." />
          <PaceRow seg="Mile 12.1 — 13.0" zone="—" pwr="—" note="The descent. No power target. Your descent times historically lag your climbs — focus on smooth lines." last />
        </div>
      </Section>

      <div className="flex items-center gap-6 text-sm pt-8 mt-12 border-t border-line flex-wrap">
        <button className="text-accent font-medium">↓ Export PDF brief</button>
        <span className="text-quaternary">·</span>
        <button className="link-muted">Cache for offline</button>
        <span className="text-quaternary">·</span>
        <button className="link-muted">Open checklist</button>
      </div>
    </div>
  );
}

function Section({ number, title, subtitle, locked, children }) {
  return (
    <section className="mb-12">
      <div className="mb-5">
        <div className="flex items-center gap-4 mb-2 flex-wrap">
          <span className="mono text-tertiary text-xs">{number}</span>
          <h2 className="display text-2xl font-light text-primary">{title}</h2>
          {locked && <span className="ml-auto mono text-xs text-accent border border-accent px-2.5 py-1">Premium</span>}
        </div>
        <div className="text-secondary text-sm pl-9">{subtitle}</div>
      </div>
      {children}
    </section>
  );
}

function SandbagRow({ name, reason, confidence, last }) {
  const conf = confidence === 'high' ? { color: '#ff6b6b', label: 'HIGH' } : { color: '#ffb84d', label: 'MED' };
  return (
    <div className={`flex items-start gap-4 py-3 ${!last ? 'border-b border-line' : ''}`}>
      <div className="mono text-xs px-1.5 py-0.5 mt-0.5 flex-shrink-0" style={{ color: conf.color, borderColor: conf.color, borderWidth: 1 }}>
        {conf.label}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-primary text-sm mb-1">{name}</div>
        <div className="text-secondary text-xs leading-relaxed">{reason}</div>
      </div>
    </div>
  );
}

function PaceRow({ seg, zone, pwr, note, highlight, last }) {
  return (
    <div className={`px-6 py-5 ${!last ? 'border-b border-line' : ''} ${highlight ? 'bg-accent-soft' : ''}`}>
      <div className="flex items-center gap-4 md:gap-6 mb-2 flex-wrap">
        <div className="mono text-secondary text-sm w-32 flex-shrink-0">{seg}</div>
        <div className={`mono text-sm font-medium w-20 flex-shrink-0 ${highlight ? 'text-accent' : 'text-primary'}`}>{zone}</div>
        <div className="mono text-primary text-sm flex-shrink-0">{pwr}</div>
      </div>
      <div className="text-secondary text-sm md:pl-32 md:ml-6 leading-relaxed">{note}</div>
    </div>
  );
}

/* ====== RACE DAY MODE ====== */
function RaceDay({ race, onBack }) {
  const [step, setStep] = useState('wake');

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8 flex items-center gap-3 text-sm flex-wrap">
        <button onClick={onBack} className="link-muted flex items-center gap-2"><span>←</span><span>Brief</span></button>
        <span className="text-quaternary">/</span>
        <span className="text-tertiary mono text-xs">RACE DAY MODE</span>
        <span className="mono text-[10px] text-success border border-[#7dd87d]/40 px-1.5 py-0.5 flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-[#7dd87d]" />
          OFFLINE
        </span>
        <span className="ml-auto text-tertiary text-xs mono">05:42 MDT</span>
      </div>

      <div className="mb-10">
        <div className="label mb-3">Race day · {race.date}</div>
        <h1 className="display text-3xl md:text-4xl font-light text-primary mb-3 leading-[1.05]">
          Two hours, eighteen minutes <br/>until the gun.
        </h1>
        <p className="text-secondary leading-relaxed">
          Walk through this in order. Each step takes thirty seconds. By the time you finish, your bike is dialed and your morning is timed to the minute.
        </p>
      </div>

      {/* Step nav */}
      <div className="flex items-center gap-1 md:gap-2 mb-10 border-b border-line pb-1 overflow-x-auto scroll-x">
        <StepTab label="Wake" num="01" active={step === 'wake'} done={step !== 'wake'} onClick={() => setStep('wake')} />
        <StepTab label="Conditions" num="02" active={step === 'conditions'} done={['gear','dropbag','timeline'].includes(step)} onClick={() => setStep('conditions')} />
        <StepTab label="Gear" num="03" active={step === 'gear'} done={['dropbag','timeline'].includes(step)} onClick={() => setStep('gear')} />
        <StepTab label="Drop bags" num="04" active={step === 'dropbag'} done={step === 'timeline'} onClick={() => setStep('dropbag')} />
        <StepTab label="Timeline" num="05" active={step === 'timeline'} onClick={() => setStep('timeline')} />
      </div>

      {step === 'wake' && <WakeCheck onNext={() => setStep('conditions')} />}
      {step === 'conditions' && <Conditions onNext={() => setStep('gear')} />}
      {step === 'gear' && <GearCall onNext={() => setStep('dropbag')} />}
      {step === 'dropbag' && <DropBag onNext={() => setStep('timeline')} />}
      {step === 'timeline' && <Timeline />}
    </div>
  );
}

function StepTab({ label, num, active, done, onClick }) {
  return (
    <button onClick={onClick} className={`px-3 md:px-4 py-3 text-sm transition relative whitespace-nowrap ${active ? 'text-primary' : done ? 'text-success' : 'text-tertiary hover:text-secondary'}`}>
      <span className="mono text-xs mr-2">{done ? '✓' : num}</span>
      <span>{label}</span>
      {active && <span className="absolute -bottom-[5px] left-3 right-3 h-px bg-[#ff7a45]" />}
    </button>
  );
}

function WakeCheck({ onNext }) {
  return (
    <div>
      <div className="mb-7">
        <div className="label mb-2">Step 01</div>
        <h2 className="display text-2xl font-light text-primary mb-2">Wake check</h2>
        <p className="text-secondary text-sm">How did you sleep? How does your body feel? This data calibrates everything that follows.</p>
      </div>

      <div className="border border-line">
        <WakeRow label="Hours slept" value="6.5" suffix="hours" detail="Target was 8. Slight deficit." warn />
        <WakeRow label="Sleep quality" value="3" suffix="of 5" pickerOptions={['1','2','3','4','5']} active="3" />
        <WakeRow label="HRV" value="58" suffix="ms" detail="Baseline 62. Down 6%." warn />
        <WakeRow label="Recovery feel" value="4" suffix="of 5" pickerOptions={['1','2','3','4','5']} active="4" />
        <WakeRow label="Body weight" value="153.4" suffix="lbs" detail="Down 1.6 lbs from baseline. Hydrate." warn last />
      </div>

      <div className="mt-6 border border-warn/30 bg-warn/5 p-5">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-1 self-stretch bg-warn flex-shrink-0" />
          <div>
            <div className="text-warn font-medium text-sm mb-1">Calibration applied</div>
            <p className="text-secondary text-sm leading-relaxed">
              Your sleep deficit and lower-than-baseline HRV suggest a 4-6% reduction in target zones today. Recon has adjusted your pacing plan accordingly. The fueling stays the same — actually drink an extra 8oz before the gun.
            </p>
          </div>
        </div>
      </div>

      <button onClick={onNext} className="mt-8 w-full md:w-auto text-accent border border-accent hover:bg-accent-soft px-6 py-3 transition font-medium">Next: Conditions →</button>
    </div>
  );
}

function WakeRow({ label, value, suffix, detail, pickerOptions, active, warn, last }) {
  return (
    <div className={`px-5 py-4 ${!last ? 'border-b border-line' : ''}`}>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="label flex-shrink-0 w-32">{label}</div>
        {pickerOptions ? (
          <div className="flex gap-1 flex-1">
            {pickerOptions.map(o => (
              <button key={o} className={`mono text-sm w-9 h-9 border transition ${o === active ? 'border-accent text-accent bg-accent-soft' : 'border-line-2 text-secondary hover:border-line-2'}`}>{o}</button>
            ))}
          </div>
        ) : (
          <>
            <input defaultValue={value} className="mono text-primary text-base w-20" />
            <span className="text-tertiary text-xs mono">{suffix}</span>
          </>
        )}
      </div>
      {detail && <div className={`text-xs mt-2 ml-32 ${warn ? 'text-warn' : 'text-tertiary'}`}>{detail}</div>}
    </div>
  );
}

function Conditions({ onNext }) {
  return (
    <div>
      <div className="mb-7">
        <div className="label mb-2">Step 02</div>
        <h2 className="display text-2xl font-light text-primary mb-2">Conditions, right now</h2>
        <p className="text-secondary text-sm">Live forecast for race start and the next six hours.</p>
      </div>

      <div className="border border-line p-6 mb-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <div className="label mb-1.5">Right now</div>
            <div className="display text-3xl text-primary mb-1">48°F</div>
            <div className="text-tertiary text-xs">Clear, light breeze</div>
          </div>
          <div>
            <div className="label mb-1.5">At gun (08:00)</div>
            <div className="display text-3xl text-primary mb-1">54°F</div>
            <div className="text-tertiary text-xs">Sun coming up</div>
          </div>
          <div>
            <div className="label mb-1.5">Peak heat</div>
            <div className="display text-3xl text-warn mb-1">71°F</div>
            <div className="text-tertiary text-xs">12:30 PM, mile 9</div>
          </div>
          <div>
            <div className="label mb-1.5">Wind</div>
            <div className="display text-3xl text-primary mb-1">6 mph</div>
            <div className="text-tertiary text-xs">SW · headwind on climb</div>
          </div>
        </div>
      </div>

      <div className="border border-line bg-elev p-5 mb-4">
        <div className="label-strong mb-3">Overnight changes</div>
        <p className="text-secondary text-sm leading-relaxed">
          Light rain stopped at 03:42. The descent at MI 12 will be tacky on lap 1, drying by lap 2. Multiple riders posted to r/MTB suggesting tire pressure 1-2 PSI lower than dry conditions. Recon has factored this into your gear call.
        </p>
      </div>

      <button onClick={onNext} className="mt-4 w-full md:w-auto text-accent border border-accent hover:bg-accent-soft px-6 py-3 transition font-medium">Next: Gear →</button>
    </div>
  );
}

function GearCall({ onNext }) {
  return (
    <div>
      <div className="mb-7">
        <div className="label mb-2">Step 03</div>
        <h2 className="display text-2xl font-light text-primary mb-2">Gear call</h2>
        <p className="text-secondary text-sm">Calculated from your weight, your bike (S-Works Epic), today's conditions, and your wake check.</p>
      </div>

      <div className="border border-line mb-6">
        <GearRow label="Tire pressure · front" value="22 PSI" detail="Standard 23, dropped 1 for tacky descent" />
        <GearRow label="Tire pressure · rear" value="24 PSI" detail="Standard 25, dropped 1 for grip" />
        <GearRow label="Fork compression" value="6 clicks from open" detail="RockShox SID Ultimate Brain · slightly firmer for the climb" />
        <GearRow label="Rebound" value="9 clicks from closed" detail="Standard for your weight + this terrain" />
        <GearRow label="Jersey" value="Short sleeve + arm warmers" detail="54°F start, peeling arm warmers by mile 5" />
        <GearRow label="Eyewear" value="Clear lenses" detail="Sun coming up at 06:48, switch to tinted before lap 2" />
        <GearRow label="Hydration" value="2 bottles, no pack" detail="13mi loop, aid station every lap" last />
      </div>

      <div className="border border-line bg-elev p-5 mb-6">
        <div className="text-xs mono mb-1"><span className="text-accent">↳</span> <span className="text-tertiary">Sources: your saved bike profile, OpenWeatherMap live, sweat rate from your last race report</span></div>
      </div>

      <button onClick={onNext} className="w-full md:w-auto text-accent border border-accent hover:bg-accent-soft px-6 py-3 transition font-medium">Next: Drop bags →</button>
    </div>
  );
}

function GearRow({ label, value, detail, last }) {
  return (
    <div className={`px-5 py-4 ${!last ? 'border-b border-line' : ''}`}>
      <div className="flex items-center justify-between gap-4 mb-1 flex-wrap">
        <div className="label">{label}</div>
        <div className="mono text-primary text-sm">{value}</div>
      </div>
      <div className="text-tertiary text-xs leading-relaxed">{detail}</div>
    </div>
  );
}

function DropBag({ onNext }) {
  return (
    <div>
      <div className="mb-7">
        <div className="label mb-2">Step 04</div>
        <h2 className="display text-2xl font-light text-primary mb-2">Drop bag manifest</h2>
        <p className="text-secondary text-sm">Print this and tape it to each bag. What goes in, what comes out, which lap.</p>
      </div>

      <div className="border border-line mb-4">
        <BagBlock label="Lap 1 bag" mile="MI 0 → 13" items={['2 caffeinated gels', '1 sodium pill', 'Spare tube + CO2', 'Backup eyewear (tinted)']} />
        <BagBlock label="Lap 2 bag" mile="MI 13 → 26" items={['1 caffeine gel', '1 solid bar (60g carb)', 'Fresh bottle (electrolyte)', 'Extra sodium pill']} last />
      </div>

      <div className="border border-line bg-elev p-5 mb-6">
        <div className="text-secondary text-sm leading-relaxed">
          Note: tomorrow's high is 71°F. By lap 2 you'll be deep in the heat zone. The extra sodium pill in bag 2 is for that. If you cramp, take it immediately.
        </div>
      </div>

      <button onClick={onNext} className="w-full md:w-auto text-accent border border-accent hover:bg-accent-soft px-6 py-3 transition font-medium">Next: Timeline →</button>
    </div>
  );
}

function BagBlock({ label, mile, items, last }) {
  return (
    <div className={`px-5 py-4 ${!last ? 'border-b border-line' : ''}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="text-primary font-medium">{label}</div>
        <div className="label">{mile}</div>
      </div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-3 text-sm text-secondary">
            <span className="w-3 h-3 border border-line-2 flex-shrink-0" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Timeline() {
  const events = [
    { time: '05:30', label: 'Wake', detail: 'You are here. Hydrate before anything else.', done: true },
    { time: '05:45', label: 'Coffee window opens', detail: 'Last good window for caffeine. After 06:30, save it for the race.' },
    { time: '06:00', label: 'Real breakfast', detail: '~400 cal. Oatmeal, banana, honey. Nothing new.' },
    { time: '06:15', label: 'Leave for venue', detail: '23 min drive. Park, register, calm.' },
    { time: '06:45', label: 'Solid food cutoff', detail: 'No more solids after this.' },
    { time: '07:00', label: 'On the bike', detail: 'Easy spin to course. Check shifting, brakes.' },
    { time: '07:15', label: 'Warm-up start', detail: '15 min easy, 4 × 30sec efforts at threshold.' },
    { time: '07:45', label: 'Pre-race gel', detail: '1 gel + 8oz. The one in your number plate pocket.' },
    { time: '07:55', label: 'On the line', detail: 'Front third of grid. Top three rows if you can.' },
    { time: '08:00', label: 'Gun', detail: 'Z2 for the first four miles. Do not chase.', highlight: true },
  ];
  return (
    <div>
      <div className="mb-7">
        <div className="label mb-2">Step 05</div>
        <h2 className="display text-2xl font-light text-primary mb-2">Pre-race timeline</h2>
        <p className="text-secondary text-sm">Working backwards from 08:00 start. Each item is a checkbox.</p>
      </div>

      <div className="border border-line">
        {events.map((e, i) => (
          <div key={i} className={`px-5 py-4 flex items-start gap-4 ${i < events.length - 1 ? 'border-b border-line' : ''} ${e.highlight ? 'bg-accent-soft' : ''}`}>
            <div className={`w-4 h-4 border flex-shrink-0 mt-1 ${e.done ? 'bg-accent border-accent' : 'border-line-2'}`}>
              {e.done && <svg viewBox="0 0 16 16" className="w-full h-full"><path d="M3 8 L7 12 L13 4" stroke="#0a0a0a" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            </div>
            <div className="mono text-sm w-12 flex-shrink-0 mt-0.5" style={{ color: e.highlight ? '#ff7a45' : '#b8b8b8' }}>{e.time}</div>
            <div className="flex-1 min-w-0">
              <div className={`text-sm mb-0.5 ${e.highlight ? 'text-accent font-medium' : 'text-primary'}`}>{e.label}</div>
              <div className="text-tertiary text-xs leading-relaxed">{e.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ====== RACE REPORT ====== */
function Report({ pastRaces }) {
  return (
    <div>
      <div className="mb-12 max-w-3xl">
        <div className="label mb-4">Race reports / 3 logged</div>
        <h1 className="display text-4xl md:text-5xl font-light text-primary mb-4 leading-[1.05]">
          Three races. <span className="text-accent">Three patterns.</span>
        </h1>
        <p className="text-secondary leading-relaxed">
          Each race you log makes the next brief sharper. Recon compares planned vs actual, surfaces patterns, and silently calibrates your future predictions. After three races, here's what it knows about you.
        </p>
      </div>

      <Section number="01" title="Patterns Recon has detected" subtitle="Across your last 3 races">
        <div className="border border-line">
          <PatternRow icon="↑" severity="warn" title="You start 11% above plan" detail="Lap 1 average power is consistently higher than your declared zone target. Likely cause: race-day adrenaline. Recon now plans your lap 1 zones 11% lower automatically." />
          <PatternRow icon="✓" severity="success" title="Your fueling is reliable" detail="Carbs/hour intake matches plan within 4% across all races. No adjustments needed — keep doing what you're doing." />
          <PatternRow icon="↓" severity="warn" title="Descents underperform climbs" detail="On similar gradient profiles, your descent times rank in the 60th percentile of your category, while your climb times rank in the 25th. Skill work, not fitness." last />
        </div>
      </Section>

      <Section number="02" title="Race history" subtitle="The data behind the patterns">
        <div className="border border-line">
          {pastRaces.map((r, i) => (
            <div key={r.id} className={`px-6 py-5 ${i < pastRaces.length - 1 ? 'border-b border-line' : ''}`}>
              <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
                <div>
                  <div className="text-primary font-medium">{r.name}</div>
                  <div className="text-tertiary text-xs mt-0.5 mono">{r.date}</div>
                </div>
                <div className={`mono text-sm font-medium ${r.delta.startsWith('-') ? 'text-success' : 'text-warn'}`}>
                  {r.delta.startsWith('-') ? `${r.delta} min vs plan` : `+${r.delta.replace('+','')} min vs plan`}
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm flex-wrap">
                <div><span className="label">Planned</span> <span className="mono text-secondary ml-2">{r.planned}</span></div>
                <div><span className="label">Actual</span> <span className="mono text-primary ml-2">{r.actual}</span></div>
                <div><span className="label">Place</span> <span className="mono text-secondary ml-2">{r.placement}</span></div>
                <button className="ml-auto text-accent text-sm">View full report →</button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <div className="mt-8 flex items-center gap-6 text-sm">
        <button className="text-accent flex items-center gap-2"><span className="text-lg leading-none">+</span><span>Log a new race</span></button>
      </div>
    </div>
  );
}

function PatternRow({ icon, severity, title, detail, last }) {
  const color = severity === 'success' ? '#7dd87d' : severity === 'warn' ? '#ffb84d' : '#ff6b6b';
  return (
    <div className={`px-6 py-5 flex items-start gap-4 ${!last ? 'border-b border-line' : ''}`}>
      <div className="w-6 h-6 flex items-center justify-center mono text-sm flex-shrink-0" style={{ color, borderColor: color, borderWidth: 1 }}>{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-primary font-medium mb-1.5">{title}</div>
        <div className="text-secondary text-sm leading-relaxed">{detail}</div>
      </div>
    </div>
  );
}

/* ====== PROFILE ====== */
function Profile() {
  return (
    <div className="max-w-2xl">
      <div className="mb-12">
        <div className="label mb-4">Athlete profile</div>
        <h1 className="display text-4xl md:text-5xl font-light text-primary mb-4 leading-[1.05]">Calibrate the engine.</h1>
        <p className="text-secondary leading-relaxed">
          These numbers feed every calculation. Pacing, fueling, time estimates — all of it builds from here.
        </p>
      </div>

      <div className="label mb-3">You</div>
      <div className="border border-line mb-10">
        <Field label="Display name" value="Peter" />
        <Field label="Weight" value="155" suffix="lbs" />
        <Field label="FTP" value="285" suffix="watts" detail="Last tested Apr 2026 · auto-calibrated to 268w from race data" />
        <Field label="Experience" value="Intermediate" select />
        <Field label="Units" value="Imperial" detail="mi · ft · lbs · °F" select last />
      </div>

      <div className="label mb-3">Your bike</div>
      <div className="border border-line mb-10">
        <Field label="Frame" value="Specialized S-Works Epic 2022" select />
        <Field label="Fork" value="RockShox SID Ultimate Brain" select />
        <Field label="Tires" value="Maxxis Aspen 29 × 2.4" select />
        <Field label="Base pressure F/R" value="23 / 25" suffix="PSI" last />
      </div>

      <div className="label mb-3">Subscription</div>
      <div className="border border-line">
        <Field label="Tier" value="Free" detail="Upgrade for race-day mode, sandbag detector, race report patterns, offline mode" cta last />
      </div>
    </div>
  );
}

function Field({ label, value, suffix, detail, select, cta, last }) {
  return (
    <div className={`px-5 py-4 ${!last ? 'border-b border-line' : ''}`}>
      <div className="flex items-center gap-4 md:gap-6 flex-wrap">
        <div className="w-28 md:w-32 flex-shrink-0">
          <div className="label">{label}</div>
        </div>
        <div className="flex-1 flex items-center gap-3 min-w-0">
          <input defaultValue={value} className="text-primary text-base flex-1 min-w-0" />
          {select && <span className="text-tertiary text-xs flex-shrink-0">▾</span>}
          {suffix && <span className="text-tertiary text-sm mono flex-shrink-0">{suffix}</span>}
          {cta && <button className="text-accent text-sm border border-accent px-4 py-1.5 hover:bg-accent-soft transition flex-shrink-0">Upgrade</button>}
        </div>
      </div>
      {detail && <div className="text-tertiary text-xs mt-2 md:ml-[152px]">{detail}</div>}
    </div>
  );
}
