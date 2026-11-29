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
