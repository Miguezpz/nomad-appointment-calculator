# Depo Shot Scheduler

A lightweight, static web application that helps clinic staff quickly calculate the next
administration window for Depo-Provera (Depo Shot) injections.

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
*   **Light and dark themes:** Follows the device setting.
*   **Responsive and accessible:** Works on phones and desktop, with keyboard and
    screen reader support.
*   **No setup, no data stored:** 100% client-side. Nothing is saved or sent anywhere.

## How to Use

1. Clone or download the repository.
2. Open `index.html` in any modern web browser.
3. Select the date of the patient's last injection.
4. Press **Enter** or click **Calculate Next Appointment**.
5. Follow the instructions shown to schedule the appointment.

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
*   CSS3 (custom properties, `backdrop-filter`, media queries)
*   Vanilla JavaScript (`Intl.DateTimeFormat`, no dependencies)

## Disclaimer

This is an internal scheduling aid, not a clinical decision tool. Always follow the
clinic's current protocol.
