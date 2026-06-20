# Recon — PDF pocket card v2: legibility-first redesign (for Claude Code)

Re-read `CLAUDE.md`. This revises the foldable PDF race card based on a real print test. The card
printed too big, too sparse, and the text was barely readable on a home printer. This redesign
fixes that. Reuse the existing PDF route and `@react-pdf/renderer`. Show me your plan in plan
mode — especially the fold/assembly map and the type sizes — and wait for approval.

**The #1 priority is legibility.** Every other choice serves it. If something can't be both small
and readable, readability wins and the content gets condensed.

---

## 1. Legibility (top priority)

The printed text was too small and too thin to read.
- Make text BOLDER. Use heavier font weights for the content that matters (times, efforts, fuel,
  labels), not thin gray text.
- Make text CENTERED where it reads better as a glance card (the outer glance faces especially).
- Set print-safe minimum sizes: body text no smaller than ~8–9pt, and the key glance numbers
  (total time, per-lap time, carb/hr) LARGE and bold. No tiny 6–7pt gray text anywhere a racer
  needs to read it mid-effort.
- Use the built-in fonts (Helvetica / Helvetica-Bold, Courier) — no remote font fetch (that's
  what broke generation before). Use the Bold variant for emphasis.

## 2. Size + density

- Target folded packet ~3 × 4 inches (jersey-pocket sized, but still legible). Don't go to
  2 × 3.5 if it forces text too small to read — legibility was the stated priority.
- Fix the "empty/sparse" feel by CONDENSING, not by enlarging panels: show fewer things, bigger.
  The outer glance faces carry only essentials; detail moves inside. Panels should feel full and
  intentional, not like a small table floating in white space.
- Condense the pacing table: on the glance face, show the key efforts only (the total time, the
  per-lap time, and the handful of decisive segments/climbs), not a 20-row table. Full detail can
  live inside if needed.

## 3. Restructure — glance info outside, detail inside

This is the main structural change. When the card is folded, the two OUTER faces must be readable
without unfolding:
- **Outer face A — PACING glance:** total time range (large, bold), the per-lap time, and the key
  efforts in big readable type. A small elevation profile is fine if it stays legible.
- **Outer face B — FUEL glance:** carb/hr (and fluid/sodium) targets and the key fuel timeline
  events (with the terrain incline glyphs + time/distance), big and bold. The fuel-on-profile
  mini-marker view if it fits legibly.
- **Inside (revealed on unfolding):** full course detail, weather, checklist, and the pre-race and
  post-race note areas. The notes and checklist are tucked inside the packet; pacing and fuel are
  what you see folded.

## 4. Assembly aid (make them easy to fold)

These get printed and folded repeatedly, so make folding foolproof:
- Add a small orientation/assembly reference in a corner: a tiny numbered fold-order guide
  (fold ① then ②), light fold arrows, and a clear "FRONT" / cover indicator so it's obvious which
  way is up and the same fold works every time.
- Keep the light dashed fold-guide lines on the fold axes.
- Keep a small printed instruction for duplex: "Print double-sided, flip on short edge" (matching
  whatever flip your imposition assumes), placed in a margin where it won't be cut off.

## 5. Carry-over correctness (don't regress)

- **Per-lap pacing label:** for a lapped race, the segment/effort info is one lap, clearly labeled
  "PER-LAP PACING," and the total time = per-lap × lap count. Single-lap races just say "PACING."
- **Fueling spans the FULL multi-lap distance/duration** (you fuel across all laps), unlike pacing
  which is per-lap. Confirm the fuel timeline and totals cover the whole race, not one lap.
- Reuse the already-computed brief data; no recompute divergence from the web brief, no AI.

---

## How to work with me
- Plan mode first. Show me: (a) the new fold scheme + panel-imposition map with the outer glance
  faces and inner detail/notes clearly placed, (b) a simple assembly/orientation diagram of how it
  folds, and (c) the actual type sizes and weights you'll use for the glance faces. Wait for
  approval — the imposition and legibility are what I'll check.
- Reuse the existing PDF route, `@react-pdf/renderer`, built-in fonts, and computed data.
- Before declaring done: the card prints legibly (bold, centered, print-safe sizes) on a home
  printer; folds to ~3×4 with pacing and fuel readable WITHOUT unfolding; course/weather/checklist/
  notes are inside; the corner assembly guide + duplex instruction are present; per-lap pacing is
  labeled and fueling spans the full race; and it generates without errors. Then commit and push.

When you've read this, outline your plan with the fold/imposition map, the assembly diagram, and
the glance-face type sizes.
