# Depo Shot Scheduler — Specification

This is the source of truth for what the app does. Behavior changes start here:
update the spec, then the code, then verify against the acceptance criteria below.

- **Status:** Implemented
- **Last updated:** 2026-10-20
- **Related:** [ARCHITECTURE.md](ARCHITECTURE.md) (how it's built), [README.md](README.md) (how to use it)

## 1. Purpose

Clinic scheduling staff need to know when a patient's next Depo-Provera injection
is due and how to book it. Counting weeks on a calendar by hand is slow and error-prone.
The app takes the date of the last injection and returns the due window plus the
exact booking instructions for that situation.

### Users

- **Primary:** front-desk and scheduling staff at the clinic.
- **Context:** used during phone calls or check-in, on desktop and on phones.

### Non-goals

- Storing patient data. Nothing is saved, sent or logged; the app is fully client-side.
- Clinical decision-making beyond the 11–13 week rule. The app is a scheduling aid.
- Booking appointments. Staff book in the clinic's scheduling system.
- Localization. The UI is English-only with US date formats.

## 2. Glossary

| Term | Meaning |
| --- | --- |
| Last shot | Date of the patient's most recent Depo-Provera injection, entered by staff. |
| Window | Dates on which the next injection can be given: last shot + 77 days to last shot + 91 days, inclusive. |
| Today | The device's current local date (time of day ignored). |
| PCP | Primary Care Provider. |
| 15M-OV/FU | 15-minute Office/Follow-Up visit appointment type. |
| 30M-FP | 30-minute Family Planning Education appointment type. |

## 3. Requirements

### REQ-1 — Window calculation

- **REQ-1.1** Window start = last shot + **77 days** (11 weeks).
- **REQ-1.2** Window end = last shot + **91 days** (13 weeks).
- **REQ-1.3** Days are calendar days in the device's local time zone. Results must
  not shift by a day when the window crosses a daylight saving change.
- **REQ-1.4** Dates are shown in US format: `Mon D, YYYY` (e.g. `Nov 5, 2026`).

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
  `open` = green (success), `expired` = red (error).

### REQ-3 — Instructions for `upcoming` and `open`

Heading **Next Injection Window**. Shows the start and end dates, then:

1. **Reason:** Depo Follow-Up.
2. **Schedule with PCP:** `15M-OV/FU (Office/FU visit)`, with the scheduler screenshot.
3. **Schedule with Dalila:** `30M-FP (Family Planning Education)`, with the warning
   **"Karen DOES NOT perform Depo follow-ups"** and the visit-type screenshot.
4. **Internal Note:** Dalila will convert this appointment into a 15M-FP.

### REQ-4 — Instructions for `expired`

Heading **Time Window Expired**. Shows the missed deadline (window end), the callout
**"Treatment must be restarted."**, then:

1. **Schedule with:** PCP (Primary Care Provider).
2. **Appointment Type:** `15M-OV/FU (Office/FU visit)`.
3. **Reason:** Initial Depo Shot.

> The wording in REQ-3 and REQ-4 is clinic protocol. Change it only when the clinic's
> protocol changes, and copy the new wording exactly.

### REQ-5 — Timeline

- **REQ-5.1** A horizontal track runs from the last shot (day 0) to day 105 (15 weeks).
- **REQ-5.2** The window (days 77–91) is highlighted in the status color.
- **REQ-5.3** A **Today** marker shows days since the last shot, clamped to the track
  when today is past day 105.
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

### REQ-7 — Accessibility

- **REQ-7.1** All controls work with the keyboard and show a visible focus ring.
- **REQ-7.2** The input is marked `aria-invalid="true"` while an error is shown, and is
  described by the error and the hint text.
- **REQ-7.3** A polite live region announces a one-line summary of each result.
- **REQ-7.4** Animations are disabled when the user prefers reduced motion.
- **REQ-7.5** Text meets WCAG AA contrast, including the appointment badges.

### REQ-8 — Platform

- **REQ-8.1** Works by opening `index.html` directly from disk (`file://`), with no
  build step, server, dependencies or network access.
- **REQ-8.2** Layout works from 320 px wide phones to desktop without horizontal scroll.
- **REQ-8.3** Date input text is at least 16 px so iOS doesn't zoom on focus.

## 4. Acceptance criteria

Dates assume today = **Oct 20, 2026** unless stated.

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
