# Appointment Date Calculator — Specification

This is the source of truth for what the app does. Behavior changes start here:
update the spec, then the code, then verify against the acceptance criteria below.

- **Status:** Implemented
- **Last updated:** 2026-12-07 (English and Spanish, with a language button: REQ-17)
- **Related:** [ARCHITECTURE.md](ARCHITECTURE.md) (how it's built), [README.md](README.md) (how to use it)

## 1. Purpose

**Appointment Date Calculator** helps clinic scheduling staff find the right dates to
book follow-up appointments. It has two tools: **Depo Shot** and **General**.

Clinic scheduling staff need to know when a patient's next Depo-Provera injection
is due and how to book it. Counting weeks on a calendar by hand is slow and error-prone.
The app takes the date of the last injection and returns the due window plus the
exact booking instructions for that situation.

The second tool, **General**, answers the general version of the same question:
"X to Y days, weeks or months after a date, when is that?" It replaces an external
add-days website. Protocol-specific guidance (e.g. postpartum) lives in the clinic's
Notion pages, not in this app.

### Users

- **Primary:** front-desk and scheduling staff at the clinic.
- **Context:** used during phone calls or check-in, on desktop and on phones.

### Non-goals

- Storing patient data. Nothing the user enters is saved, sent or logged; the app is
  fully client-side. The only things kept in the browser are the theme and language
  choices (REQ-15, REQ-17).
- Clinical decision-making beyond the 11–13 week rule. The app is a scheduling aid.
- Protocols other than Depo (postpartum, etc.). The General tool only does the date
  math; the guidance stays in the clinic's Notion pages.
- Booking appointments. Staff book in the clinic's scheduling system.
- Other languages and date formats. The UI is in English and Spanish; dates stay in
  US format in both (REQ-17.4).

## 2. Glossary

| Term | Meaning |
| --- | --- |
| Last shot | Date of the patient's most recent Depo-Provera injection, entered by staff. |
| Window | Dates on which the next injection can be given: last shot + 77 days to last shot + 91 days, inclusive. |
| Today | The device's current local date (time of day ignored). |
| PCP | Primary Care Provider. |
| 15M-OV/FU | 15-minute Office/Follow-Up visit appointment type. |
| 30M-FP | 30-minute Family Planning Education appointment type. |
| Base date | The date the General tool counts from: past, today or future. |
| Offset | The amount added to the base date: a number or range of days, weeks or months. |

## 3. Requirements

### REQ-1 — Window calculation

- **REQ-1.1** Window start = last shot + **77 days** (11 weeks).
- **REQ-1.2** Window end = last shot + **91 days** (13 weeks).
- **REQ-1.3** Days are calendar days in the device's local time zone. Results must
  not shift by a day when the window crosses a daylight saving change.
- **REQ-1.4** Dates are shown in US format: `Mon D, YYYY` (e.g. `Nov 5, 2026`).
- **REQ-1.5** Window dates also show the day of the week, because the clinic does not
  book on weekends: the date tiles show it as a line above the date (`Thursday`), and
  inline text and announcements use `Thu, Nov 5, 2026`.

### REQ-2 — Status

Today is compared with the window to pick exactly one status:

| Status | Condition | Status text |
| --- | --- | --- |
| `upcoming` | today < start | `Opens in N days` |
| `open` | start ≤ today ≤ end | `Open now · N days left`, or `Last day is today` when today = end |
| `expired` | today > end | `Expired N days ago` |

- **REQ-2.1** Both window edges are inclusive: day 77 and day 91 are `open`.
- **REQ-2.2** Counts use singular for 1 (`1 day`) and plural otherwise.
- **REQ-2.3** Each status has its own color: `upcoming` = blue (info),
  `open` = green (success), `expired` = red (error). Status-colored elements sit on
  neutral surfaces, never on the cyan secondary fill, so green and blue stay apart from
  the cyan (REQ-10.1).
- **REQ-2.4** Under the heading, a summary strip shows two figures at a glance:

| Status | Main figure | Caption |
| --- | --- | --- |
| `upcoming` | `N days` | `until the window opens` |
| `open` | `N days` | `left in the window` |
| `open`, today = end | `Today` | `is the last day of the window` |
| `expired` | `N days` | `past the deadline` |

  The second figure is `N days` `since the last shot`, followed by the same span in weeks
  when it is 7 days or more (`since the last shot · 14 weeks, 1 day`).
- **REQ-2.5** When the window is upcoming, the start date tile is highlighted; when it is
  open, the end date tile is highlighted.
- **REQ-2.6** Weekends work as in the General tool (REQ-12.6, REQ-12.7): a date tile on a
  weekend shows its weekday in the warning color, and for `upcoming` and `open` a note
  under the tiles gives the closest weekday inside the window.

### REQ-3 — Instructions for `upcoming` and `open`

Heading **Next Injection Window**. Shows the start and end dates, then:

1. **Reason:** Depo Follow-Up.
2. **Schedule with PCP:** `15M-OV/FU (Office/FU visit)`, with the scheduler screenshot.
3. **Schedule with Dalila:** `30M-FP (Family Planning Education)`, with the warning
   **"Karen DOES NOT perform Depo follow-ups"** and the visit-type screenshot.
4. **Internal Note:** Dalila will convert this appointment into a 15M-FP.

- **REQ-3.1** Each screenshot sits in a collapsed **Show example** section, so the four
  steps fit on one screen. Opening it shows the screenshot, which still links to the
  full-size image. The protocol wording above doesn't change.

### REQ-4 — Instructions for `expired`

Heading **Time Window Expired**. Shows the missed deadline (window end), the callout
**"Treatment must be restarted."**, then:

1. **Schedule with:** PCP (Primary Care Provider).
2. **Appointment Type:** `15M-OV/FU (Office/FU visit)`.
3. **Reason:** Initial Depo Shot.

> The wording in REQ-3 and REQ-4 is clinic protocol. Change it only when the clinic's
> protocol changes, and copy the new wording exactly.

### REQ-5 — Timeline

- **REQ-5.1** A horizontal track runs from the last shot (day 0) to day 105 (15 weeks),
  with a faint tick at every week.
- **REQ-5.2** The window (days 77–91) is highlighted in the status color. Days 92–105
  are marked as overdue with a flat light-red band.
- **REQ-5.3** A **Today** marker shows days since the last shot, clamped to the track
  when today is past day 105. Its label reads `Today · day N` with the real N, even
  when the marker is clamped.
- **REQ-5.4** Labels: `Last shot · Mon D` at the start and `11–13 wks` under the window.
- **REQ-5.5** The timeline is decorative for assistive tech; the same information is
  announced as text (see REQ-7.3).

### REQ-6 — Input and validation

- **REQ-6.1** Input is a native date picker; its maximum is today (local date).
- **REQ-6.2** Calculation runs on button click or Enter.
- **REQ-6.3** Errors appear inline below the input, the previous result is hidden,
  and focus returns to the input:

| Input | Message |
| --- | --- |
| Empty or incomplete | `Please select the date of the last injection.` |
| Not a real calendar date | `Please enter a valid date.` |
| After today | `The last injection date can’t be in the future.` |

- **REQ-6.4** Editing the input clears the error.
- **REQ-6.5** No browser dialogs (`alert`, `confirm`) are used.
- **REQ-6.6** After the first valid calculation, editing the date recalculates on its own
  (after a short pause, so typing a year doesn't flash results for year 0002). An empty
  or incomplete date hides the result without a message; a complete date that fails
  REQ-6.3 shows its error and hides the result, without moving focus.
- **REQ-6.7** **Esc** in the form clears the date, the error and the result, and turns
  automatic recalculation off until the next valid calculation.
- **REQ-6.8** When the page becomes visible again (e.g. the tab was left open overnight),
  the input maximum is moved to the new today and a shown result is recalculated.

### REQ-7 — Accessibility

- **REQ-7.1** All controls work with the keyboard and show a visible focus ring.
- **REQ-7.2** The input is marked `aria-invalid="true"` while an error is shown, and is
  described by the error and the hint text.
- **REQ-7.3** A polite live region announces a one-line summary of each result.
- **REQ-7.4** Animations and transitions are disabled when the user prefers reduced
  motion.
- **REQ-7.5** Text meets WCAG AA contrast, including the appointment badges, in both
  themes.
- **REQ-7.6** The page follows the device theme: dark by default, light when
  `prefers-color-scheme: light`.

### REQ-8 — Platform

- **REQ-8.1** Works by opening `index.html` directly from disk (`file://`), with no
  build step, server, dependencies or network access.
- **REQ-8.2** Layout works from 320 px wide phones to desktop without horizontal scroll.
- **REQ-8.3** Date input text is at least 16 px so iOS doesn't zoom on focus.

### REQ-9 — Window calendar

- **REQ-9.1** For `upcoming` and `open`, a calendar shows the 15 days of the window in a
  7-column grid (Sunday first), each day under its weekday.
- **REQ-9.2** Weekends are dimmed. The first and last day are highlighted in the status
  color. When the window is open, today has a ring and days already past are struck out.
- **REQ-9.3** The month is shown on the first day and on the 1st of a month.
- **REQ-9.4** Each day has a screen reader label, e.g. `Thu, Nov 5, 2026, window opens`.

### REQ-10 — Visual style and motion

The page is a work tool with a bold, futuristic "Nebula" look: neon light, glass and
gradients around the content, while the content itself (text, dates, statuses) stays
crisp and readable. Style is free within the rules below.

- **REQ-10.1** "Nebula" palette and finish:
  - **Background:** near-black indigo (`#07071a`) in the dark theme, a cool silver-lilac
    (`#f4f4ff`) in the light theme. Behind the card, a soft aurora of three blurred
    glows (violet, magenta, cyan) and a thin line grid in perspective, like a horizon,
    fading upward.
  - **Primary, electric violet** (`#a78bfa` dark / `#6d28d9` light): links, focus rings,
    the active tool. Main buttons, the active tool indicator, step numbers and the page
    title use the **violet → cyan** gradient. Magenta is only used in glows.
  - **Secondary, cyan** (`#22d3ee` dark / `#0e7490` light): module headings, date labels
    and calendar weekday names.
  - **Glass card** with a thin animated gradient border (violet → cyan → magenta) and a
    faint outer glow. Browsers without blur get a solid card.
  - **Status neon:** the result box has a status-colored line along its top, a status
    tint fading into the card and a glow in the status color. Summary figures glow in the
    status color. The highlighted date tile, window edges in the calendar and the
    timeline window glow in the status color.
  - Status colors only for status (REQ-2.3). The clinic badge colors stay as they are.
  - All text meets WCAG AA (4.5:1) in both themes, including on every gradient stop.
    Gradient text has a solid-color fallback.
  - Printing drops glows, glass, gradients, borders and animation (plain white page,
    dark text).
- **REQ-10.2** Labels and headings in sentence case (no all-caps letter-spaced labels).
  Figures use tabular numbers.
- **REQ-10.3** Motion. Allowed:
  - Ambient: the aurora drifting slowly (about 30 s loop), the horizon grid scrolling,
    the card border's gradient turning (about 8 s), and an orbit illustration in the
    empty state.
  - On a new or changed result: the sections rise in one after another (40 ms apart,
    200 ms each), the summary figures count up to their value (about 500 ms) and status
    colors cross-fade (200 ms) when the status changes.
  - Status: the pill's dot pulses while the window is `open`; the timeline's today
    marker and today's calendar ring pulse softly.
  - Tools: the active tool indicator slides between the two tools.
  - Theme: switching with the button opens the new theme as a circle growing from the
    button (350 ms), and the new sun/moon icon turns in.
  - Press, hover and focus feedback: buttons shrink while pressed, a light sweep crosses
    the main button on hover, glows grow on hover and focus.

  The text a screen reader announces never animates. With reduced motion (REQ-7.4)
  everything above is off: nothing moves, figures appear at their final value, results
  and themes switch at once.

### REQ-11 — Navigation

- **REQ-11.1** Under the header, two tool cards act as tabs (ARIA tabs pattern:
  `role="tab"`, `aria-selected`, roving `tabindex`, ← / → / Home / End):

| Tool | Description on the card | Hash |
| --- | --- | --- |
| **Depo Shot** (default) | `Next injection · 11–13 weeks` | `#depo` |
| **General** | `Any interval · days, weeks or months` | `#general` |

- **REQ-11.2** The active tool is kept in the URL hash, so a link or reload opens the
  same tool. The old `#date-calculator` hash opens **General** and is replaced with
  `#general`. Nothing is stored.
- **REQ-11.3** Each tool keeps its own input and result while the other is shown.

### REQ-14 — Page structure and copy

- **REQ-14.1** Page name **Appointment Date Calculator** (`<title>` and `h1`), subtitle
  `Find the right dates to book follow-up appointments.` The logo is decorative.
- **REQ-14.2** Each tool starts with one sentence saying what it does:
  - Depo Shot: `Enter the date of the patient's last Depo-Provera injection to see when
    the next one is due and how to book it.`
  - General: `Pick a start date and how long after it the appointment should be.`
- **REQ-14.3** Form copy is parallel between tools:

| | Depo Shot | General |
| --- | --- | --- |
| Date label | `Last injection date` | `Start date` |
| Help | `The next dose is due 11–13 weeks (77–91 days) later. Press Esc to clear.` | `The date to count from: a past date, today or a future date.` |
| Button | `Find injection window` | `Find dates` |
| Other help | | `Leave Latest empty to get a single date. Press Esc to clear.` |

- **REQ-14.4** From 960 px wide, each tool is laid out in two columns: form on the left
  (sticky while scrolling), result on the right. Before the first result, the right
  column shows an empty state: `Your dates will appear here` and a line saying what to
  enter. Below 960 px everything is one column and there is no empty state.
- **REQ-14.5** A footer on every view: `Nothing you enter is saved or sent. This is a
  scheduling aid — always follow clinic protocol.`
- **REQ-14.6** The protocol wording in REQ-3 and REQ-4 (including the result headings)
  is unchanged by this structure.

### REQ-15 — Theme

- **REQ-15.1** A button at the right of the header switches between the light and dark
  theme. It shows a sun in the dark theme and a moon in the light theme, and its
  accessible name says what it does (`Switch to light theme` / `Switch to dark theme`).
- **REQ-15.2** On a first visit the page follows the device theme, and keeps following it
  while the user hasn't pressed the button.
- **REQ-15.3** Pressing the button saves the choice in `localStorage` under the key
  `theme` (`light` or `dark`); that choice wins on later visits. Together with the
  language (REQ-17.3) these are the only values the app ever stores, and they never
  contain patient data. If storage is unavailable the
  button still works for the open page.
- **REQ-15.4** The saved theme is applied before the first paint, so the page never
  flashes the wrong theme. The browser's own controls (date picker, scrollbars) and the
  `theme-color` follow the active theme.

### REQ-17 — Language

- **REQ-17.1** A button in the header, next to the theme button, switches the whole page
  between English and Spanish. It shows the code of the other language (`ES` in
  English, `EN` in Spanish) and its accessible name is that language's own name
  (`Español` / `English`, marked with its `lang`).
- **REQ-17.2** Everything the page says changes: page title, header, tools, forms,
  hints, errors, the query sentence, results, calendar, timeline, the screen reader
  announcement, accessible names and the footer. A result or error on screen is shown
  again in the new language, without moving focus. `<html lang>` follows the language.
- **REQ-17.3** On a first visit the page uses Spanish when the browser's language is
  Spanish and English otherwise. Pressing the button saves the choice in
  `localStorage` under the key `lang` (`en` or `es`); that choice wins on later visits.
  If storage is unavailable the button still works for the open page.
- **REQ-17.4** Dates keep the US format in both languages (`Nov 5, 2026`,
  `Thursday`, `S M T W T F S`), as in the clinic's scheduling system.
- **REQ-17.5** The Spanish wording of the protocol (REQ-3, REQ-4) is clinic protocol
  too, under the same rule: appointment codes (`15M-OV/FU`, `30M-FP`, `15M-FP`), their
  badge labels and staff names stay as they are.

### REQ-16 — Printing

- **REQ-16.1** Printing shows only the active tool's result, in the light theme, without
  the header switcher, form, empty state, footer or theme button. Screenshots print
  expanded. Steps, tiles and the summary aren't split across pages.

### REQ-12 — General tool

- **REQ-12.1** Inputs, in this order, each with a label that says what it means:
  - **Start date** (defaults to today, past or future allowed), with a **Today** button
    and the help text `The date to count from: a past date, today or a future date.`
  - A group titled **How long after the start date?** with:
    - **Earliest** X (placeholder `e.g. 1`) and **Latest (optional)** Y (placeholder
      `e.g. 2`): number fields that can be typed or stepped with the arrows, whole
      numbers 0–365.
    - **Unit**: `days`, `weeks` (default) or `months`, for both numbers.
- **REQ-12.10** Under the inputs, a sentence restates the query as it is typed:
  - nothing valid yet: `For example, Earliest 1 and Latest 2 in weeks gives the dates 1
    to 2 weeks after Mon, Nov 30, 2026.`
  - a range: `Dates 1 to 2 weeks after Mon, Nov 30, 2026.`
  - a single date: `The date 6 weeks after Mon, Nov 30, 2026.`
  - an invalid combination: no sentence (the error explains it).
  It uses the start date when valid, otherwise `the start date`.
- **REQ-12.2** Start = base + X units; end = base + Y units (or start, when Y is empty
  or equal to X). Days and weeks add calendar days (`addDays`). Months keep the day of
  the month, or use the month's last day when it doesn't exist (Jan 31 + 1 month =
  Feb 28, or Feb 29 in a leap year).
- **REQ-12.3** Errors, shown inline under the inputs, with `aria-invalid` on the field
  that failed:

| Input | Message |
| --- | --- |
| Start date empty | `Please select the start date.` |
| Start date not a real date | `Please enter a valid date.` |
| Earliest empty | `Enter how long after the start date (Earliest).` |
| Earliest or Latest not a whole number 0–365 (including text the browser can't read as a number) | `Use a whole number from 0 to 365.` |
| Latest smaller than Earliest | `Latest can’t be less than Earliest.` |

- **REQ-12.4** Result heading: **Appointment Window** (range) or **Appointment Date**
  (single date). Status against today, colored like REQ-2.3:

| Status | Range | Single date |
| --- | --- | --- |
| `upcoming` | `Opens in N days` | `In N days` |
| `open` | `Open now · N days left` / `Last day is today` | `Today` |
| `expired` | `Passed N days ago` | `Passed N days ago` |

- **REQ-12.5** Summary strip: main figure as in REQ-2.4 (single dates read `until this
  date`, `is the date`, `past this date`); second figure is the offset in days
  (`7–14 days` `after the start date`).
- **REQ-12.6** Date tiles: `Earliest · 1 week` and `Latest · 2 weeks` (or one tile,
  `Date · 6 weeks`), each with its weekday. A tile on a weekend shows its weekday in the
  warning color.
- **REQ-12.7** Weekends: when the start or end falls on Saturday or Sunday, a note
  suggests the closest weekday *inside* the window (next Monday for the start, previous
  Friday for the end). When the window has no weekday at all, the note says so and
  offers the Friday before and the Monday after.
- **REQ-12.8** The window calendar (REQ-9) is shown when the window spans 2 to 43 days;
  the timeline (REQ-5) always, scaled to the window end plus ~15%, with the base date
  as day 0 (`Start · Nov 30`) and the window
  label `1–2 wks`, `10 days`, `3 mo`. When the base date is in the future, today's
  marker sits at the start with the label `Today`.
- **REQ-12.9** Calculation, live updates, Esc (resets to defaults) and the hidden-tab
  refresh behave as in REQ-6.2 and REQ-6.6–6.8. A separate polite live region announces
  the result.

## 4. Acceptance criteria

Dates assume today = **Oct 20, 2026** unless stated. `node tests/run.js` checks the
date logic of every criterion in several US time zones.

| ID | Given (last shot) | Expected |
| --- | --- | --- |
| AC-1 | Aug 20, 2026 | Window **Nov 5, 2026 – Nov 19, 2026** in every US time zone (crosses the Nov 1 DST change). Status `upcoming`, `Opens in 16 days`. |
| AC-2 | Jul 25, 2026 | Window Oct 10 – Oct 24, 2026. Status `open`, `Open now · 4 days left`. |
| AC-3 | Jul 1, 2026 | Deadline Sep 30, 2026. Status `expired`, `Expired 20 days ago`. Restart instructions shown. |
| AC-4 | Jan 1, 2026; today = day 76 | `upcoming`, `Opens in 1 day`. |
| AC-5 | Jan 1, 2026; today = day 77 | `open`. |
| AC-6 | Jan 1, 2026; today = day 91 | `open`, `Last day is today`. |
| AC-7 | Jan 1, 2026; today = day 92 | `expired`, `Expired 1 day ago`. |
| AC-8 | (empty) | `Please select the date of the last injection.`, no result shown. |
| AC-9 | Oct 21, 2026 | `The last injection date can’t be in the future.` |
| AC-10 | Oct 20, 2026 (today) | Valid. Status `upcoming`, `Opens in 77 days`. |
| AC-11 | Aug 20, 2026 | Tiles show `Thursday` / `Thursday`. Summary `16 days until the window opens`, `61 days since the last shot · 8 weeks, 5 days`. Calendar starts in the Thursday column, Nov 7–8 and 14–15 dimmed. |
| AC-12 | Jul 25, 2026 | Summary `4 days left in the window`. Calendar: Oct 20 has the today ring, Oct 10–19 struck out. End tile highlighted. |
| AC-13 | Jul 1, 2026 | Deadline reads `Wed, Sep 30, 2026`. Summary `20 days past the deadline`. No calendar. |
| AC-14 | Jan 1, 2026; today = day 91 | Summary `Today is the last day of the window`. |
| AC-15 | Jun 1, 2026 (day 141) | Marker at the right end, label `Today · day 141`. |
| AC-16 | Calculate Aug 20, 2026, then change the date to Jul 25, 2026 | Result updates to `open` without pressing the button. Clearing the date hides it with no message. |
| AC-17 | Result shown, press Esc | Date, error and result cleared; focus on the input. |

General tool, today = **Nov 30, 2026** unless stated:

| ID | Given | Expected |
| --- | --- | --- |
| AC-18 | Starting from Nov 30, 2026, 1 to 2 weeks | **Dec 7, 2026 – Dec 14, 2026** (Monday–Monday). `Opens in 7 days`, summary `7 days until the window opens`, `7–14 days after the start date`. No weekend note. |
| AC-19 | Starting from Jan 31, 2027, 1 month | Single date **Feb 28, 2027**, heading `Appointment Date`. Jan 31, 2028 + 1 month → Feb 29, 2028. |
| AC-20 | Starting from Nov 23, 2026, 12 to 13 days | Dec 5 – Dec 6 (Sat–Sun): note that the window has no weekdays, offering Fri, Dec 4, 2026 or Mon, Dec 7, 2026. |
| AC-21 | Starting from Nov 30, 2026, 5 to 11 days | Dec 5 (Sat) – Dec 11 (Fri): note suggests Mon, Dec 7, 2026 as the earliest weekday. |
| AC-22 | Starting from Oct 20, 2026, 4 to 6 weeks | Nov 17 – Dec 1, 2026, `Open now · 1 day left`; calendar with Nov 30 ringed. |
| AC-23 | Earliest 3, Latest 2 | `Latest can’t be less than Earliest.` on the Latest field; no summary sentence. |
| AC-24 | Earliest `1.5` or `-1` | `Use a whole number from 0 to 365.` |
| AC-25 | Open `index.html#general` | General tool active. ← / → switch tools. |
| AC-26 | Start date Nov 30, 2026: empty numbers; then Earliest 1, Latest 2 weeks; then Earliest 6, months | `For example, Earliest 1 and Latest 2 in weeks gives the dates 1 to 2 weeks after Mon, Nov 30, 2026.` → `Dates 1 to 2 weeks after Mon, Nov 30, 2026.` → `The date 6 months after Mon, Nov 30, 2026.` |
| AC-27 | Open `index.html#date-calculator` (old link) | General tool active; the URL now ends in `#general`. |
| AC-28 | 1280 px wide, no result yet | Two columns: form left, `Your dates will appear here` right. At 375 px: one column, no empty state. |
| AC-29 | Last shot Sep 5, 2026, today Oct 20 | Window Sat, Nov 21 – Sat, Dec 5, 2026: both weekdays in amber and the note `The window starts or ends on a weekend. Earliest weekday: Mon, Nov 23, 2026. Latest weekday: Fri, Dec 4, 2026.` |
| AC-30 | Depo result, `upcoming` or `open` | Both screenshots are collapsed under `Show example`; opening one shows it. |
| AC-31 | Device in dark theme, first visit; press the theme button; reload | Dark → light; after reload still light. With the saved choice cleared, the page follows the device again. |
| AC-32 | Print a result in the dark theme | Only the result, in light colors, screenshots expanded. |
| AC-33 | Any width, both themes | Near-black indigo (dark) or silver-lilac (light) background with a violet, magenta and cyan aurora and a horizon line grid behind the card, moving slowly with no visible jump when it loops; the card's gradient border turns slowly. With reduced motion nothing moves. Printed pages have a plain white background. |
| AC-34 | Press the theme button (reduced motion off) | The new theme grows as a circle from the button and the icon turns in. With reduced motion, or a browser without view transitions, the theme switches at once. Printing never animates. |
| AC-35 | Depo: Aug 20, 2026, then change the date to Jul 25, 2026 | The result sections rise in one after another and the figures count up; the blue `upcoming` colors cross-fade to the green `open` colors. With reduced motion the result and figures appear at once. |
| AC-36 | Any result, both themes | Title in a violet → cyan gradient; the active tool has a sliding violet → cyan indicator; the main button is a violet → cyan gradient with a glow; module headings and date labels are cyan; step numbers sit in violet → cyan circles. `upcoming` (blue), `open` (green), `expired` (red) and the weekend warning (amber) read clearly and never sit on a cyan fill. Printed: dark text, no fills. |
| AC-37 | Desktop, both themes, Depo result `open` | The aurora shows softly through the glass card; the result box has a green line on top, a green tint and glow; the figures glow green; the pill's dot and today's marker pulse. All text stays readable (AA). Printed: no glows, glass, gradients, shadows or animation. |
| AC-38 | English page, press `ES` | Everything is in Spanish, e.g. `Fecha de la última inyección`, `Buscar ventana de inyección`; the button now shows `EN`. A result on screen is redrawn in Spanish (`Abre en 16 días`, `Próxima ventana de inyección`); dates still read `Nov 5, 2026`. |
| AC-39 | Spanish, Depo: empty date, then a future date | `Selecciona la fecha de la última inyección.`, then `La fecha de la última inyección no puede ser futura.` |
| AC-40 | Spanish, General: start Nov 30, 2026, Earliest 1, Latest 2 weeks | `Fechas de 1 a 2 semanas después de Mon, Nov 30, 2026.`; timeline label `1–2 sem`. |
| AC-41 | First visit with the browser in Spanish; press `EN`; reload | Opens in Spanish; after pressing `EN` and reloading, still English. |

## 5. Change process

1. Update this spec: requirement, acceptance criteria and **Last updated**.
2. Update the code to match (see [ARCHITECTURE.md](ARCHITECTURE.md) for where things live).
3. Verify every affected acceptance criterion, in at least one US time zone with DST
   (e.g. `TZ=America/Chicago`) for date-related changes.
4. Update [README.md](README.md) if user-visible behavior changed.

## 6. Open questions

- Should "Schedule with PCP" and "Schedule with Dalila" be presented as alternatives
  ("either/or")? Today they are listed one after the other without saying so.
- Should the `upcoming` status show a different instruction (e.g. "too early to book")?
  Today it shows the same instructions as `open`.
