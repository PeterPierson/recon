# Recon — Landing page + brand icon (for Claude Code)

Before writing any code, read `CLAUDE.md` and the `frontend-design` skill at
`/mnt/skills/public/frontend-design/SKILL.md` (this is design work — read it). Then re-look at
`docs/recon-v5.jsx` for the brand language. Show me your plan in plan mode and wait for approval.

This builds Recon's public landing page (the front door for logged-out visitors) and wires in the
new brand icon. Recon is live with the full v1 product; this is additive and must not break auth,
the app, or the legal pages.

---

## Part 1 — wire in the new brand icon

I've added new icon files to `public/icons/`: `icon-192.png`, `icon-512.png`,
`apple-touch-icon.png`, `favicon-32.png`, `favicon-16.png`, and `icon.svg` (a contour mark — the
brand logo). Replace the placeholder "R" icon everywhere:
- The PWA manifest already references `icon-192.png` / `icon-512.png` — confirm they now resolve
  to the new files (same `512` works for the maskable entry; the mark sits within the safe zone).
- Wire the favicon (`favicon-32.png` / `favicon-16.png` and/or `icon.svg`) and the
  `apple-touch-icon` into the app metadata / `<head>`.
- Use the contour mark as the logo in the site header and the landing page, replacing the current
  text-only wordmark treatment if appropriate (mark + "Recon").

## Part 2 — the landing page

### Routing
- The root `/` currently sends logged-out users to login. Change it so: logged-in users still go
  to `/dashboard`; logged-out visitors see the landing page. The landing page is PUBLIC — make
  sure auth middleware doesn't gate it (same as the legal pages).
- Clear calls to action: "Get started" / "Sign up" → signup, and a "Log in" link → login.

### What the page communicates
Recon's actual story, in the brand's confident, clipped coach voice (no marketing fluff, no
exclamation points, specific over vague):
- What it is: race intelligence for MTB and gravel — paste a race, get a sourced brief.
- The differentiator up front: no guessing. Every claim is sourced and confidence-tiered;
  thin data shows nothing rather than a confident-sounding guess. This is the thing that sets
  Recon apart — lead with it.
- The process, walked through as the spine of the page: a race goes in (URL, GPX, or manual) →
  deterministic course analysis + elevation → calibrated pacing → research-grounded fueling →
  weather read → checklist → a printable one-page brief.
- Who it's for: MTB (XC, marathon, ultra) and gravel racers.
- A closing CTA to sign up.

### Design + motion
- On-brand v5: near-black, single orange accent used sparingly, Inter Tight + JetBrains Mono,
  hairline borders, tabular figures, mono uppercase labels, dense and precise. Explicitly NOT a
  glossy generic startup page — it should read like a serious instrument.
- A clean, fast, mostly-static page with GOOD scroll-driven motion: sections reveal and animate
  as the user scrolls through the process steps. Tasteful, not busy.
- Scroll moments MAY use 3D (three.js), but only on-brand motifs that fit Recon: a route line
  drawing across terrain, an elevation profile building, contour topography, HUD-style data
  readouts materializing. No generic floating shapes. The 3D serves the story.

### Performance + accessibility (hard requirements)
- The page MUST fully work and look good with NO JavaScript-driven 3D at all. Build the static,
  content-complete page first; the 3D/scroll motion is a progressive enhancement layered on top.
- Any three.js must be dynamically imported, client-only, and lazy-loaded so it never blocks
  first paint or bloats the initial bundle.
- Provide a clean static fallback for mobile and for users with `prefers-reduced-motion` — do
  not run heavy 3D on phones; your users are often on phones. Respect reduced-motion everywhere.
- Keep a performance budget in mind: a janky or slow hero is worse than a clean static one. If a
  scroll effect can't be smooth, simplify it.
- Mobile-first responsive; the page must be excellent at phone width.

### Footer + links
- Footer links to `/privacy` and `/terms`, and the log-in / sign-up actions.

---

## How to work with me
- Plan mode first; show the page structure, the routing change, the icon wiring, and where (and
  whether) 3D is used vs static; wait for approval.
- Explain the 3D approach and its fallback plainly.
- Don't break existing auth, the app, or the legal pages. No migration expected.
- Before declaring done: logged-out visitors see the landing page at `/`; logged-in users still
  go to `/dashboard`; the page tells Recon's story clearly in the brand voice; the new contour
  icon shows as favicon, app icon, and logo; the page is fully functional and good-looking with
  3D disabled and on mobile and with reduced-motion; scroll motion is smooth where present; and
  footer links to the legal pages work. Then commit and push (deploys to ridewithrecon.com).

When you've read the docs and the frontend-design skill, outline your plan, including exactly
where you'd use 3D and how the no-JS / mobile / reduced-motion fallback works.
