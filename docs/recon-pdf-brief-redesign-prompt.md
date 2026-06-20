# Recon — PDF brief: lap fix + course-anchored fueling + foldable pocket redesign (for Claude Code)

Re-read `CLAUDE.md`. This reworks the PDF brief, which is becoming a real physical artifact —
racers will print these, carry them, and leave them at venues — so it must be accurate, look like
a personal race plan (not a flyer), and fold down to pocket size. Reuse the existing PDF route and
`@react-pdf/renderer` from Phase 5; don't start a new PDF system. Show me your plan in plan mode
and wait for approval — especially the fold/panel map.

There are three parts, in priority order.

---

## 1. Bug fix (priority): laps don't affect the PDF

The PDF still shows pacing and times for a single lap. The web brief already had this fixed in
Phase 6 (laps added to the input signature; total time multiplied by lap count; fueling walks the
full repeated course). The PDF clearly reads the old single-lap path and never got that fix.

- Feed the PDF the same multi-lap totals the web brief uses: total distance, the lap-multiplied
  total-time range, and the full-race fueling (intake spread across the whole multi-lap distance/
  duration), not one lap.
- Reuse the existing computed plan from the web side — do not recompute in the PDF, and do not
  diverge from what the web brief shows. The PDF and the web page must agree.
- Verify with a lapped race (e.g. ~10 mi × 3): the PDF total time is ~3× the one-lap time and the
  fueling totals reflect the full distance.

## 2. Course-anchored fuel + pacing timing

Make the fueling read as a plan tied to the course, not just a time list. Show BOTH:
- **Anchored to the terrain:** place each fuel event on the elevation profile at its distance
  position (a marker on the profile where the intake happens). And in the fuel list, show a small
  incline glyph indicating the terrain at that point — derived from the grade at that distance
  (a rising line for uphill, falling for downhill, flat for flat). Do NOT name or number climbs
  ("Climb 3") — just show the terrain shape rising/falling. The racer reads "fuel here, on this
  kind of terrain" from the picture.
- **Time + distance:** keep the elapsed-time mark and the distance for each event alongside the
  incline glyph.

Use data you already have: the fueling timeline (time + distance markers) and the GPX
profile/grade. No AI, no recompute.

## 3. Redesign as a foldable, pocketable race card

Redesign the PDF so a single printed sheet folds down to pocket size, with room for the racer to
write.

**Fold + format:**
- A single sheet (Letter or A4) that folds into panels and ends up pocket-sized (roughly a
  quarter-fold ~4.25×5.5 in, or a tri-fold — propose what works best).
- **Show me the fold scheme and a panel-imposition map in your plan** (which panel sits where on
  the sheet, and which side, so it reads in the right order once folded). This is the part most
  likely to go wrong — a sheet that folds into the wrong reading order is useless. Include light
  fold-line guides on the print.
- Note the single-sided vs double-sided tradeoff: single-sided is easier to print and fold at
  home but fits less; double-sided fits more but the back-panel imposition must be correct. Pick
  one and justify it.
- Compact, not edge-to-edge full-page sprawl — it should clearly be a pocket card, not a full
  document.

**Panels / content (fit across the folded panels):**
- A front face: race name, date, ref code, and the contour mark + ridewithrecon.com kept SUBTLE
  (this is the found-object face — quiet credit, not a sales pitch).
- Course: the multi-lap-aware elevation profile + key metrics + main climbs.
- Pacing: the multi-lap total-time range + key segment efforts, condensed.
- Fuel-on-course: the profile with fuel markers + the time/distance/incline list from Part 2.
- Weather + checklist: condensed, if there's room.
- **Pre-race notes:** a genuinely blank or lightly-lined panel with room to hand-write a personal
  pre-race brief / intentions.
- **Post-race notes:** a blank/lined panel for a post-race debrief.
  (The note areas must have real writing room — they're the point of the fold, not an afterthought.)

**Style:**
- Print-friendly: light background, dark text, accent `#ff7a45` used sparingly, brand type
  (Inter Tight / JetBrains Mono, Helvetica fallback). Keep the dark UI out of print.
- Reads like a racer's personal plan card, not a brochure. Branding is a whisper.
- Omit any section cleanly if its data is missing (don't print an empty box).

---

## How to work with me
- Plan mode first. Show: (a) exactly how laps now flow into the PDF, (b) the fuel-on-profile
  approach, and (c) the fold scheme + panel-imposition map. Wait for approval.
- Reuse the existing PDF route, `@react-pdf/renderer`, and the already-computed brief data. No
  recompute, no AI.
- Before declaring done: a 3-lap race PDF shows ~3× time and full-distance fueling; fuel events
  appear on the elevation profile with incline glyphs plus time/distance; the sheet folds to
  pocket size in correct reading order with fold guides; pre- and post-race note areas are
  writable; it prints clean on light background; and branding is subtle. Then commit and push.

When you've read this, outline your plan, including the fold/panel-imposition map.
