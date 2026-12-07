# Architecture

How the Appointment Date Calculator is built. For *what* it must do, see [SPEC-DRIVEN.md](SPEC-DRIVEN.md).

## Overview

A static, single-page app: one HTML file, one stylesheet, one script, and a few images.
It holds two tools behind tool cards (ARIA tabs): **Depo Shot** and **General** (base
date + X to Y days, weeks or months). They share the result components (summary strip,
calendar, timeline) and the date helpers.
There is no build step, no framework, no dependencies and no network calls. All work
happens in the browser, and nothing the user enters is stored (the theme choice is the
only value kept, in `localStorage`).

```
┌──────────────────────────── index.html ────────────────────────────┐
│  <form #depoForm>  ──submit / live input──▶  script.js             │
│    date input                    │                                 │
│                                  ├─ validateLastShot()             │
│                                  ├─ getInjectionWindow()  (pure)   │
│                                  ├─ describeStatus/Countdown (pure)│
│                                  ├─ getWindowDays()       (pure)   │
│                                  │                                 │
│  <template> × 7  ◀──clone/fill───┤  renderResult()                 │
│                                  ▼                                 │
│  <section #resultContainer data-status="upcoming|open|expired">    │
│  <p #resultAnnouncement aria-live>  (screen reader summary)        │
│                                                                    │
│  <form #offsetForm>  ──submit / live input──▶  script.js           │
│    base date, from, to, unit     ├─ validateOffset()               │
│                                  ├─ getDateRange()         (pure)  │
│                                  ├─ describeWeekendNote()  (pure)  │
│                                  ▼                                 │
│  <section #dateResultContainer data-status="…">                    │
└────────────────────────────────────────────────────────────────────┘
          styles.css reads data-status and the timeline CSS variables
```

## Files

```
.
├── index.html          Markup: form, result container, icon sprite, result templates
├── script.js           Date logic + UI wiring
├── styles.css          Design tokens, layout, components, responsive and a11y rules
├── tests/run.js        Node checks of the date logic (no dependencies)
├── assets/
│   ├── icon.svg            App icon source (calendar with a check); SVG favicon
│   ├── logo.png            192×192 render of icon.svg: header logo and large favicon
│   ├── favicon-32.png      32×32 render of icon.svg
│   ├── apple-touch-icon.png 180×180, full-bleed (opaque) variant for iOS
│   ├── ov-appt.png         Scheduler screenshot for the PCP appointment (203×125)
│   └── dalila-appt.png     Visit-type screenshot for Dalila's appointment (597×381)
├── SPEC-DRIVEN.md      Requirements and acceptance criteria (source of truth)
├── ARCHITECTURE.md     This file
├── CLAUDE.md           Guidance for AI coding agents
└── README.md           User-facing overview
```

## `index.html`

- **Icon sprite.** A hidden `<svg>` at the top of `<body>` holds Lucide icons as
  `<symbol id="icon-…">`. Icons are used with `<svg class="icon"><use href="#icon-…"/></svg>`;
  stroke and size come from the `.icon` class.
- **Header and footer.** `.app-header` (decorative logo, `h1`, subtitle) and
  `.app-footer` (privacy and scope note) frame both tools.
- **Tool cards.** `.tool-switcher[role="tablist"]` with two `.tool-card[role="tab"]`
  buttons (icon, name, description); each controls a `[role="tabpanel"]` section
  (`#panel-depo`, `#panel-general`). `data-tab` holds the URL hash name (`depo`,
  `general`); `TAB_ALIASES` in `script.js` maps the old `date-calculator` hash.
- **Panels.** Each panel has `.panel-form` (intro sentence + form) and `.panel-result`
  (`.result-empty` placeholder + the result box + its live region). From 960 px the
  panel is a two-column grid; CSS hides `.result-empty` once the result box is shown
  (`:has()`), so no JS is involved.
- **Form.** `#depoForm` (with `novalidate`, since validation is custom) wraps the date
  input `#lastShotDate`, the error `#lastShotError` and the hint `#lastShotHint`.
  Using a real form makes Enter submit without extra key handlers.
- **Result.** `#resultContainer` starts `hidden` and is filled from a template.
  `#resultAnnouncement` is a visually hidden `aria-live="polite"` region.
- **General.** `#panel-general` holds `#offsetForm` (`#baseDate` with a Today
  button and `#baseDateHint`; a fieldset "How long after the start date?" with number
  inputs `#offsetFrom` (Earliest) and `#offsetTo` (Latest), `#offsetUnit` and the
  `#offsetSummary` sentence; one shared `#offsetError`), `#dateResultContainer` and `#dateAnnouncement`. It has no protocol
  text: guidance for other appointment types lives in the clinic's Notion pages.
- **Templates.** All result markup, including the clinic instructions, lives in HTML:

| Template | Used when | Placeholders |
| --- | --- | --- |
| `#onTimeTemplate` | status is `upcoming` or `open` | `data-field="status|start|end|startWeekday|endWeekday|weekendNote"`, summary fields, `data-slot="weekend|calendar|timeline"`; screenshots in `<details class="appt-example">` |
| `#expiredTemplate` | status is `expired` | `data-field="status|deadline"`, summary fields, `data-slot="timeline"` |
| `#rangeTemplate` | General result | `data-field="title|status|start|end|startLabel|endLabel|startWeekday|endWeekday|weekendNote|span*"`, `data-tile="start|end"`, `data-slot="weekend|calendar|timeline"` |
| `#timelineTemplate` | inserted into each `data-slot="timeline"` | `data-field="startLabel|windowLabel|todayLabel"` |
| `#calendarTemplate` | inserted into `data-slot="calendar"` | `data-slot="days"` (the grid) |
| `#calendarDayTemplate` | one per window day, appended to the grid | `data-field="month|day|label"` |

Summary fields (both result templates): `countdownValue|countdownUnit|countdownCaption`
and `sinceShotValue|sinceShotUnit|sinceShotCaption`. New elements were only added around
the protocol text; the protocol wording itself is untouched.

Keeping copy in templates means protocol wording can be edited without touching JS,
and JS never builds HTML strings (no `innerHTML`).

## `script.js`

A classic script loaded with `defer` (not an ES module, because modules don't load
over `file://`). It has two layers.

### Pure logic (top level, no DOM)

| Function | Responsibility |
| --- | --- |
| `startOfToday()` | Today at local midnight. |
| `addDays(date, days)` | Adds calendar days with `setDate`, which is DST-safe. |
| `daysBetween(from, to)` | Whole days between two midnights, rounded to absorb DST's ±1 h. |
| `toInputValue(date)` | Local `YYYY-MM-DD` for the input's `max`. |
| `parseInputValue(value)` | Parses `YYYY-MM-DD` as a local date, or returns `null` for impossible dates (e.g. Feb 30). |
| `getInjectionWindow(lastShot, today)` | Returns `{ start, end, status, daysSinceShot, daysUntilStart, daysUntilEnd }`. |
| `describeStatus(window)` | Status pill text (`Opens in…`, `Open now…`, `Expired…`). |
| `describeCountdown(window)` | Main summary figure: `{ value, unit, caption }`; `value` is `'Today'` on the last day. |
| `describeSinceShot(window)` | Second summary figure: days since the shot, plus weeks when ≥ 7. |
| `getWindowStatus(start, end, today)` | `upcoming` / `open` / `expired`, edges inclusive. Shared by both tools. |
| `getWindowDays(window, today)` | Every day from `window.start` to `window.end` with `isWeekend`, `isToday`, `isPast`, `isStart`, `isEnd`. |
| `addMonths(date, months)` / `addOffset(date, amount, unit)` | Calendar months (clamped to the month's last day) and days/weeks via `addDays`. |
| `isWeekend(date)` / `shiftToWeekday(date, direction)` | Weekend test, and the next (`1`) or previous (`-1`) weekday. |
| `validateOffset({ base, from, to, unit })` | Returns `{ value }` or `{ error, field }`. |
| `getDateRange(value, today)` | Window from the base date: `{ start, end, status, isSingleDay, startDay, endDay, daysSinceBase, daysUntilStart, daysUntilEnd }`. |
| `describeRangeStatus(range)` / `describeRangeCountdown(range)` / `describeOffsetSpan(range)` | Status pill and summary figures for the calculator. |
| `describeWeekendNote(range)` | Weekend warning with the closest weekdays, or `''`. |
| `describeOffsetQuery(rawForm)` | The sentence under the inputs (`Dates 1 to 2 weeks after …`), or `''` when the numbers don't fit. |
| `formatOffset` / `formatOffsetShort` / `getTimelineDays` / `shouldShowCalendar` | Tile labels, timeline label and scale, calendar cutoff (42 days). |
| `describeWindowDay(day)` | Screen reader label for a calendar day (`Thu, Nov 5, 2026, window opens`). |
| `validateLastShot(value, today)` | Returns `{ date }` or `{ error }`. |
| `pluralize(count, word)` / `dayUnit(count)` / `formatWeeks(days)` | `1 day` / `2 days`, `day`/`days`, `14 weeks, 1 day`. |

Constants: `WINDOW_START_DAYS = 77`, `WINDOW_END_DAYS = 91`, `TIMELINE_DAYS = 105`,
`LIVE_UPDATE_DELAY_MS`, `COUNT_UP_MS`, `MAX_OFFSET = 365`, `OFFSET_UNITS`,
`CALENDAR_MAX_DAYS = 42`.
Formatters (all `en-US`): `longDate` (`Nov 5, 2026`), `shortDate` (`Nov 5`),
`weekdayDate` (`Thu, Nov 5, 2026`), `weekdayName` (`Thursday`), `monthName` (`Nov`).

### UI (inside `DOMContentLoaded`)

Init functions, each with its own state: `initTheme()`, `initPrinting()`, `initTabs()`,
`initDepo()` and `initDateCalculator()`. Shared rendering helpers sit below them: `swapResult()`
(replaces the result and sets `data-status`), `hideResult()`, `revealResult()`,
`buildTimeline()` (takes labels and day numbers, so both tools use it),
`buildCalendar()`, `fillFields()` and `setFieldError()`. The only animation code in JS
is the theme switch: `initTheme()` wraps `applyTheme()` in `document.startViewTransition()`
and grows a circle from the button, skipped under reduced motion or when the API is
missing. Everything else is CSS.

Depo Shot:

```
submit ─▶ calculateDepoDates()
            ├─ validateLastShot()
            │    └─ error ─▶ showError(), hideResult(), focus input
            └─ ok ─▶ liveUpdates = true; renderResult() (skipped if already on screen)
                       ├─ getInjectionWindow()
                       ├─ buildResult(): clone template, fillFields(),
                       │    buildCalendar() and buildTimeline() into their slots
                       ├─ swapResult(): replaceChildren(), data-status
                       ├─ announcement text for screen readers
                       └─ first reveal only: revealResult()

input (debounced, after first valid result) ─▶ updateFromInput()   no focus change
Esc in the form ─▶ resetForm()                 clears everything, live updates off
visibilitychange ─▶ refresh input max, updateFromInput() if a result is shown
```

General:

```
submit / input (debounced after the first result) ─▶ calculate(live)
            ├─ validateOffset() ─▶ error on the failing field
            └─ renderRange() ─▶ getDateRange(), buildRangeResult(), swapResult()
Esc in the form ─▶ resetForm()                 base date back to today, numbers cleared
```

`fillFields(root, values)` sets `textContent` on every `[data-field]` element, so
values are never parsed as HTML.

## Date handling

These rules prevent the off-by-one bugs this app had before:

1. **Parse locally.** `new Date('2026-08-20')` is UTC midnight and can be the previous
   day locally. Use `parseInputValue()`.
2. **Add calendar days, not milliseconds.** `date + 77 * 86400000` lands at 23:00 the day
   before when a DST "fall back" is crossed. Use `addDays()`.
3. **Format "today" locally.** `toISOString()` is UTC and returns tomorrow's date in the
   US evening. Use `toInputValue()`.
4. **Compare midnights.** Both today and the window dates are local midnights, so
   `<` / `>` comparisons are exact.

## `styles.css`

Sections, in order: tokens and reset → background → card and header → tool switcher →
panels and empty state → form controls → result → calendar → timeline → instructions →
badges → micro-interactions → responsive, print and accessibility. Section headers are in Spanish.

- **Style.** Work tool with a bold "Nebula" look (REQ-10): near-black indigo `--bg`,
  violet `--primary` for actions, links, focus and the active tool, cyan `--secondary`
  for module headings, date labels and calendar weekday names, and magenta only in
  light effects (`--neon-*`). Modules inside the result (summary, date tiles, calendar,
  steps) sit on the translucent `--panel-bg`, never on a cyan fill, so green and blue
  status colors stay apart from the cyan.
- **Background.** A fixed, decorative `.backdrop` in `index.html` holds `.aurora`
  (three radial glows, `--aurora-1/2/3`, drifting on a 30 s loop) and `.horizon`, a
  line grid (`--grid-line`) tilted in perspective and masked toward the top. Its inner
  `.horizon-grid` is one grid step taller than the box and moves exactly one step per
  loop, so the loop never jumps. Both animate `transform` only.
- **Glass card.** `.app-card` uses a translucent `--card-bg` with `backdrop-filter`, a
  `--card-highlight` inset top edge and `--card-elevation` (shadow plus a violet glow).
  Its `::before` is the light border: a conic gradient turned by the
  `@property --border-angle` and cut down to 1 px with a mask. An
  `@supports not (backdrop-filter)` fallback paints `--surface` instead.
- **Header and tools.** The header sits inside the glass with a gradient hairline
  under it; the `h1` uses `--title-gradient` as clipped text (solid color without
  `background-clip: text`). The tool switcher is a segmented control: its `::before`
  is the indicator (`--indicator-bg`), moved under the selected tab with
  `:has(.tool-card:last-child[aria-selected="true"])`; without `:has` the selected tab
  paints its own fill.
- **Gradients.** `--primary-gradient` (violet → cyan) on `.btn`, the selected tool's
  icon tile, the empty-state core and the step number circles, all with
  `--primary-ink` text. Every gradient stop meets AA with the text on it.
- **Status neon.** `.result-box` layers a top-down `--accent-bg` fade over `--surface`,
  a neon line (`::before`) along its top and glows made with
  `color-mix(in srgb, var(--accent) var(--glow-mix), transparent)`; `--glow-mix` is
  lower in the light theme. Summary figures, the highlighted date tile, window-edge
  days, the timeline window and the today marker glow the same way. Everything reads
  the `@property`-registered accents, so a status change cross-fades.
- **Motion (REQ-10.3).** Ambient: aurora, horizon grid, card border, empty-state orbit.
  On a result: the children of `.result-content` rise in with a `--i`-based delay
  (40 ms steps, set with `:nth-child`), and `countUp()` in `script.js` counts integer
  `.summary-value`s up over `COUNT_UP_MS`, stopping if the element was replaced. Status:
  the pill's dot pulses while `open`, today's calendar ring and the timeline marker's
  halo pulse. Feedback: the button's light sweep (`::after`), `:active` scale, tool
  hover lift, focus rings easing in. The reduced-motion block turns every animation
  and transition off, and `countUp()` returns early when `reducedMotion` matches.
- **Print.** `@media print` drops the backdrop, the card border, neon lines, shadows,
  glows, gradient text and all animation.
- **Tokens.** Everything themable is a custom property on `:root`: background and
  surfaces, `--primary` (violet), `--secondary` (cyan), the neon and aurora colors,
  gradients, text colors, radii, and status colors (`--success` green, `--info` blue,
  `--error` red, `--warning` amber, each with `-bg` and `-border` variants).
- **Themes.** Dark tokens on `:root`; `:root[data-theme="light"]` redefines them, with
  darker status colors so text stays AA on white. Components never branch on the theme.
  A small inline script in `<head>` sets `data-theme` before the first paint from the
  saved choice or the device setting (`resolveTheme()` in `script.js` is the same rule,
  tested in Node). `initTheme()` wires the header button, saves the choice under the
  `theme` key, updates the `theme-color` meta and follows the device until a choice is
  saved.

## Language (REQ-17)

- **Strings.** Every visible or announced string is in `STRINGS.en` / `STRINGS.es` at
  the top of `script.js`. `t(key, params)` fills `{name}` placeholders and uses a
  `key_one` variant when `params.count` is 1 (Spanish "queda 1 día" / "quedan 4 días").
  Unit words come from `UNIT_WORDS` and `SHORT_UNITS` (Spanish plurals aren't "+s").
  The `protocol*` keys are clinic protocol in both languages.
- **State.** `currentLang` is a top-level `let`, changed only by `setLanguage()`. The
  pure functions read it through `t()`, so tests switch with `app.setLanguage('es')`.
  `resolveLanguage(saved, navigator.language)` picks the start language; the `<head>`
  script mirrors it to set `<html lang>` before the first paint.
- **Markup.** Static copy carries `data-i18n="key"` (sets `textContent`) or
  `data-i18n-attr="attribute:key …"`. Copy with markup inside (a `<kbd>`, a
  `<strong>` date) is split into spans. `applyLanguage()` translates the document and
  the `<template>` contents, so results cloned later are already in the right language.
- **Switching.** The header button saves `lang`, calls `applyLanguage()` and then every
  function in `languageListeners`: the theme button's name, and each tool re-validating
  a shown error, refreshing the query sentence and redrawing a shown result (focus is
  not moved).
- **Dates** use the `en-US` formatters in both languages (REQ-17.4).
- **Printing.** `@media print` hides everything but the active result; `initPrinting()`
  switches to the light theme and opens the screenshot `<details>` on `beforeprint`, and
  restores both on `afterprint`.
- **Status theming.** `.result-box` defines `--accent`, `--accent-bg` and
  `--accent-border`. `[data-status="upcoming"]` and `[data-status="expired"]` remap them,
  and every status-colored element (icon, pill, callout, timeline window, border) reads
  `--accent`. A new status only needs a new remap.
- **Timeline.** Positions come from three unitless fractions set by JS: `--today`,
  `--window-start` and `--window-end`. The **Today** label uses
  `translate: calc(var(--today) * -100%)` so it's left-aligned at the start, centered in
  the middle and right-aligned at the end, and never overflows.
- **Badges.** `.badge-pcp` (`#33CC33`) and `.badge-dalila` (`#FF009A`) match the colors
  of the clinic's scheduling system, with dark text for contrast.
- **Inputs.** `.field-input` styles date, number and select inputs alike (hover,
  focus ring, red border when `aria-invalid`).
- **Appointment screenshots** are never scaled above their natural size (stays sharp)
  and link to the full-size image.
- **Calendar.** Two 7-column grids (weekday header + days); JS sets
  `grid-column-start` on the first day so it falls under its weekday, plus
  `data-weekend|today|past|edge` flags.
- **Responsive.** One breakpoint at 480 px. The date tiles use
  `repeat(auto-fit, minmax(150px, 1fr))` and stack on narrow screens; the summary strip
  stacks too.
- **Tool switcher.** A segmented control: the selected tool gets `--primary-bg`, a
  `--primary-border` and its name in `--primary`.
- **Accessibility.** `[hidden]` is forced to `display: none`, `:focus-visible` rings on
  all controls, and `prefers-reduced-motion` turns off every animation and transition.

## Constraints and trade-offs

| Decision | Why |
| --- | --- |
| No framework or build | One screen and one input; plain files open anywhere, including from disk. |
| Classic script, not modules | ES modules are blocked over `file://`. |
| Copy in `<template>`, not JS | Clinic wording is edited in one place, and rendering stays safe. |
| `Intl.DateTimeFormat('en-US')` | Fixed US output regardless of the browser's locale. |
| No persistence or analytics | Avoids handling patient data entirely. The theme choice (`light`/`dark` under `theme`) is the one deliberate exception. |
| Inline theme script in `<head>` | `script.js` is deferred, so applying the theme there would flash the wrong colors on load. The inline script is the only inline JS. |
| Tests in plain Node | `tests/run.js` loads `script.js` in a `vm` context (the pure functions have no DOM access) and re-runs itself in several US time zones. No framework, so no dependencies. UI behavior is still checked by hand. |
| Debounced live updates | Typing a year in a date input passes through values like `0002`; waiting 400 ms avoids flashing results for them. |
| PNG icons rendered from `icon.svg` | One source for every icon size. To regenerate after editing the SVG, render it at 512 px with headless Chrome (it ignores smaller window sizes), then scale down with macOS `sips`: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --default-background-color=00000000 --force-device-scale-factor=1 --window-size=512,512 --screenshot="$PWD/icon-512.png" "file://$PWD/assets/icon.svg"`, then `sips -z 192 192 icon-512.png --out assets/logo.png` (and 32 for `favicon-32.png`). For `apple-touch-icon.png` (180), first remove the background `rect`'s `rx` so the image is opaque. |
