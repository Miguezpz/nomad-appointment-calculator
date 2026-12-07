'use strict';

// Checks the date logic in script.js against SPEC-DRIVEN.md, in several US time zones.
// No dependencies: node tests/run.js

const { spawnSync } = require('child_process');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const TIME_ZONES = ['America/Chicago', 'America/New_York', 'America/Los_Angeles', 'Pacific/Honolulu', 'UTC'];

// Parent: re-run this file once per time zone, since TZ must be set before Node starts
if (!process.env.DEPO_TEST_CHILD) {
    let failed = false;
    for (const timeZone of TIME_ZONES) {
        const run = spawnSync(process.execPath, [__filename], {
            env: { ...process.env, TZ: timeZone, DEPO_TEST_CHILD: '1' },
            encoding: 'utf8',
        });
        process.stdout.write(run.stdout);
        process.stderr.write(run.stderr);
        if (run.status !== 0) failed = true;
    }
    process.exit(failed ? 1 : 0);
}

// Child: load script.js like a browser would, with a stub document (the UI part never runs)
const context = { document: { addEventListener() {} } };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'), context);
// Top-level consts (formatters) aren't context properties, so read them by name
const app = new Proxy(context, {
    get: (target, name) => (name in target ? target[name] : vm.runInContext(String(name), target)),
});

const date = (value) => app.parseInputValue(value);
const ymd = (value) => app.toInputValue(value);
const TODAY = date('2026-10-20');

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

function windowFor(lastShot, today = TODAY) {
    return app.getInjectionWindow(date(lastShot), today);
}

// Copies the result out of the vm context so deepStrictEqual compares plain objects
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

/* ----- Acceptance criteria ----- */
test('AC-1 window crosses DST and is upcoming', () => {
    const w = windowFor('2026-08-20');
    assert.strictEqual(ymd(w.start), '2026-11-05');
    assert.strictEqual(ymd(w.end), '2026-11-19');
    assert.strictEqual(w.status, 'upcoming');
    assert.strictEqual(app.describeStatus(w), 'Opens in 16 days');
    assert.strictEqual(app.longDate.format(w.start), 'Nov 5, 2026');
});

test('AC-2 open with days left', () => {
    const w = windowFor('2026-07-25');
    assert.strictEqual(ymd(w.start), '2026-10-10');
    assert.strictEqual(ymd(w.end), '2026-10-24');
    assert.strictEqual(w.status, 'open');
    assert.strictEqual(app.describeStatus(w), 'Open now · 4 days left');
});

test('AC-3 expired', () => {
    const w = windowFor('2026-07-01');
    assert.strictEqual(ymd(w.end), '2026-09-30');
    assert.strictEqual(w.status, 'expired');
    assert.strictEqual(app.describeStatus(w), 'Expired 20 days ago');
});

test('AC-4 to AC-7 window edges are inclusive', () => {
    const lastShot = date('2026-01-01');
    const on = (day) => app.getInjectionWindow(lastShot, app.addDays(lastShot, day));
    assert.strictEqual(app.describeStatus(on(76)), 'Opens in 1 day');
    assert.strictEqual(on(77).status, 'open');
    assert.strictEqual(on(91).status, 'open');
    assert.strictEqual(app.describeStatus(on(91)), 'Last day is today');
    assert.strictEqual(on(92).status, 'expired');
    assert.strictEqual(app.describeStatus(on(92)), 'Expired 1 day ago');
});

test('AC-8 to AC-10 validation', () => {
    assert.strictEqual(app.validateLastShot('', TODAY).error, 'Please select the date of the last injection.');
    assert.strictEqual(app.validateLastShot('2026-02-30', TODAY).error, 'Please enter a valid date.');
    assert.strictEqual(app.validateLastShot('2026-10-21', TODAY).error, 'The last injection date can’t be in the future.');
    const { date: lastShot, error } = app.validateLastShot('2026-10-20', TODAY);
    assert.strictEqual(error, undefined);
    assert.strictEqual(app.describeStatus(app.getInjectionWindow(lastShot, TODAY)), 'Opens in 77 days');
});

test('AC-11 weekdays, summary and calendar for an upcoming window', () => {
    const w = windowFor('2026-08-20');
    assert.strictEqual(app.weekdayName.format(w.start), 'Thursday');
    assert.strictEqual(app.weekdayName.format(w.end), 'Thursday');
    assert.deepStrictEqual(plain(app.describeCountdown(w)), { value: 16, unit: 'days', caption: 'until the window opens' });
    assert.deepStrictEqual(plain(app.describeSinceShot(w)), { value: 61, unit: 'days', caption: 'since the last shot · 8 weeks, 5 days' });

    const days = app.getWindowDays(w, TODAY);
    assert.strictEqual(days.length, 15);
    assert.strictEqual(days[0].date.getDay(), 4); // Thursday column
    assert.ok(days[0].isStart && days[14].isEnd);
    const weekends = days.filter((d) => d.isWeekend).map((d) => ymd(d.date));
    assert.deepStrictEqual(plain(weekends), ['2026-11-07', '2026-11-08', '2026-11-14', '2026-11-15']);
    assert.ok(days.every((d) => !d.isToday && !d.isPast));
    assert.strictEqual(app.describeWindowDay(days[0]), 'Thu, Nov 5, 2026, window opens');
});

test('AC-12 open window marks today and past days', () => {
    const w = windowFor('2026-07-25');
    assert.deepStrictEqual(plain(app.describeCountdown(w)), { value: 4, unit: 'days', caption: 'left in the window' });
    const days = app.getWindowDays(w, TODAY);
    assert.deepStrictEqual(plain(days.filter((d) => d.isToday).map((d) => ymd(d.date))), ['2026-10-20']);
    assert.strictEqual(days.filter((d) => d.isPast).length, 10); // Oct 10–19
    assert.strictEqual(app.describeWindowDay(days[10]), 'Tue, Oct 20, 2026, today');
});

test('AC-13 expired deadline with weekday', () => {
    const w = windowFor('2026-07-01');
    assert.strictEqual(app.weekdayDate.format(w.end), 'Wed, Sep 30, 2026');
    assert.deepStrictEqual(plain(app.describeCountdown(w)), { value: 20, unit: 'days', caption: 'past the deadline' });
});

test('AC-14 last day summary', () => {
    const lastShot = date('2026-01-01');
    const w = app.getInjectionWindow(lastShot, app.addDays(lastShot, 91));
    assert.deepStrictEqual(plain(app.describeCountdown(w)), { value: 'Today', unit: '', caption: 'is the last day of the window' });
});

test('AC-15 days since shot past the end of the timeline', () => {
    assert.strictEqual(windowFor('2026-06-01').daysSinceShot, 141);
});

/* ----- Helpers ----- */
test('singular counts', () => {
    const lastShot = date('2026-01-01');
    const w = app.getInjectionWindow(lastShot, app.addDays(lastShot, 90));
    assert.deepStrictEqual(plain(app.describeCountdown(w)), { value: 1, unit: 'day', caption: 'left in the window' });
    assert.strictEqual(app.describeSinceShot(app.getInjectionWindow(lastShot, app.addDays(lastShot, 1))).caption, 'since the last shot');
});

test('formatWeeks', () => {
    assert.strictEqual(app.formatWeeks(0), '0 days');
    assert.strictEqual(app.formatWeeks(7), '1 week');
    assert.strictEqual(app.formatWeeks(99), '14 weeks, 1 day');
});

test('window spanning the spring DST change and a month boundary', () => {
    const w = windowFor('2025-12-20', date('2026-03-10'));
    assert.strictEqual(ymd(w.start), '2026-03-07');
    assert.strictEqual(ymd(w.end), '2026-03-21');
    const days = app.getWindowDays(w, date('2026-03-10'));
    assert.deepStrictEqual(plain(days.map((d) => d.date.getDate())), [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
    assert.ok(days.every((d) => d.date.getHours() === 0));
});

/* ----- Date Calculator ----- */
const CALC_TODAY = date('2026-11-30');

function rangeFor(base, from, to, unit, today = CALC_TODAY) {
    const { value, error } = app.validateOffset({ base, from: String(from), to: to === null ? '' : String(to), unit });
    assert.strictEqual(error, undefined);
    return app.getDateRange(value, today);
}

test('AC-18 1–2 weeks from today', () => {
    const r = rangeFor('2026-11-30', 1, 2, 'weeks');
    assert.strictEqual(ymd(r.start), '2026-12-07');
    assert.strictEqual(ymd(r.end), '2026-12-14');
    assert.strictEqual(app.weekdayName.format(r.start), 'Monday');
    assert.strictEqual(app.describeRangeStatus(r), 'Opens in 7 days');
    assert.deepStrictEqual(plain(app.describeRangeCountdown(r)), { value: 7, unit: 'days', caption: 'until the window opens' });
    assert.deepStrictEqual(plain(app.describeOffsetSpan(r)), { value: '7–14', unit: 'days', caption: 'after the start date' });
    assert.strictEqual(app.describeWeekendNote(r), '');
    assert.strictEqual(app.formatOffsetShort(r), '1–2 wks');
    assert.ok(app.shouldShowCalendar(r));
});

test('AC-19 months clamp to the last day of the month', () => {
    const r = rangeFor('2027-01-31', 1, null, 'months');
    assert.ok(r.isSingleDay);
    assert.strictEqual(ymd(r.start), '2027-02-28');
    assert.strictEqual(ymd(app.addMonths(date('2028-01-31'), 1)), '2028-02-29');
    assert.strictEqual(ymd(app.addMonths(date('2028-02-28'), 1)), '2028-03-28');
    assert.strictEqual(ymd(app.addMonths(date('2026-12-31'), 2)), '2027-02-28');
    assert.strictEqual(ymd(app.addMonths(date('2026-10-31'), 1)), '2026-11-30');
    assert.strictEqual(app.formatOffsetShort(r), '1 mo');
    assert.ok(!app.shouldShowCalendar(r));
});

test('AC-20 window with no weekdays', () => {
    const r = rangeFor('2026-11-23', 12, 13, 'days');
    assert.strictEqual(ymd(r.start), '2026-12-05');
    assert.strictEqual(ymd(r.end), '2026-12-06');
    assert.strictEqual(app.describeWeekendNote(r),
        'This window has no weekdays. Closest weekdays: Fri, Dec 4, 2026 or Mon, Dec 7, 2026.');
});

test('AC-21 weekend start suggests the next Monday', () => {
    const r = rangeFor('2026-11-30', 5, 11, 'days');
    assert.strictEqual(app.describeWeekendNote(r),
        'The window starts or ends on a weekend. Earliest weekday: Mon, Dec 7, 2026.');
});

test('weekend end suggests the previous Friday; single weekend date', () => {
    const r = rangeFor('2026-11-30', 4, 6, 'days'); // Fri Dec 4 – Sun Dec 6
    assert.strictEqual(app.describeWeekendNote(r),
        'The window starts or ends on a weekend. Latest weekday: Fri, Dec 4, 2026.');
    const single = rangeFor('2026-11-30', 6, null, 'days'); // Sun Dec 6
    assert.strictEqual(app.describeWeekendNote(single),
        'Sunday is a weekend day. Closest weekdays: Fri, Dec 4, 2026 or Mon, Dec 7, 2026.');
});

test('AC-22 open window from a past start date', () => {
    const r = rangeFor('2026-10-20', 4, 6, 'weeks');
    assert.strictEqual(ymd(r.start), '2026-11-17');
    assert.strictEqual(ymd(r.end), '2026-12-01');
    assert.strictEqual(app.describeRangeStatus(r), 'Open now · 1 day left');
    const days = app.getWindowDays(r, CALC_TODAY);
    assert.deepStrictEqual(plain(days.filter((d) => d.isToday).map((d) => ymd(d.date))), ['2026-11-30']);
});

test('single date statuses and past windows', () => {
    const today = rangeFor('2026-11-30', 0, null, 'days');
    assert.strictEqual(app.describeRangeStatus(today), 'Today');
    assert.deepStrictEqual(plain(app.describeRangeCountdown(today)), { value: 'Today', unit: '', caption: 'is the date' });
    const future = rangeFor('2026-11-30', 3, null, 'days');
    assert.strictEqual(app.describeRangeStatus(future), 'In 3 days');
    const past = rangeFor('2026-10-01', 1, 2, 'weeks');
    assert.strictEqual(app.describeRangeStatus(past), 'Passed 46 days ago');
    assert.strictEqual(app.describeRangeCountdown(past).caption, 'past the deadline');
});

test('future base date and timeline length', () => {
    const r = rangeFor('2026-12-10', 1, 2, 'weeks');
    assert.strictEqual(r.daysSinceBase, -10);
    assert.strictEqual(r.status, 'upcoming');
    assert.strictEqual(app.getTimelineDays(r), 16);
    assert.strictEqual(app.getTimelineDays(rangeFor('2026-11-30', 0, null, 'days')), 2);
});

test('ranges across both DST changes stay on midnight', () => {
    for (const [base, expected] of [['2026-02-28', '2026-03-14'], ['2026-10-24', '2026-11-07']]) {
        const r = rangeFor(base, 1, 2, 'weeks');
        assert.strictEqual(ymd(r.end), expected);
        assert.strictEqual(r.end.getHours(), 0);
        assert.strictEqual(r.endDay, 14);
        assert.strictEqual(app.getWindowDays(r, CALC_TODAY).length, 8);
    }
});

test('AC-23 and AC-24 offset validation', () => {
    const check = (input) => plain(app.validateOffset({ base: '2026-11-30', from: '1', to: '', unit: 'weeks', ...input }));
    assert.deepStrictEqual(check({ base: '' }), { error: 'Please select the start date.', field: 'base' });
    assert.deepStrictEqual(check({ base: '2026-02-30' }), { error: 'Please enter a valid date.', field: 'base' });
    assert.deepStrictEqual(check({ from: ' ' }), { error: 'Enter how long after the start date (Earliest).', field: 'from' });
    assert.deepStrictEqual(check({ from: '1.5' }), { error: 'Use a whole number from 0 to 365.', field: 'from' });
    assert.deepStrictEqual(check({ from: '-1' }), { error: 'Use a whole number from 0 to 365.', field: 'from' });
    assert.deepStrictEqual(check({ from: '366' }), { error: 'Use a whole number from 0 to 365.', field: 'from' });
    assert.deepStrictEqual(check({ from: '3', to: '2' }), { error: 'Latest can’t be less than Earliest.', field: 'to' });
    assert.deepStrictEqual(check({ to: 'invalid' }), { error: 'Use a whole number from 0 to 365.', field: 'to' });
    assert.deepStrictEqual(check({ unit: 'years' }), { error: 'Choose days, weeks or months.', field: 'unit' });
    assert.strictEqual(check({ from: ' 2 ', to: '2' }).value.to, 2);
});

test('AC-26 query sentence', () => {
    const say = (input) => app.describeOffsetQuery({ base: '2026-11-30', from: '', to: '', unit: 'weeks', ...input });
    assert.strictEqual(say({}), 'For example, Earliest 1 and Latest 2 in weeks gives the dates 1 to 2 weeks after Mon, Nov 30, 2026.');
    assert.strictEqual(say({ from: '1', to: '2' }), 'Dates 1 to 2 weeks after Mon, Nov 30, 2026.');
    assert.strictEqual(say({ from: '6', unit: 'months' }), 'The date 6 months after Mon, Nov 30, 2026.');
    assert.strictEqual(say({ from: '1', to: '1', unit: 'days' }), 'The date 1 day after Mon, Nov 30, 2026.');
    assert.strictEqual(say({ from: '3', to: '2' }), '');
    assert.strictEqual(say({ from: 'invalid' }), '');
    assert.strictEqual(say({ base: '', from: '0', to: '1' }), 'Dates 0 to 1 week after the start date.');
});

test('AC-29 Depo weekend note', () => {
    const w = windowFor('2026-09-05');
    assert.strictEqual(app.weekdayDate.format(w.start), 'Sat, Nov 21, 2026');
    assert.strictEqual(app.weekdayDate.format(w.end), 'Sat, Dec 5, 2026');
    assert.strictEqual(app.describeWeekendNote(w),
        'The window starts or ends on a weekend. Earliest weekday: Mon, Nov 23, 2026. Latest weekday: Fri, Dec 4, 2026.');
    assert.strictEqual(app.describeWeekendNote(windowFor('2026-08-20')), ''); // Thu – Thu
});

test('AC-31 theme choice', () => {
    assert.strictEqual(app.resolveTheme(null, true), 'light');
    assert.strictEqual(app.resolveTheme(null, false), 'dark');
    assert.strictEqual(app.resolveTheme('dark', true), 'dark');
    assert.strictEqual(app.resolveTheme('light', false), 'light');
    assert.strictEqual(app.resolveTheme('blue', false), 'dark');
});

// Runs fn with the page in Spanish, then puts English back for the other tests
function inSpanish(fn) {
    app.setLanguage('es');
    try {
        fn();
    } finally {
        app.setLanguage('en');
    }
}

test('REQ-17 every string exists in both languages', () => {
    const strings = app.STRINGS;
    const missing = Object.keys(strings.en).filter((key) => !(key in strings.es));
    const extra = Object.keys(strings.es).filter((key) => !(key in strings.en) && !(key.replace(/_one$/, '') in strings.en));
    assert.deepStrictEqual(plain({ missing, extra }), { missing: [], extra: [] });
});

test('AC-38 Spanish status, summary and dates in US format', () => {
    inSpanish(() => {
        const upcoming = windowFor('2026-08-20');
        assert.strictEqual(app.describeStatus(upcoming), 'Abre en 16 días');
        assert.deepStrictEqual(plain(app.describeCountdown(upcoming)),
            { value: 16, unit: 'días', caption: 'para que abra la ventana' });
        assert.strictEqual(app.longDate.format(upcoming.start), 'Nov 5, 2026');

        const open = windowFor('2026-07-25'); // ends Oct 24: 4 days left
        assert.strictEqual(app.describeStatus(open), 'Abierta · quedan 4 días');
        assert.strictEqual(app.describeStatus(windowFor('2026-07-21')), 'Hoy es el último día');
        assert.strictEqual(app.describeStatus(windowFor('2026-07-21', date('2026-10-19'))), 'Abierta · queda 1 día');
        assert.strictEqual(app.describeCountdown(windowFor('2026-07-21', date('2026-10-19'))).caption, 'queda en la ventana');

        assert.strictEqual(app.describeStatus(windowFor('2026-06-01')), 'Venció hace 50 días');
        assert.strictEqual(app.describeSinceShot(windowFor('2026-07-13')).caption, 'desde la última inyección · 14 semanas, 1 día');
        assert.strictEqual(app.formatWeeks(30), '4 semanas, 2 días');
    });
});

test('AC-39 Spanish validation', () => {
    inSpanish(() => {
        assert.strictEqual(app.validateLastShot('', TODAY).error, 'Selecciona la fecha de la última inyección.');
        assert.strictEqual(app.validateLastShot('2026-10-21', TODAY).error, 'La fecha de la última inyección no puede ser futura.');
        assert.strictEqual(app.validateLastShot('2026-02-30', TODAY).error, 'Escribe una fecha válida.');
        assert.strictEqual(app.validateOffset({ base: '2026-11-30', from: '3', to: '2', unit: 'weeks' }).error,
            'Hasta no puede ser menor que Desde.');
    });
});

test('AC-40 Spanish query sentence, offsets and weekend note', () => {
    inSpanish(() => {
        const query = { base: '2026-11-30', from: '1', to: '2', unit: 'weeks' };
        assert.strictEqual(app.describeOffsetQuery(query), 'Fechas de 1 a 2 semanas después de Mon, Nov 30, 2026.');
        assert.strictEqual(app.describeOffsetQuery({ ...query, from: '6', to: '', unit: 'months' }),
            'La fecha 6 meses después de Mon, Nov 30, 2026.');
        assert.strictEqual(app.formatOffset(1, 'months'), '1 mes');

        const range = app.getDateRange(app.validateOffset(query).value, TODAY);
        assert.strictEqual(app.formatOffsetShort(range), '1–2 sem');
        assert.strictEqual(app.describeWeekendNote(windowFor('2026-09-05')),
            'La ventana empieza o termina en fin de semana. Primer día entre semana: Mon, Nov 23, 2026. Último día entre semana: Fri, Dec 4, 2026.');
    });
    // Back in English, nothing leaked
    assert.strictEqual(app.describeStatus(windowFor('2026-08-20')), 'Opens in 16 days');
});

test('AC-41 language choice', () => {
    assert.strictEqual(app.resolveLanguage(null, 'es-MX'), 'es');
    assert.strictEqual(app.resolveLanguage(null, 'es'), 'es');
    assert.strictEqual(app.resolveLanguage(null, 'en-US'), 'en');
    assert.strictEqual(app.resolveLanguage(null, undefined), 'en');
    assert.strictEqual(app.resolveLanguage('en', 'es-MX'), 'en');
    assert.strictEqual(app.resolveLanguage('es', 'en-US'), 'es');
    assert.strictEqual(app.resolveLanguage('fr', 'en-US'), 'en');
});

let failures = 0;
for (const { name, fn } of tests) {
    try {
        fn();
    } catch (error) {
        failures++;
        console.error(`  ✗ [${process.env.TZ}] ${name}\n    ${error.message.split('\n').join('\n    ')}`);
    }
}
console.log(`${failures ? '✗' : '✓'} ${process.env.TZ}: ${tests.length - failures}/${tests.length} passed`);
process.exit(failures ? 1 : 0);
