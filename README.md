# Recon

**Race intelligence for MTB and gravel racers. Paste a race link, get a deeply researched briefing.**

---

## About

Recon compresses what currently takes a racer 3 hours of digging through Reddit threads, race director emails, Pinkbike reports, YouTube course previews, and Strava segments into a 30‑second AI‑synthesised brief — with sources cited for every claim, and **no guessing** where data is thin.

Built for racers who take preparation seriously. Not a social app. Not a training plan generator. A tactical race‑intelligence tool.

---

## Key Principles

### 🔒 No Guessing
This overrides everything else. Every AI‑generated claim returns structured JSON with mandatory evidence and a confidence score (`high` | `medium` | `low` | `insufficient_data`). Claims with `low` confidence are never rendered. Empty states are features, not failures.

### 🧮 Math First, AI Second
Pacing, fuelling, and weather impact are deterministic calculations from documented formulas. AI is only used for synthesising unstructured text (course descriptions, race reports, competitor profiles).

### 📏 Imperial Display, Metric Storage
All physical quantities are stored in metric (kg, km, m, °C). Imperial is a display‑time conversion only – never stored.

### 🌙 Dark Mode Only
No light theme. One design system to maintain.

---

## Features

### Free Tier (v1)

| Feature | Description |
|---------|-------------|
| **Race input by URL** | Paste any race URL; AI extracts name, date, location, distance, elevation, discipline, GPX link |
| **Course analysis** | GPX parsing with elevation chart, max grade, sustained climbs, technical descents |
| **Pacing strategy** | Segment‑by‑segment effort targets from grade, distance, and rider inputs (FTP, experience) |
| **Fuelling plan** | Carb/hour, sodium/hour, fluid/hour targets from published sports‑nutrition research |
| **Weather integration** | Forecast for race location/date (historical normals shown outside 7‑day window) |
| **Race‑day checklist** | Auto‑generated from race profile, weather, distance – with custom items |
| **PDF export** | One‑page printable brief, jersey‑pocket‑friendly |
| **User dashboard** | Saved races (upcoming / past), days‑until‑race countdown, athlete profile |

### Premium Tier (post‑v1)

- **Race Day Mode** – Wake check, live conditions, gear call (tire pressure, suspension, kit), drop‑bag manifest, pre‑race timeline, mid‑race adjuster for ultras.
- **Competitor Scout with Sandbag Detector** – Scrapes past results, identifies category attendees, flags sandbagging with full source citations.
- **Race Report Capture & Compounding Calibration** – Planned vs. actual comparison; pattern recognition that makes future briefs more accurate the more you race.
- **Offline Race‑Day Mode** – Full offline access to your brief on race day. No signal required.
- **Season Planner** – Add A/B/C races; schedules training emphasis, taper, and recovery.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16 (App Router), React, Tailwind CSS, shadcn/ui |
| **Backend** | Next.js API routes (serverless on Vercel) |
| **Database & Auth** | Supabase (Postgres + Auth + Storage) |
| **AI** | Claude API (Sonnet for synthesis, Haiku for extraction) |
| **Scraping** | Playwright + Cheerio |
| **Weather** | OpenWeatherMap API |
| **GPX** | `gpxparser` |
| **Charts** | Recharts |
| **PDF** | `@react-pdf/renderer` |
| **Offline** | Workbox + `idb` (IndexedDB) |
| **Payments** | Stripe (added later) |
| **Hosting** | Vercel |

---

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (auth)/             # Login, signup, callback routes
│   ├── (dashboard)/        # Protected routes
│   │   ├── dashboard/      # User dashboard
│   │   ├── profile/        # Athlete profile
│   │   └── races/          # Race brief pages
│   └── api/                # API routes
├── components/             # Shared React components
│   ├── ui/                 # shadcn/ui components (restyled)
│   └── recon/              # Recon‑specific components
├── lib/
│   ├── supabase/           # Browser + server Supabase clients
│   ├── units.ts            # Imperial ↔ Metric conversion
│   └── database.types.ts   # Generated Supabase types
└── styles/
    └── globals.css         # Design system + Tailwind
```

---

## Database Schema (Core Tables)

### `profiles`
| Column | Type | Description |
|--------|------|-------------|
| `id` | `uuid` | References `auth.users` |
| `weight_kg` | `numeric` | Stored metric |
| `ftp` | `int` | Functional Threshold Power (watts) |
| `experience_level` | `text` | `beginner` / `intermediate` / `advanced` |
| `unit_preference` | `text` | `imperial` or `metric` (default `imperial`) |
| `tier` | `text` | `free` or `paid` (default `free`) |

### `races`
| Column | Type | Description |
|--------|------|-------------|
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | References `auth.users` |
| `name` | `text` | Race name |
| `race_date` | `date` | Race day |
| `location` | `text` | City, State |
| `distance_km` | `numeric` | Stored metric |
| `elevation_gain_m` | `numeric` | Stored metric |
| `discipline` | `text` | `mtb` or `gravel` |
| `gpx_url` | `text` | GPX file URL |
| `source_url` | `text` | Original race URL |
| `manual_entry` | `boolean` | `true` if manually entered |
| `cached_for_offline_at` | `timestamptz` | When the brief was last cached |

> **All physical units are stored in metric.** Conversion to imperial happens only at display time based on the user’s `unit_preference`.

---

## Design Language

**North Star:** *“Serious tool, almost a secret weapon.”*

- Bloomberg Terminal information density
- Linear.app restraint and precision
- Tactical / aviation‑HUD single‑colour discipline
- **Explicitly avoids** glassmorphism, gradients, giant hero sections, and untweaked shadcn defaults.

**Palette:**
- Background: `#0a0a0a` (near‑black)
- Elevated surfaces: `#121212`, `#181818`
- Text: `#f5f5f5` (primary), `#b8b8b8` (secondary), `#707070` (tertiary), `#4a4a4a` (quaternary)
- Accent: `#ff7a45` – used surgically for critical numbers, primary actions, brand mark
- Borders: `#222222` (line), `#2e2e2e` (line‑2)
- Semantic: `#7dd87d` (success), `#ffb84d` (warn), `#ff6b6b` (danger)

**Typography:**
- Display / body: Inter Tight (light weight at large sizes)
- Numbers / labels: JetBrains Mono with tabular figures (`font-feature-settings: 'tnum' 1, 'zero' 1`)

**Layout:**
- Hairline 1‑px borders
- Generous spacing (24px+ padding, large gaps between sections)
- Tables over card grids for dense data
- Reference codes everywhere (`25HFH-26`, section numbers `01`, `02`)

---

## The Strategic Flywheel

1. **User imports race** → gets brief (Free)  
2. **User uses Race Day Mode** → captures real conditions (Premium)  
3. **User logs race report** → captures planned vs. actual (Premium)  
4. **Future briefs auto‑calibrate** to the user’s actual performance (Premium)  
5. **Aggregated data** feeds Competitor Scout (Premium, anonymised)  

> **The longer you use Recon, the better it predicts you.** That’s the moat.

---

## Build Phases

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Skeleton – Auth, dashboard, profile, manual race entry, units toggle | ✅ Done |
| 2 | GPX + course analysis – Upload, parse, elevation chart, AI analysis | ✅ Done |
| 3 | URL fetcher – Smart AI extraction, GPX auto‑download | ✅ Done |
| 4 | Personalisation – Pacing, fuelling (grounded with sources) | ⏳ Current |
| 5 | Weather + checklist + PDF export | 🔜 |
| 6 | Polish + PWA basics – Mobile responsive, loading/empty states | 🔜 |
| 7 | Premium foundations – Stripe, paywall, season planner | 🔜 |
| 8 | Race Day Mode – Wake check, gear call, drop bags, timeline | 🔜 |
| 9 | Race Report + Calibration – Debrief, patterns, compounding | 🔜 |
| 10 | Competitor Scout + Sandbag Detector | 🔜 |
| 11 | Full offline race‑day mode | 🔜 |

---

## Getting Started

### Prerequisites
- Node.js (LTS)
- Git
- A Supabase project
- Anthropic API key (Claude)
- OpenWeatherMap API key

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/PeterPierson/recon.git
   cd recon
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment variables**  
   Create `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ANTHROPIC_API_KEY=your-claude-api-key
   OPENWEATHERMAP_API_KEY=your-openweather-api-key
   ```

4. **Database setup**  
   Run the SQL migration in your Supabase SQL Editor (see `supabase/migrations/`).  
   Enable Row Level Security (RLS) and create the `profiles` trigger.

5. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000)

---

## What We’re Not Building (Yet)

- Training‑plan generation
- Daily ride / calorie tracking
- Strava/Garmin integration (except HRV/sleep for Race Day Mode)
- Trailforks integration
- Native mobile app
- Team / coach features

These are Tier 3 features and are parked until v1+ ships.

---

## License

**Private** – not open source. Recon is a commercial product under active development.

---

## Credits

Built by [Peter](https://github.com/PeterPierson) – Utah high school MTB racer, 4th at state championship XC, training for the 25‑Hour MTB endurance race at Frog Hollow.

---

*“A tool that feels like an unfair advantage – the kind racers screenshot to send to friends.”*
