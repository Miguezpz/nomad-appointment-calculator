# Appointment Date Calculator

A lightweight, static web application that helps clinic staff find the right dates to book
follow-up appointments. It has two tools:

*   **Depo Shot:** the next Depo-Provera injection window (11–13 weeks) and how to book it.
*   **General:** the dates X to Y days, weeks or months after any date.

Instead of counting weeks on a calendar, staff enter the date of the patient's last
injection. The app calculates the 11 to 13-week window, shows whether the patient is
early, on time or past due, and gives the exact scheduling instructions for that case.

## Features

*   **Accurate window calculation:** The 77 to 91-day timeframe from standard Depo-Provera
    guidelines, calculated in local time and correct across daylight saving changes.
*   **At-a-glance status:** Color-coded result with a large countdown (days until the window
    opens, days left, or days past the deadline) and the days/weeks since the last shot.
*   **Window calendar:** The 15 days of the window by weekday, with weekends dimmed,
    today ringed and past days struck out.
*   **Timeline:** A track from the last shot to week 15 with weekly ticks, the window, the
    overdue zone and today's position (`Today · day N`).
*   **Scheduling instructions:**
    *   **Upcoming or open:** Book a Depo Follow-Up. Shows the appointment type for the PCP
        (`15M-OV/FU`) and for Dalila (`30M-FP`, converted to `15M-FP`), with screenshots.
        Karen does not perform Depo follow-ups.
    *   **Expired:** Treatment must be restarted. Book a `15M-OV/FU` with the PCP for an
        Initial Depo Shot.
*   **Inline validation:** Empty, invalid and future dates are flagged under the input.
*   **Live recalculation:** After the first result, changing the date updates it on its
    own. **Esc** clears everything.
*   **English and Spanish:** The `ES` / `EN` button in the header switches the whole page,
    including the scheduling instructions. It starts in Spanish when the browser is in
    Spanish, and remembers the choice. Dates stay in US format (`Nov 5, 2026`).
*   **Light and dark themes:** Follows the device setting until you press the sun/moon
    button in the header; that choice is remembered (with the language, the only things the page saves).
*   **Weekend warnings:** Both tools flag window dates that fall on a Saturday or Sunday
    and give the closest weekday inside the window.
*   **Printing:** Prints just the result, in light colors, with the screenshots open.
*   **Responsive and accessible:** One column on phones; on desktop the form and the
    result sit side by side. Keyboard and screen reader support.
*   **General tool:** Find the dates X to Y days, weeks or months after any past,
    present or future date (today by default). Shows the dates with weekdays, a countdown, a
    calendar and a timeline, and flags weekend dates with the closest weekdays. For what
    to book in each case (e.g. postpartum), see the clinic's Notion pages.
*   **No setup, no data stored:** 100% client-side. Nothing is saved or sent anywhere.

## How to Use

1. Clone or download the repository.
2. Open `index.html` in any modern web browser.
3. In **Depo Shot**, select the **Last injection date**.
4. Press **Enter** or click **Find injection window**.
5. Follow the instructions shown to schedule the appointment.

For other appointments, choose **General** (or open `index.html#general`):
pick the **Start date**, then say how long after it: **Earliest** and, optionally,
**Latest**, in days, weeks or months. A sentence under the fields restates what will be
calculated (e.g. "Dates 1 to 2 weeks after Mon, Nov 30, 2026."). Leave **Latest** empty
for a single date, then press **Find dates**.

## Scheduling Rules

| Today is… | Status | What to book |
| --- | --- | --- |
| Before day 77 | Upcoming | Depo Follow-Up for a date inside the window |
| Day 77 to day 91 | Open | Depo Follow-Up before the window closes |
| After day 91 | Expired | Initial Depo Shot with the PCP (restart treatment) |

The full rules and acceptance criteria are in [SPEC-DRIVEN.md](SPEC-DRIVEN.md).

## Development

No build step or dependencies. Edit the files and reload the browser.

```sh
python3 -m http.server 5501   # optional: serve at http://localhost:5501
node tests/run.js             # check the date logic in several US time zones
```

```
index.html      Markup and result templates (including clinic instructions)
script.js       Date logic and UI
styles.css      Design tokens, layout and components
assets/         Logo, favicons and appointment screenshots
tests/run.js    Date logic checks (Node, no dependencies)
```

## Documentation

*   [SPEC-DRIVEN.md](SPEC-DRIVEN.md): requirements, acceptance criteria and change process
*   [ARCHITECTURE.md](ARCHITECTURE.md): how the app is built and why
*   [CLAUDE.md](CLAUDE.md): guidance for AI coding agents

## Tech Stack

*   HTML5 (`<template>`, native date input, SVG icon sprite)
*   CSS3 (custom properties, grid, `:has()`, media queries)
*   Vanilla JavaScript (`Intl.DateTimeFormat`, no dependencies)

## Disclaimer

This is an internal scheduling aid, not a clinical decision tool. Always follow the
clinic's current protocol.
