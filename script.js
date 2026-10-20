'use strict';

// Depo-Provera calendar: next dose is due 11 to 13 weeks after the last one
const WINDOW_START_DAYS = 77; // 11 weeks
const WINDOW_END_DAYS = 91;   // 13 weeks
const TIMELINE_DAYS = 105;    // 15 weeks, leaves room to show overdue patients
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// US date formats (Example: Mar 19, 2026)
const longDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/* --------------------------------------------------------------------------
   Date helpers
   All dates are local midnights. Days are added with setDate (not by adding
   milliseconds) so results stay correct across daylight saving changes.
   -------------------------------------------------------------------------- */
function startOfToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
}

function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function daysBetween(from, to) {
    // Rounding absorbs the 1-hour difference of days that cross a DST change
    return Math.round((to - from) / MS_PER_DAY);
}

// Formats a date as the "YYYY-MM-DD" value used by <input type="date">, in local time
function toInputValue(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

// Parses a "YYYY-MM-DD" value as a local date; returns null if it isn't a real date
function parseInputValue(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;

    const [year, month, day] = match.slice(1).map(Number);
    const date = new Date(year, month - 1, day);
    date.setFullYear(year); // new Date() maps years 0–99 to 1900–1999

    return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

function pluralize(count, word) {
    return `${count} ${count === 1 ? word : `${word}s`}`;
}

/* --------------------------------------------------------------------------
   Scheduling logic
   -------------------------------------------------------------------------- */
function getInjectionWindow(lastShotDate, today) {
    const start = addDays(lastShotDate, WINDOW_START_DAYS);
    const end = addDays(lastShotDate, WINDOW_END_DAYS);

    let status = 'open';
    if (today > end) status = 'expired';
    else if (today < start) status = 'upcoming';

    return {
        start,
        end,
        status,
        daysSinceShot: daysBetween(lastShotDate, today),
        daysUntilStart: daysBetween(today, start),
        daysUntilEnd: daysBetween(today, end),
    };
}

function describeStatus(injectionWindow) {
    switch (injectionWindow.status) {
        case 'expired':
            return `Expired ${pluralize(-injectionWindow.daysUntilEnd, 'day')} ago`;
        case 'upcoming':
            return `Opens in ${pluralize(injectionWindow.daysUntilStart, 'day')}`;
        default:
            return injectionWindow.daysUntilEnd === 0
                ? 'Last day is today'
                : `Open now · ${pluralize(injectionWindow.daysUntilEnd, 'day')} left`;
    }
}

function validateLastShot(value, today) {
    if (!value) return { error: 'Please select the date of the last injection.' };

    const date = parseInputValue(value);
    if (!date) return { error: 'Please enter a valid date.' };
    if (date > today) return { error: 'The last injection date can’t be in the future.' };

    return { date };
}

/* --------------------------------------------------------------------------
   UI
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('depoForm');
    const inputElement = document.getElementById('lastShotDate');
    const errorElement = document.getElementById('lastShotError');
    const resultContainer = document.getElementById('resultContainer');
    const announcement = document.getElementById('resultAnnouncement');
    const templates = {
        onTime: document.getElementById('onTimeTemplate'),
        expired: document.getElementById('expiredTemplate'),
        timeline: document.getElementById('timelineTemplate'),
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Restrict date picker to prevent future dates
    inputElement.max = toInputValue(startOfToday());

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        calculateDepoDates();
    });

    inputElement.addEventListener('input', () => showError(''));

    function calculateDepoDates() {
        const today = startOfToday();
        const { date, error } = validateLastShot(inputElement.value, today);

        if (error) {
            showError(error);
            hideResult();
            inputElement.focus();
            return;
        }

        showError('');
        renderResult(date, today);
    }

    function renderResult(lastShotDate, today) {
        const injectionWindow = getInjectionWindow(lastShotDate, today);
        const template = injectionWindow.status === 'expired' ? templates.expired : templates.onTime;
        const content = template.content.cloneNode(true);

        fillFields(content, {
            start: longDate.format(injectionWindow.start),
            end: longDate.format(injectionWindow.end),
            status: describeStatus(injectionWindow),
        });
        content.querySelector('[data-slot="timeline"]').replaceWith(buildTimeline(injectionWindow, lastShotDate));

        resultContainer.replaceChildren(content);
        resultContainer.dataset.status = injectionWindow.status;
        resultContainer.hidden = false;

        announcement.textContent = injectionWindow.status === 'expired'
            ? `Time window expired. The deadline was ${longDate.format(injectionWindow.end)}. Treatment must be restarted.`
            : `Next injection window: ${longDate.format(injectionWindow.start)} to ${longDate.format(injectionWindow.end)}. ${describeStatus(injectionWindow)}.`;

        revealResult();
    }

    function buildTimeline(injectionWindow, lastShotDate) {
        const timeline = templates.timeline.content.firstElementChild.cloneNode(true);
        const toFraction = (days) => Math.min(Math.max(days / TIMELINE_DAYS, 0), 1);

        timeline.style.setProperty('--window-start', toFraction(WINDOW_START_DAYS));
        timeline.style.setProperty('--window-end', toFraction(WINDOW_END_DAYS));
        timeline.style.setProperty('--today', toFraction(injectionWindow.daysSinceShot));
        fillFields(timeline, { lastShot: shortDate.format(lastShotDate) });

        return timeline;
    }

    function fillFields(root, values) {
        root.querySelectorAll('[data-field]').forEach((element) => {
            element.textContent = values[element.dataset.field];
        });
    }

    function hideResult() {
        resultContainer.hidden = true;
        resultContainer.replaceChildren();
        announcement.textContent = '';
    }

    // On small screens the result can render below the fold; bring it into view
    function revealResult() {
        const { top } = resultContainer.getBoundingClientRect();
        if (top > window.innerHeight * 0.66) {
            resultContainer.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
        }
    }

    function showError(message) {
        errorElement.querySelector('[data-error-text]').textContent = message;
        errorElement.hidden = !message;
        if (message) inputElement.setAttribute('aria-invalid', 'true');
        else inputElement.removeAttribute('aria-invalid');
    }
});
