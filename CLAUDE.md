# CLAUDE.md

Guidance for AI coding agents working in this repository.

## Project

Appointment Date Calculator: a static web page that clinic staff use to find the dates
to book follow-up appointments. Two tools: **Depo Shot** (a patient's next Depo-Provera
injection window, last shot + 77 to 91 days, and the booking instructions) and
**General** (base date + X to Y days/weeks/months). Protocols other
than Depo (e.g. postpartum) live in the clinic's Notion pages; don't add them here.
Vanilla HTML/CSS/JS, no build, no dependencies.

Read before changing behavior:
- [SPEC-DRIVEN.md](SPEC-DRIVEN.md): requirements and acceptance criteria (source of truth)
- [ARCHITECTURE.md](ARCHITECTURE.md): where things live and why

## Commands

```sh
# Run: open index.html directly, or serve it
python3 -m http.server 5501      # then http://localhost:5501

# Syntax check
node --check script.js

# Date logic tests (re-runs itself in several US time zones)
node tests/run.js

# Check date logic in Node (pure functions don't touch the DOM).
# Use a DST time zone for anything date-related.
TZ=America/Chicago node -e "
const vm = require('vm'), fs = require('fs');
const ctx = { document: { addEventListener() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('script.js', 'utf8'), ctx);
const w = ctx.getInjectionWindow(ctx.parseInputValue('2026-08-20'), ctx.parseInputValue('2026-10-20'));
console.log(ctx.toInputValue(w.start), ctx.toInputValue(w.end), ctx.describeStatus(w));
"  # expect: 2026-11-05 2026-11-19 Opens in 16 days
```

There is no linter or formatter. Run `node tests/run.js` for logic changes (add a case
for each new acceptance criterion), then check the UI by hand against SPEC-DRIVEN.md at
375 px and desktop widths, in both light and dark themes.

## Workflow

1. Behavior change → update SPEC-DRIVEN.md first (requirement + acceptance criteria).
2. Implement in the file that owns it (see ARCHITECTURE.md).
3. Verify the affected acceptance criteria.
4. Update README.md if users would notice the change.

## Rules

- **Clinic wording is protocol.** Text in `#onTimeTemplate` and `#expiredTemplate`
  (appointment types, staff names, "Karen DOES NOT perform Depo follow-ups", reasons,
  internal note) must not be reworded, reordered or "improved". Change it only when the
  user gives new wording, and copy it exactly.
- **Dates:**
  - Never add milliseconds to dates. Use `addDays()`.
  - Never `new Date('YYYY-MM-DD')` or `toISOString()` for calendar dates. Use
    `parseInputValue()` and `toInputValue()`.
  - Display with the `longDate` / `shortDate` formatters (`en-US`).
- **Must open from `file://`.** No ES modules, no `fetch` of local files, no CDN or
  external fonts/scripts, no build step.
- **No patient data handling.** No storage (`localStorage`, cookies), analytics or
  network requests. The one exception is the theme choice: `localStorage` key `theme`
  with `light` or `dark` (REQ-15). Never store anything else, and never anything the
  user typed.
- **Render through templates.** Put markup in `<template>` and fill it with
  `[data-field]` + `textContent`. Don't build HTML strings or use `innerHTML`.
- **Pure logic stays testable.** Date math and copy that depends on it go in top-level
  functions without DOM access, with a case in `tests/run.js`.
- **No browser dialogs.** No `alert` / `confirm`; show errors inline with `showError()`.
- **Style with tokens.** Use the custom properties in `:root`. Status colors go through
  `--accent*` on `.result-box[data-status]`, not per-element overrides.
- Keep accessibility intact: `aria-invalid`, `aria-describedby`, the
  `#resultAnnouncement` live region, `:focus-visible` styles, reduced-motion support.
- **Keep the design as REQ-10 describes it.** "Raspberry" palette (raspberry
  `--primary`, teal `--secondary`, rose neutrals; no new hues; keep status colors off
  the teal fill), sentence-case labels. The futuristic finish is a fixed set: two
  background glows, the glass card, gradients on the button / header / active tool, and
  the status tint and glow on the result box, all through tokens (`--bg-glow-*`,
  `--card-*`, `--*-gradient`, `--primary-glow`). Don't add more glows, gradient text,
  neon outlines, hatch patterns or other patterns besides the dot grid, icon tiles,
  count-ups, staggered or pulsing animations. Motion is
  limited to what REQ-10.3 lists (background drift, result rise, status cross-fade,
  theme reveal, press/hover/focus feedback); the reduced-motion block (and the
  `reducedMotion` check in JS) must turn off anything new.

## Conventions

- UI copy and docs in English; dates in US format (`Nov 5, 2026`).
- JS: 4-space indent, single quotes, `'use strict'`, named function declarations,
  short comments explaining *why*.
- HTML/CSS: 2-space indent. CSS section headers (`/* ===== … */`) are in Spanish; keep
  that style when adding sections.
- Icons: add Lucide paths as a `<symbol id="icon-…">` in the sprite at the top of
  `index.html`, then use `<svg class="icon" aria-hidden="true"><use href="#icon-…"/></svg>`.
- Images: set `width`/`height` attributes, keep them small, and don't upscale screenshots.
- Commits: conventional style (`feat:`, `fix:`, `style:`, `docs:`).
