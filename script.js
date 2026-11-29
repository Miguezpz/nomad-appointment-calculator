'use strict';

// Depo-Provera calendar: next dose is due 11 to 13 weeks after the last one
const WINDOW_START_DAYS = 77; // 11 weeks
const WINDOW_END_DAYS = 91;   // 13 weeks
const TIMELINE_DAYS = 105;    // 15 weeks, leaves room to show overdue patients
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const LIVE_UPDATE_DELAY_MS = 400; // Long enough to type a year without flashing year 0002
const COUNT_UP_MS = 600;

// US date formats (Example: Mar 19, 2026)
const longDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const weekdayDate = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const weekdayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const monthName = new Intl.DateTimeFormat('en-US', { month: 'short' });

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

function dayUnit(count) {
    return count === 1 ? 'day' : 'days';
}

function pluralize(count, word) {
    return `${count} ${count === 1 ? word : `${word}s`}`;
}

// 99 → "14 weeks, 1 day"; staff count the dose interval in weeks
function formatWeeks(days) {
    const weeks = Math.floor(days / 7);
    const rest = days % 7;
    const parts = [];
    if (weeks > 0) parts.push(pluralize(weeks, 'week'));
    if (rest > 0 || weeks === 0) parts.push(pluralize(rest, 'day'));
    return parts.join(', ');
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

// Main figure of the summary strip; value is a number unless it's the last day
function describeCountdown(injectionWindow) {
    switch (injectionWindow.status) {
        case 'expired': {
            const days = -injectionWindow.daysUntilEnd;
            return { value: days, unit: dayUnit(days), caption: 'past the deadline' };
        }
        case 'upcoming': {
            const days = injectionWindow.daysUntilStart;
            return { value: days, unit: dayUnit(days), caption: 'until the window opens' };
        }
        default: {
            const days = injectionWindow.daysUntilEnd;
            return days === 0
                ? { value: 'Today', unit: '', caption: 'is the last day of the window' }
                : { value: days, unit: dayUnit(days), caption: 'left in the window' };
        }
    }
}

function describeSinceShot(injectionWindow) {
    const days = injectionWindow.daysSinceShot;
    const caption = days >= 7 ? `since the last shot · ${formatWeeks(days)}` : 'since the last shot';
    return { value: days, unit: dayUnit(days), caption };
}

// The 15 days of the window, flagged for the calendar
function getWindowDays(injectionWindow, today) {
    const length = WINDOW_END_DAYS - WINDOW_START_DAYS;
    const days = [];
    for (let index = 0; index <= length; index++) {
        const date = addDays(injectionWindow.start, index);
        days.push({
            date,
            isWeekend: date.getDay() === 0 || date.getDay() === 6,
            isToday: date.getTime() === today.getTime(),
            isPast: date < today,
            isStart: index === 0,
            isEnd: index === length,
        });
    }
    return days;
}

function describeWindowDay(day) {
    const notes = [];
    if (day.isToday) notes.push('today');
    if (day.isStart) notes.push('window opens');
    if (day.isEnd) notes.push('last day');
    return [weekdayDate.format(day.date), ...notes].join(', ');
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
        calendar: document.getElementById('calendarTemplate'),
        calendarDay: document.getElementById('calendarDayTemplate'),
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let liveUpdates = false; // On after the first valid calculation (REQ-6.6)
    let liveTimer = 0;
    let renderedKey = '';    // Last shot + today of the result on screen
    let countUpFrame = 0;

    // Restrict date picker to prevent future dates
    inputElement.max = toInputValue(startOfToday());

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(liveTimer);
        calculateDepoDates();
    });

    inputElement.addEventListener('input', () => {
        showError('');
        if (!liveUpdates) return;
        clearTimeout(liveTimer);
        liveTimer = setTimeout(updateFromInput, LIVE_UPDATE_DELAY_MS);
    });

    form.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || (!inputElement.value && resultContainer.hidden)) return;
        event.preventDefault();
        resetForm();
    });

    // A tab left open overnight would keep yesterday's max and counts
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        inputElement.max = toInputValue(startOfToday());
        if (!resultContainer.hidden) updateFromInput();
    });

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
        liveUpdates = true;
        if (isOnScreen(date, today)) revealResult();
        else renderResult(date, today);
    }

    // Live recalculation: same as submit, but never moves focus
    function updateFromInput() {
        if (!inputElement.value) {
            hideResult();
            return;
        }

        const today = startOfToday();
        const { date, error } = validateLastShot(inputElement.value, today);
        if (error) {
            showError(error);
            hideResult();
        } else if (!isOnScreen(date, today)) {
            renderResult(date, today);
        }
    }

    function resetForm() {
        clearTimeout(liveTimer);
        liveUpdates = false;
        inputElement.value = '';
        showError('');
        hideResult();
        inputElement.focus();
    }

    function isOnScreen(lastShotDate, today) {
        return !resultContainer.hidden && renderedKey === resultKey(lastShotDate, today);
    }

    function resultKey(lastShotDate, today) {
        return `${lastShotDate.getTime()}|${today.getTime()}`;
    }

    function renderResult(lastShotDate, today) {
        const injectionWindow = getInjectionWindow(lastShotDate, today);
        const content = buildResult(injectionWindow, lastShotDate, today);
        const countdownValue = content.querySelector('[data-field="countdownValue"]');
        const isFirstReveal = resultContainer.hidden;
        const useViewTransition = !isFirstReveal && !reducedMotion.matches
            && typeof document.startViewTransition === 'function';

        const apply = () => {
            resultContainer.replaceChildren(content);
            resultContainer.dataset.status = injectionWindow.status;
            // enter: staggered reveal; update: quick fade where view transitions aren't supported
            resultContainer.dataset.motion = isFirstReveal ? 'enter' : (useViewTransition ? 'none' : 'update');
            resultContainer.hidden = false;
        };

        if (useViewTransition) document.startViewTransition(apply);
        else apply();
        renderedKey = resultKey(lastShotDate, today);

        announcement.textContent = injectionWindow.status === 'expired'
            ? `Time window expired. The deadline was ${weekdayDate.format(injectionWindow.end)}. Treatment must be restarted.`
            : `Next injection window: ${weekdayDate.format(injectionWindow.start)} to ${weekdayDate.format(injectionWindow.end)}. ${describeStatus(injectionWindow)}.`;

        if (isFirstReveal) {
            countUp(countdownValue, describeCountdown(injectionWindow).value);
            revealResult();
        }
    }

    function buildResult(injectionWindow, lastShotDate, today) {
        const template = injectionWindow.status === 'expired' ? templates.expired : templates.onTime;
        const content = template.content.cloneNode(true);
        const countdown = describeCountdown(injectionWindow);
        const sinceShot = describeSinceShot(injectionWindow);

        fillFields(content, {
            start: longDate.format(injectionWindow.start),
            end: longDate.format(injectionWindow.end),
            startWeekday: weekdayName.format(injectionWindow.start),
            endWeekday: weekdayName.format(injectionWindow.end),
            deadline: weekdayDate.format(injectionWindow.end),
            status: describeStatus(injectionWindow),
            countdownValue: countdown.value,
            countdownUnit: countdown.unit,
            countdownCaption: countdown.caption,
            sinceShotValue: sinceShot.value,
            sinceShotUnit: sinceShot.unit,
            sinceShotCaption: sinceShot.caption,
        });
        content.querySelector('[data-slot="timeline"]').replaceWith(buildTimeline(injectionWindow, lastShotDate));

        const calendarSlot = content.querySelector('[data-slot="calendar"]');
        if (calendarSlot) calendarSlot.replaceWith(buildCalendar(injectionWindow, today));

        return content;
    }

    function buildTimeline(injectionWindow, lastShotDate) {
        const timeline = templates.timeline.content.firstElementChild.cloneNode(true);
        const toFraction = (days) => Math.min(Math.max(days / TIMELINE_DAYS, 0), 1);

        timeline.style.setProperty('--window-start', toFraction(WINDOW_START_DAYS));
        timeline.style.setProperty('--window-end', toFraction(WINDOW_END_DAYS));
        timeline.style.setProperty('--today', toFraction(injectionWindow.daysSinceShot));
        timeline.style.setProperty('--weeks', TIMELINE_DAYS / 7);
        fillFields(timeline, {
            lastShot: shortDate.format(lastShotDate),
            daysSinceShot: injectionWindow.daysSinceShot,
        });

        return timeline;
    }

    function buildCalendar(injectionWindow, today) {
        const calendar = templates.calendar.content.firstElementChild.cloneNode(true);
        const grid = calendar.querySelector('[data-slot="days"]');

        getWindowDays(injectionWindow, today).forEach((day, index) => {
            const cell = templates.calendarDay.content.firstElementChild.cloneNode(true);
            const showMonth = index === 0 || day.date.getDate() === 1;

            fillFields(cell, {
                month: showMonth ? monthName.format(day.date) : '',
                day: day.date.getDate(),
                label: describeWindowDay(day),
            });
            cell.toggleAttribute('data-weekend', day.isWeekend);
            cell.toggleAttribute('data-today', day.isToday);
            cell.toggleAttribute('data-past', day.isPast);
            cell.toggleAttribute('data-edge', day.isStart || day.isEnd);
            cell.style.setProperty('--i', index);
            // Sunday-first grid: the first day starts under its weekday
            if (index === 0) cell.style.gridColumnStart = day.date.getDay() + 1;

            grid.append(cell);
        });

        return calendar;
    }

    function fillFields(root, values) {
        root.querySelectorAll('[data-field]').forEach((element) => {
            element.textContent = values[element.dataset.field];
        });
    }

    // Animates the main figure from 0; the final value is already in the DOM for reduced motion
    function countUp(element, target) {
        cancelAnimationFrame(countUpFrame);
        if (reducedMotion.matches || typeof target !== 'number' || target < 2) return;

        const startTime = performance.now();
        const step = (now) => {
            const progress = Math.min((now - startTime) / COUNT_UP_MS, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            element.textContent = Math.round(target * eased);
            if (progress < 1) countUpFrame = requestAnimationFrame(step);
        };
        element.textContent = 0;
        countUpFrame = requestAnimationFrame(step);
    }

    function hideResult() {
        cancelAnimationFrame(countUpFrame);
        renderedKey = '';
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
        inputElement.removeAttribute('aria-invalid');
        if (message) {
            void inputElement.offsetWidth; // Restart the shake when the same error repeats
            inputElement.setAttribute('aria-invalid', 'true');
        }
    }
});
