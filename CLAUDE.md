# CLAUDE.md

Guidance for AI coding agents working in this repository.

## Project

Depo Shot Scheduler: a static web page that clinic staff use to find a patient's next
Depo-Provera injection window (last shot + 77 to 91 days) and the booking instructions.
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

There is no test suite, linter or formatter. Verify changes against the acceptance
criteria in SPEC-DRIVEN.md, and check the page at 375 px and desktop widths.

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
  network requests.
- **Render through templates.** Put markup in `<template>` and fill it with
  `[data-field]` + `textContent`. Don't build HTML strings or use `innerHTML`.
- **No browser dialogs.** No `alert` / `confirm`; show errors inline with `showError()`.
- **Style with tokens.** Use the custom properties in `:root`. Status colors go through
  `--accent*` on `.result-box[data-status]`, not per-element overrides.
- Keep accessibility intact: `aria-invalid`, `aria-describedby`, the
  `#resultAnnouncement` live region, `:focus-visible` styles, reduced-motion support.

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
