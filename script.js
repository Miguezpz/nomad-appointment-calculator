'use strict';

// Depo-Provera calendar: next dose is due 11 to 13 weeks after the last one
const WINDOW_START_DAYS = 77; // 11 weeks
const WINDOW_END_DAYS = 91;   // 13 weeks
const TIMELINE_DAYS = 105;    // 15 weeks, leaves room to show overdue patients
const MS_PER_DAY = 24 * 60 * 60 * 1000;
// Old links to the General tool used #date-calculator (REQ-11.2)
const TAB_ALIASES = { 'date-calculator': 'general' };
const LIVE_UPDATE_DELAY_MS = 400; // Long enough to type a year without flashing year 0002

// Date Calculator
const MAX_OFFSET = 365;
const OFFSET_UNITS = ['days', 'weeks', 'months'];
const CALENDAR_MAX_DAYS = 42; // Longer windows make the calendar too tall to scan

// Theme (REQ-15): 'theme' is the only key this app ever stores, and only 'light' or 'dark'
const THEME_STORAGE_KEY = 'theme';
const THEME_COLORS = { light: '#f4f4ff', dark: '#07071a' }; // Same as --bg in styles.css
const THEME_REVEAL_MS = 350;
const COUNT_UP_MS = 500;

// Language (REQ-17): stored under 'lang', only 'en' or 'es'. Dates stay en-US in both.
const LANG_STORAGE_KEY = 'lang';
const LANGUAGES = ['en', 'es'];
let currentLang = 'en';

// Every string the page shows or announces. {name} is filled by t(); a key ending in
// _one is used instead when params.count is 1. The protocol* keys are clinic protocol
// (REQ-3, REQ-4, REQ-17.5): copy them exactly, never reword.
const STRINGS = {
    en: {
        pageTitle: 'Appointment Date Calculator',
        pageDescription: 'Find the right dates to book follow-up appointments: the Depo-Provera injection window and any interval in days, weeks or months.',
        subtitle: 'Find the right dates to book follow-up appointments.',
        themeToLight: 'Switch to light theme',
        themeToDark: 'Switch to dark theme',
        tools: 'Calculators',
        depoName: 'Depo Shot',
        depoDesc: 'Next injection · 11–13 weeks',
        generalName: 'General',
        generalDesc: 'Any interval · days, weeks or months',
        depoIntro: 'Enter the date of the patient\'s last Depo-Provera injection to see when the next one is due and how to book it.',
        lastShotLabel: 'Last injection date',
        lastShotHint: 'The next dose is due 11–13 weeks (77–91 days) later. Press ',
        escToClear: ' to clear.',
        findWindow: 'Find injection window',
        emptyTitle: 'Your dates will appear here',
        depoEmptyBefore: 'Enter the last injection date and press ',
        emptyAfter: '.',
        depoResult: 'Depo Shot result',
        generalIntro: 'Pick a start date and how long after it the appointment should be.',
        startDateLabel: 'Start date',
        todayButton: 'Today',
        startDateHint: 'The date to count from: a past date, today or a future date.',
        offsetLegend: 'How long after the start date?',
        earliest: 'Earliest',
        latest: 'Latest',
        optional: '(optional)',
        unit: 'Unit',
        fromPlaceholder: 'e.g. 1',
        toPlaceholder: 'e.g. 2',
        days: 'days',
        weeks: 'weeks',
        months: 'months',
        offsetHint: 'Leave Latest empty to get a single date. Press ',
        findDates: 'Find dates',
        generalEmptyBefore: 'Pick a start date, enter how long after it and press ',
        generalResult: 'General result',
        footer: 'Nothing you enter is saved or sent. This is a scheduling aid — always follow clinic protocol.',

        // Results
        scheduledBetween: 'The next injection must be scheduled between:',
        earliestWeeks: 'Earliest · 11 weeks',
        latestWeeks: 'Latest · 13 weeks',
        windowCalendar: 'Window calendar',
        weekend: 'Weekend',
        today: 'Today',
        showExample: 'Show example',
        openFullSize: 'Open full size',
        pcpExampleAlt: 'PCP Appointment Example',
        dalilaExampleAlt: 'Dalila Appointment Example',
        appointmentDate: 'Appointment Date',
        appointmentWindow: 'Appointment Window',
        dateLabel: 'Date',
        lastShotTimeline: 'Last shot · {date}',
        startTimeline: 'Start · {date}',
        todayDay: 'Today · day {day}',
        depoWindowShort: '11–13 wks',
        announceExpired: 'Time window expired. The deadline was {date}. Treatment must be restarted.',
        announceWindow: 'Next injection window: {start} to {end}. {status}.',
        announceRange: '{kind}: {when}. {status}.',
        dateRange: '{start} to {end}',

        // Protocol: onTimeTemplate (REQ-3)
        protocolOnTimeTitle: 'Next Injection Window',
        protocolOnTimeHeading: 'Instructions (Depo Follow-Up)',
        protocolReasonLabel: 'Reason:',
        protocolReasonFollowUp: 'Depo Follow-Up.',
        protocolPcpLabel: 'Schedule with PCP:',
        protocolDalilaLabel: 'Schedule with Dalila:',
        protocolKaren: 'Karen DOES NOT perform Depo follow-ups',
        protocolNoteLabel: 'Internal Note:',
        protocolNote: 'Dalila will convert this appointment into a 15M-FP.',
        // Protocol: expiredTemplate (REQ-4)
        protocolExpiredTitle: 'Time Window Expired',
        protocolMissedBefore: 'The patient missed their injection window (deadline was ',
        protocolMissedAfter: ').',
        protocolRestart: 'Treatment must be restarted.',
        protocolExpiredHeading: 'Instructions',
        protocolScheduleWithLabel: 'Schedule with:',
        protocolScheduleWithPcp: 'PCP (Primary Care Provider).',
        protocolTypeLabel: 'Appointment Type:',
        protocolReasonInitial: 'Initial Depo Shot',

        // Status and summary
        statusExpired: 'Expired {days} ago',
        statusUpcoming: 'Opens in {days}',
        statusLastDay: 'Last day is today',
        statusOpen: 'Open now · {days} left',
        pastDeadline: 'past the deadline',
        untilOpens: 'until the window opens',
        lastDayCaption: 'is the last day of the window',
        leftInWindow: 'left in the window',
        sinceShot: 'since the last shot',
        sinceShotWeeks: 'since the last shot · {weeks}',
        dayToday: 'today',
        dayOpens: 'window opens',
        dayLast: 'last day',
        statusPassed: 'Passed {days} ago',
        statusIn: 'In {days}',
        pastDate: 'past this date',
        untilDate: 'until this date',
        isTheDate: 'is the date',
        afterStart: 'after the start date',

        // Validation
        errorStartDate: 'Please select the start date.',
        errorValidDate: 'Please enter a valid date.',
        errorEarliest: 'Enter how long after the start date (Earliest).',
        errorWholeNumber: 'Use a whole number from 0 to 365.',
        errorLatestOrder: 'Latest can’t be less than Earliest.',
        errorUnit: 'Choose days, weeks or months.',
        errorLastShot: 'Please select the date of the last injection.',
        errorFuture: 'The last injection date can’t be in the future.',

        // Query sentence and weekend notes
        theStartDate: 'the start date',
        queryExample: 'For example, Earliest 1 and Latest 2 in weeks gives the dates 1 to 2 weeks after {after}.',
        querySingle: 'The date {offset} after {after}.',
        queryRange: 'Dates {from} to {offset} after {after}.',
        weekendDay: '{weekday} is a weekend day',
        noWeekdays: 'This window has no weekdays',
        closestWeekdays: '{subject}. Closest weekdays: {before} or {after}.',
        earliestWeekday: 'Earliest weekday: {date}.',
        latestWeekday: 'Latest weekday: {date}.',
        weekendWindow: 'The window starts or ends on a weekend. {notes}',
    },
    es: {
        pageTitle: 'Calculadora de fechas de citas',
        pageDescription: 'Encuentra las fechas correctas para agendar citas de seguimiento: la ventana de inyección de Depo-Provera y cualquier intervalo en días, semanas o meses.',
        subtitle: 'Encuentra las fechas correctas para agendar citas de seguimiento.',
        themeToLight: 'Cambiar a tema claro',
        themeToDark: 'Cambiar a tema oscuro',
        tools: 'Calculadoras',
        depoName: 'Inyección Depo',
        depoDesc: 'Próxima inyección · 11–13 semanas',
        generalName: 'General',
        generalDesc: 'Cualquier intervalo · días, semanas o meses',
        depoIntro: 'Escribe la fecha de la última inyección de Depo-Provera del paciente para ver cuándo toca la siguiente y cómo agendarla.',
        lastShotLabel: 'Fecha de la última inyección',
        lastShotHint: 'La siguiente dosis toca 11–13 semanas (77–91 días) después. Pulsa ',
        escToClear: ' para borrar.',
        findWindow: 'Buscar ventana de inyección',
        emptyTitle: 'Aquí aparecerán tus fechas',
        depoEmptyBefore: 'Escribe la fecha de la última inyección y pulsa ',
        emptyAfter: '.',
        depoResult: 'Resultado de Inyección Depo',
        generalIntro: 'Elige una fecha de inicio y cuánto tiempo después debe ser la cita.',
        startDateLabel: 'Fecha de inicio',
        todayButton: 'Hoy',
        startDateHint: 'La fecha desde la que se cuenta: pasada, hoy o futura.',
        offsetLegend: '¿Cuánto tiempo después de la fecha de inicio?',
        earliest: 'Desde',
        latest: 'Hasta',
        optional: '(opcional)',
        unit: 'Unidad',
        fromPlaceholder: 'p. ej. 1',
        toPlaceholder: 'p. ej. 2',
        days: 'días',
        weeks: 'semanas',
        months: 'meses',
        offsetHint: 'Deja Hasta vacío para obtener una sola fecha. Pulsa ',
        findDates: 'Buscar fechas',
        generalEmptyBefore: 'Elige una fecha de inicio, indica cuánto tiempo después y pulsa ',
        generalResult: 'Resultado de General',
        footer: 'Nada de lo que escribes se guarda ni se envía. Es una ayuda para agendar: sigue siempre el protocolo de la clínica.',

        scheduledBetween: 'La próxima inyección debe agendarse entre:',
        earliestWeeks: 'Desde · 11 semanas',
        latestWeeks: 'Hasta · 13 semanas',
        windowCalendar: 'Calendario de la ventana',
        weekend: 'Fin de semana',
        today: 'Hoy',
        showExample: 'Ver ejemplo',
        openFullSize: 'Abrir en tamaño completo',
        pcpExampleAlt: 'Ejemplo de cita con PCP',
        dalilaExampleAlt: 'Ejemplo de cita con Dalila',
        appointmentDate: 'Fecha de la cita',
        appointmentWindow: 'Ventana de la cita',
        dateLabel: 'Fecha',
        lastShotTimeline: 'Última inyección · {date}',
        startTimeline: 'Inicio · {date}',
        todayDay: 'Hoy · día {day}',
        depoWindowShort: '11–13 sem',
        announceExpired: 'Ventana de tiempo vencida. La fecha límite fue {date}. Se debe reiniciar el tratamiento.',
        announceWindow: 'Próxima ventana de inyección: {start} a {end}. {status}.',
        announceRange: '{kind}: {when}. {status}.',
        dateRange: '{start} a {end}',

        protocolOnTimeTitle: 'Próxima ventana de inyección',
        protocolOnTimeHeading: 'Instrucciones (seguimiento de Depo)',
        protocolReasonLabel: 'Motivo:',
        protocolReasonFollowUp: 'Seguimiento de Depo.',
        protocolPcpLabel: 'Agendar con PCP:',
        protocolDalilaLabel: 'Agendar con Dalila:',
        protocolKaren: 'Karen NO realiza seguimientos de Depo',
        protocolNoteLabel: 'Nota interna:',
        protocolNote: 'Dalila convertirá esta cita en una 15M-FP.',
        protocolExpiredTitle: 'Ventana de tiempo vencida',
        protocolMissedBefore: 'El paciente perdió su ventana de inyección (la fecha límite fue ',
        protocolMissedAfter: ').',
        protocolRestart: 'Se debe reiniciar el tratamiento.',
        protocolExpiredHeading: 'Instrucciones',
        protocolScheduleWithLabel: 'Agendar con:',
        protocolScheduleWithPcp: 'PCP (médico de atención primaria).',
        protocolTypeLabel: 'Tipo de cita:',
        protocolReasonInitial: 'Inyección inicial de Depo',

        statusExpired: 'Venció hace {days}',
        statusUpcoming: 'Abre en {days}',
        statusLastDay: 'Hoy es el último día',
        statusOpen: 'Abierta · quedan {days}',
        statusOpen_one: 'Abierta · queda {days}',
        pastDeadline: 'después de la fecha límite',
        untilOpens: 'para que abra la ventana',
        lastDayCaption: 'es el último día de la ventana',
        leftInWindow: 'quedan en la ventana',
        leftInWindow_one: 'queda en la ventana',
        sinceShot: 'desde la última inyección',
        sinceShotWeeks: 'desde la última inyección · {weeks}',
        dayToday: 'hoy',
        dayOpens: 'abre la ventana',
        dayLast: 'último día',
        statusPassed: 'Pasó hace {days}',
        statusIn: 'En {days}',
        pastDate: 'después de esta fecha',
        untilDate: 'para esta fecha',
        isTheDate: 'es la fecha',
        afterStart: 'después de la fecha de inicio',

        errorStartDate: 'Selecciona la fecha de inicio.',
        errorValidDate: 'Escribe una fecha válida.',
        errorEarliest: 'Indica cuánto tiempo después de la fecha de inicio (Desde).',
        errorWholeNumber: 'Usa un número entero del 0 al 365.',
        errorLatestOrder: 'Hasta no puede ser menor que Desde.',
        errorUnit: 'Elige días, semanas o meses.',
        errorLastShot: 'Selecciona la fecha de la última inyección.',
        errorFuture: 'La fecha de la última inyección no puede ser futura.',

        theStartDate: 'la fecha de inicio',
        queryExample: 'Por ejemplo, Desde 1 y Hasta 2 en semanas da las fechas de 1 a 2 semanas después de {after}.',
        querySingle: 'La fecha {offset} después de {after}.',
        queryRange: 'Fechas de {from} a {offset} después de {after}.',
        weekendDay: '{weekday} es fin de semana',
        noWeekdays: 'Esta ventana no tiene días entre semana',
        closestWeekdays: '{subject}. Días entre semana más cercanos: {before} o {after}.',
        earliestWeekday: 'Primer día entre semana: {date}.',
        latestWeekday: 'Último día entre semana: {date}.',
        weekendWindow: 'La ventana empieza o termina en fin de semana. {notes}',
    },
};

// Singular and plural of each unit; Spanish plurals aren't just "+s" (mes → meses)
const UNIT_WORDS = {
    en: { day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'] },
    es: { day: ['día', 'días'], week: ['semana', 'semanas'], month: ['mes', 'meses'] },
};
// Timeline window label: "1–2 wks", "10 days", "3 mo"
const SHORT_UNITS = {
    en: { days: ['day', 'days'], weeks: ['wk', 'wks'], months: ['mo', 'mo'] },
    es: { days: ['día', 'días'], weeks: ['sem', 'sem'], months: ['mes', 'meses'] },
};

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

// Adds calendar months; a day the target month doesn't have becomes its last day
function addMonths(date, months) {
    const result = new Date(date);
    const day = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() + months);

    const lastDay = new Date(result);
    lastDay.setMonth(lastDay.getMonth() + 1, 0);
    result.setDate(Math.min(day, lastDay.getDate()));
    return result;
}

function addOffset(date, amount, unit) {
    if (unit === 'months') return addMonths(date, amount);
    return addDays(date, unit === 'weeks' ? amount * 7 : amount);
}

function isWeekend(date) {
    return date.getDay() === 0 || date.getDay() === 6;
}

// Moves forward (1) or back (-1) until the date is Monday–Friday
function shiftToWeekday(date, direction) {
    let result = date;
    while (isWeekend(result)) result = addDays(result, direction);
    return result;
}

/* --------------------------------------------------------------------------
   Language (REQ-17)
   -------------------------------------------------------------------------- */
function setLanguage(lang) {
    currentLang = LANGUAGES.includes(lang) ? lang : 'en';
}

// A saved choice wins; otherwise Spanish for a Spanish browser, English for the rest
function resolveLanguage(saved, browserLanguage) {
    if (LANGUAGES.includes(saved)) return saved;
    return /^es\b/i.test(browserLanguage || '') ? 'es' : 'en';
}

function t(key, params = {}) {
    const strings = STRINGS[currentLang];
    const text = (params.count === 1 && strings[`${key}_one`]) || strings[key] || STRINGS.en[key];
    return text.replace(/\{(\w+)\}/g, (match, name) => String(params[name]));
}

function unitWord(count, word) {
    return UNIT_WORDS[currentLang][word][count === 1 ? 0 : 1];
}

function dayUnit(count) {
    return unitWord(count, 'day');
}

// pluralize(3, 'week') → "3 weeks" / "3 semanas"
function pluralize(count, word) {
    return `${count} ${unitWord(count, word)}`;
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
// Both edges are inclusive
function getWindowStatus(start, end, today) {
    if (today > end) return 'expired';
    if (today < start) return 'upcoming';
    return 'open';
}

function getInjectionWindow(lastShotDate, today) {
    const start = addDays(lastShotDate, WINDOW_START_DAYS);
    const end = addDays(lastShotDate, WINDOW_END_DAYS);

    return {
        start,
        end,
        status: getWindowStatus(start, end, today),
        daysSinceShot: daysBetween(lastShotDate, today),
        daysUntilStart: daysBetween(today, start),
        daysUntilEnd: daysBetween(today, end),
    };
}

function describeStatus(injectionWindow) {
    switch (injectionWindow.status) {
        case 'expired':
            return t('statusExpired', { days: pluralize(-injectionWindow.daysUntilEnd, 'day') });
        case 'upcoming':
            return t('statusUpcoming', { days: pluralize(injectionWindow.daysUntilStart, 'day') });
        default:
            return injectionWindow.daysUntilEnd === 0
                ? t('statusLastDay')
                : t('statusOpen', { days: pluralize(injectionWindow.daysUntilEnd, 'day'), count: injectionWindow.daysUntilEnd });
    }
}

// Main figure of the summary strip; value is a number unless it's the last day
function describeCountdown(injectionWindow) {
    switch (injectionWindow.status) {
        case 'expired': {
            const days = -injectionWindow.daysUntilEnd;
            return { value: days, unit: dayUnit(days), caption: t('pastDeadline') };
        }
        case 'upcoming': {
            const days = injectionWindow.daysUntilStart;
            return { value: days, unit: dayUnit(days), caption: t('untilOpens') };
        }
        default: {
            const days = injectionWindow.daysUntilEnd;
            return days === 0
                ? { value: t('today'), unit: '', caption: t('lastDayCaption') }
                : { value: days, unit: dayUnit(days), caption: t('leftInWindow', { count: days }) };
        }
    }
}

function describeSinceShot(injectionWindow) {
    const days = injectionWindow.daysSinceShot;
    const caption = days >= 7 ? t('sinceShotWeeks', { weeks: formatWeeks(days) }) : t('sinceShot');
    return { value: days, unit: dayUnit(days), caption };
}

// Every day of a window ({ start, end }), flagged for the calendar
function getWindowDays(dateWindow, today) {
    const length = daysBetween(dateWindow.start, dateWindow.end);
    const days = [];
    for (let index = 0; index <= length; index++) {
        const date = addDays(dateWindow.start, index);
        days.push({
            date,
            isWeekend: isWeekend(date),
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
    if (day.isToday) notes.push(t('dayToday'));
    if (day.isStart) notes.push(t('dayOpens'));
    if (day.isEnd) notes.push(t('dayLast'));
    return [weekdayDate.format(day.date), ...notes].join(', ');
}

/* --------------------------------------------------------------------------
   Date Calculator logic
   -------------------------------------------------------------------------- */
function parseWholeNumber(value) {
    const text = String(value).trim();
    return /^\d{1,3}$/.test(text) && Number(text) <= MAX_OFFSET ? Number(text) : null;
}

// Raw form values → { value } or { error, field } (field gets aria-invalid)
function validateOffset({ base, from, to, unit }) {
    if (!base) return { error: t('errorStartDate'), field: 'base' };
    const baseDate = parseInputValue(base);
    if (!baseDate) return { error: t('errorValidDate'), field: 'base' };

    if (String(from).trim() === '') return { error: t('errorEarliest'), field: 'from' };
    const fromAmount = parseWholeNumber(from);
    if (fromAmount === null) return { error: t('errorWholeNumber'), field: 'from' };

    let toAmount = fromAmount;
    if (String(to).trim() !== '') {
        toAmount = parseWholeNumber(to);
        if (toAmount === null) return { error: t('errorWholeNumber'), field: 'to' };
        if (toAmount < fromAmount) return { error: t('errorLatestOrder'), field: 'to' };
    }

    if (!OFFSET_UNITS.includes(unit)) return { error: t('errorUnit'), field: 'unit' };

    return { value: { base: baseDate, from: fromAmount, to: toAmount, unit } };
}

// Restates the form as a sentence while it's being filled; '' when the numbers don't fit
function describeOffsetQuery({ base, from, to, unit }) {
    const baseDate = parseInputValue(base);
    const after = baseDate ? weekdayDate.format(baseDate) : t('theStartDate');
    const fromAmount = parseWholeNumber(from);
    if (String(from).trim() === '' || !OFFSET_UNITS.includes(unit)) {
        return t('queryExample', { after });
    }
    if (fromAmount === null) return '';

    const toAmount = String(to).trim() === '' ? fromAmount : parseWholeNumber(to);
    if (toAmount === null || toAmount < fromAmount) return '';

    return toAmount === fromAmount
        ? t('querySingle', { offset: formatOffset(fromAmount, unit), after })
        : t('queryRange', { from: fromAmount, offset: formatOffset(toAmount, unit), after });
}

function getDateRange({ base, from, to, unit }, today) {
    const start = addOffset(base, from, unit);
    const end = addOffset(base, to, unit);

    return {
        base,
        from,
        to,
        unit,
        start,
        end,
        status: getWindowStatus(start, end, today),
        isSingleDay: start.getTime() === end.getTime(),
        startDay: daysBetween(base, start),
        endDay: daysBetween(base, end),
        daysSinceBase: daysBetween(base, today),
        daysUntilStart: daysBetween(today, start),
        daysUntilEnd: daysBetween(today, end),
    };
}

function describeRangeStatus(range) {
    if (range.status === 'expired') return t('statusPassed', { days: pluralize(-range.daysUntilEnd, 'day') });
    if (!range.isSingleDay) return describeStatus(range);
    return range.status === 'upcoming' ? t('statusIn', { days: pluralize(range.daysUntilStart, 'day') }) : t('today');
}

function describeRangeCountdown(range) {
    if (!range.isSingleDay) return describeCountdown(range);
    switch (range.status) {
        case 'expired': {
            const days = -range.daysUntilEnd;
            return { value: days, unit: dayUnit(days), caption: t('pastDate') };
        }
        case 'upcoming': {
            const days = range.daysUntilStart;
            return { value: days, unit: dayUnit(days), caption: t('untilDate') };
        }
        default:
            return { value: t('today'), unit: '', caption: t('isTheDate') };
    }
}

// Second summary figure: how far the window is from the base date, in days
function describeOffsetSpan(range) {
    const value = range.isSingleDay ? range.startDay : `${range.startDay}–${range.endDay}`;
    return { value, unit: dayUnit(range.endDay), caption: t('afterStart') };
}

// "1 week", "6 weeks", "0 days" (unit is 'days', 'weeks' or 'months')
function formatOffset(amount, unit) {
    return pluralize(amount, unit.replace(/s$/, ''));
}

// Short label under the timeline window: "1–2 wks", "10 days", "3 mo"
function formatOffsetShort(range) {
    const amount = range.from === range.to ? range.from : `${range.from}–${range.to}`;
    return `${amount} ${SHORT_UNITS[currentLang][range.unit][range.to === 1 ? 0 : 1]}`;
}

// Timeline length: the window end plus ~15% to show how late "late" is
function getTimelineDays(range) {
    return range.endDay + Math.max(2, Math.round(range.endDay * 0.15));
}

function shouldShowCalendar(range) {
    return !range.isSingleDay && range.endDay - range.startDay <= CALENDAR_MAX_DAYS;
}

// The clinic doesn't book on weekends; returns '' when no edge falls on one
function describeWeekendNote(range) {
    const startOnWeekend = isWeekend(range.start);
    const endOnWeekend = isWeekend(range.end);
    if (!startOnWeekend && !endOnWeekend) return '';

    const earliest = shiftToWeekday(range.start, 1);
    const latest = shiftToWeekday(range.end, -1);
    if (earliest > latest) {
        const before = weekdayDate.format(shiftToWeekday(range.start, -1));
        const after = weekdayDate.format(shiftToWeekday(range.end, 1));
        const subject = range.isSingleDay
            ? t('weekendDay', { weekday: weekdayName.format(range.start) })
            : t('noWeekdays');
        return t('closestWeekdays', { subject, before, after });
    }

    const notes = [];
    if (startOnWeekend) notes.push(t('earliestWeekday', { date: weekdayDate.format(earliest) }));
    if (endOnWeekend) notes.push(t('latestWeekday', { date: weekdayDate.format(latest) }));
    return t('weekendWindow', { notes: notes.join(' ') });
}

// A saved choice wins; otherwise follow the device. The <head> script mirrors this rule.
function resolveTheme(saved, deviceIsLight) {
    if (saved === 'light' || saved === 'dark') return saved;
    return deviceIsLight ? 'light' : 'dark';
}

function validateLastShot(value, today) {
    if (!value) return { error: t('errorLastShot') };

    const date = parseInputValue(value);
    if (!date) return { error: t('errorValidDate') };
    if (date > today) return { error: t('errorFuture') };

    return { date };
}

/* --------------------------------------------------------------------------
   UI
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
    const templates = {
        onTime: document.getElementById('onTimeTemplate'),
        expired: document.getElementById('expiredTemplate'),
        range: document.getElementById('rangeTemplate'),
        timeline: document.getElementById('timelineTemplate'),
        calendar: document.getElementById('calendarTemplate'),
        calendarDay: document.getElementById('calendarDayTemplate'),
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const languageListeners = []; // Each tool redraws what it shows when the language changes

    initLanguage();
    initTheme();
    initPrinting();
    initTabs();
    initDepo();
    initDateCalculator();

    /* ----- Theme (REQ-15) ----- */
    function initTheme() {
        const button = document.getElementById('themeToggle');
        const deviceLight = window.matchMedia('(prefers-color-scheme: light)');

        applyTheme(resolveTheme(readSavedTheme(), deviceLight.matches));

        button.addEventListener('click', () => {
            const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
            button.dataset.switched = ''; // Lets the new icon turn in (CSS); not on page load
            saveTheme(next);

            if (reducedMotion.matches || !document.startViewTransition) {
                applyTheme(next);
                return;
            }
            // The new theme grows as a circle from the button (REQ-10.3)
            const { left, top, width, height } = button.getBoundingClientRect();
            const x = left + width / 2;
            const y = top + height / 2;
            const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
            const transition = document.startViewTransition(() => applyTheme(next));
            transition.ready.then(() => {
                document.documentElement.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                    { duration: THEME_REVEAL_MS, easing: 'ease-out', pseudoElement: '::view-transition-new(root)' }
                );
            }).catch(() => {}); // Skipped transitions still apply the theme
        });

        // Until the user picks a theme, keep following the device
        deviceLight.addEventListener('change', () => {
            if (!readSavedTheme()) applyTheme(resolveTheme(null, deviceLight.matches));
        });

        languageListeners.push(() => applyTheme(document.documentElement.dataset.theme));

        function applyTheme(theme) {
            document.documentElement.dataset.theme = theme;
            document.querySelector('meta[name="theme-color"]').content = THEME_COLORS[theme];
            button.setAttribute('aria-label', t(theme === 'light' ? 'themeToDark' : 'themeToLight'));
        }
    }

    function readSavedTheme() {
        return readSaved(THEME_STORAGE_KEY);
    }

    function saveTheme(theme) {
        save(THEME_STORAGE_KEY, theme);
    }

    // Storage can be off (private mode, some file:// setups); the buttons still work for this page
    function readSaved(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function save(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
            // Not saved; the choice lasts until the page is closed
        }
    }

    /* ----- Language (REQ-17) ----- */
    function initLanguage() {
        const button = document.getElementById('langToggle');
        const names = { en: 'English', es: 'Español' };

        setLanguage(resolveLanguage(readSaved(LANG_STORAGE_KEY), navigator.language));
        applyLanguage();

        button.addEventListener('click', () => {
            setLanguage(currentLang === 'es' ? 'en' : 'es');
            save(LANG_STORAGE_KEY, currentLang);
            applyLanguage();
            languageListeners.forEach((redraw) => redraw());
        });

        // Static copy lives in the page and the templates; results are cloned from these
        function applyLanguage() {
            document.documentElement.lang = currentLang;
            translate(document);
            Object.values(templates).forEach((template) => translate(template.content));

            // The button offers the other language, named in that language
            const other = currentLang === 'es' ? 'en' : 'es';
            button.lang = other;
            button.setAttribute('aria-label', names[other]);
            button.querySelector('.lang-code').textContent = other.toUpperCase();
        }
    }

    function translate(root) {
        root.querySelectorAll('[data-i18n]').forEach((element) => {
            element.textContent = t(element.dataset.i18n);
        });
        root.querySelectorAll('[data-i18n-attr]').forEach((element) => {
            element.dataset.i18nAttr.split(' ').forEach((pair) => {
                const [attribute, key] = pair.split(':');
                element.setAttribute(attribute, t(key));
            });
        });
    }

    /* ----- Printing (REQ-16) ----- */
    // Prints in light colors with screenshots open, then puts the page back as it was
    function initPrinting() {
        let restore = null;

        window.addEventListener('beforeprint', () => {
            const root = document.documentElement;
            const theme = root.dataset.theme;
            const closed = [...document.querySelectorAll('.appt-example:not([open])')];
            root.dataset.theme = 'light';
            closed.forEach((details) => { details.open = true; });
            restore = () => {
                root.dataset.theme = theme;
                closed.forEach((details) => { details.open = false; });
            };
        });

        window.addEventListener('afterprint', () => {
            if (restore) restore();
            restore = null;
        });
    }

    /* ----- Tabs (REQ-11) ----- */
    function initTabs() {
        const tabList = document.querySelector('[role="tablist"]');
        const tabs = [...tabList.querySelectorAll('[role="tab"]')];
        const keyTargets = { ArrowRight: 1, ArrowLeft: -1 };

        tabs.forEach((tab) => tab.addEventListener('click', () => selectTab(tab, true)));

        tabList.addEventListener('keydown', (event) => {
            const index = tabs.indexOf(document.activeElement);
            if (index === -1) return;

            let next;
            if (event.key in keyTargets) next = (index + keyTargets[event.key] + tabs.length) % tabs.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = tabs.length - 1;
            else return;

            event.preventDefault();
            selectTab(tabs[next], true);
            tabs[next].focus();
        });

        window.addEventListener('hashchange', selectFromHash);
        selectFromHash();

        function selectFromHash() {
            const requested = location.hash.slice(1);
            const name = TAB_ALIASES[requested] || requested;
            const tab = tabs.find((item) => item.dataset.tab === name) || tabs[0];
            // An alias is rewritten to the current name so copied links stay current
            selectTab(tab, name !== requested);
        }

        function selectTab(selected, updateHash) {
            tabs.forEach((tab) => {
                const isSelected = tab === selected;
                tab.setAttribute('aria-selected', String(isSelected));
                tab.tabIndex = isSelected ? 0 : -1;
                document.getElementById(tab.getAttribute('aria-controls')).hidden = !isSelected;
            });

            if (!updateHash || location.hash === `#${selected.dataset.tab}`) return;
            // replaceState keeps tab switches out of the Back history; some browsers refuse it on file://
            try {
                history.replaceState(null, '', `#${selected.dataset.tab}`);
            } catch {
                location.hash = selected.dataset.tab;
            }
        }
    }

    /* ----- Depo Shot ----- */
    function initDepo() {
        const form = document.getElementById('depoForm');
        const inputElement = document.getElementById('lastShotDate');
        const errorElement = document.getElementById('lastShotError');
        const resultContainer = document.getElementById('resultContainer');
        const announcement = document.getElementById('resultAnnouncement');

        let liveUpdates = false; // On after the first valid calculation (REQ-6.6)
        let liveTimer = 0;
        let renderedKey = '';    // Last shot + today of the result on screen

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

        // Shows the error or result on screen again in the new language, focus untouched
        languageListeners.push(() => {
            if (!errorElement.hidden) showError(validateLastShot(inputElement.value, startOfToday()).error || '');
            if (!resultContainer.hidden) {
                renderedKey = '';
                updateFromInput();
            }
        });

        function calculateDepoDates() {
            const today = startOfToday();
            const { date, error } = validateLastShot(inputElement.value, today);

            if (error) {
                showError(error);
                hide();
                inputElement.focus();
                return;
            }

            showError('');
            liveUpdates = true;
            if (isOnScreen(date, today)) revealResult(resultContainer);
            else renderResult(date, today);
        }

        // Live recalculation: same as submit, but never moves focus
        function updateFromInput() {
            if (!inputElement.value) {
                hide();
                return;
            }

            const today = startOfToday();
            const { date, error } = validateLastShot(inputElement.value, today);
            if (error) {
                showError(error);
                hide();
            } else if (!isOnScreen(date, today)) {
                renderResult(date, today);
            }
        }

        function resetForm() {
            clearTimeout(liveTimer);
            liveUpdates = false;
            inputElement.value = '';
            showError('');
            hide();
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
            const isFirstReveal = swapResult(resultContainer, content, injectionWindow.status);
            renderedKey = resultKey(lastShotDate, today);

            announcement.textContent = injectionWindow.status === 'expired'
                ? t('announceExpired', { date: weekdayDate.format(injectionWindow.end) })
                : t('announceWindow', {
                    start: weekdayDate.format(injectionWindow.start),
                    end: weekdayDate.format(injectionWindow.end),
                    status: describeStatus(injectionWindow),
                });

            if (isFirstReveal) revealResult(resultContainer);
        }

        function buildResult(injectionWindow, lastShotDate, today) {
            const template = injectionWindow.status === 'expired' ? templates.expired : templates.onTime;
            const content = template.content.cloneNode(true);
            const countdown = describeCountdown(injectionWindow);
            const sinceShot = describeSinceShot(injectionWindow);
            const weekendNote = describeWeekendNote(injectionWindow);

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
                weekendNote,
            });

            const tiles = content.querySelectorAll('.date-tile');
            if (tiles.length === 2) {
                tiles[0].toggleAttribute('data-weekend', isWeekend(injectionWindow.start));
                tiles[1].toggleAttribute('data-weekend', isWeekend(injectionWindow.end));
            }
            const weekendSlot = content.querySelector('[data-slot="weekend"]');
            if (weekendSlot) weekendSlot.hidden = !weekendNote;
            content.querySelector('[data-slot="timeline"]').replaceWith(buildTimeline({
                startLabel: t('lastShotTimeline', { date: shortDate.format(lastShotDate) }),
                windowLabel: t('depoWindowShort'),
                totalDays: TIMELINE_DAYS,
                windowStartDay: WINDOW_START_DAYS,
                windowEndDay: WINDOW_END_DAYS,
                todayDay: injectionWindow.daysSinceShot,
            }));

            const calendarSlot = content.querySelector('[data-slot="calendar"]');
            if (calendarSlot) calendarSlot.replaceWith(buildCalendar(injectionWindow, today));

            return content;
        }

        function showError(message) {
            setFieldError(inputElement, errorElement, message);
        }

        function hide() {
            renderedKey = '';
            hideResult(resultContainer, announcement);
        }
    }

    /* ----- Date Calculator (REQ-12, REQ-13) ----- */
    function initDateCalculator() {
        const form = document.getElementById('offsetForm');
        const fields = {
            base: document.getElementById('baseDate'),
            from: document.getElementById('offsetFrom'),
            to: document.getElementById('offsetTo'),
            unit: document.getElementById('offsetUnit'),
        };
        const todayButton = document.getElementById('baseTodayButton');
        const errorElement = document.getElementById('offsetError');
        const resultContainer = document.getElementById('dateResultContainer');
        const announcement = document.getElementById('dateAnnouncement');
        const summary = document.getElementById('offsetSummary');
        let liveUpdates = false;
        let liveTimer = 0;
        let renderedKey = '';

        fields.base.value = toInputValue(startOfToday());
        updateSummary();

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            clearTimeout(liveTimer);
            calculate(false);
        });

        Object.values(fields).forEach((field) => {
            field.addEventListener('input', () => {
                showError('');
                updateSummary();
                scheduleLiveUpdate(LIVE_UPDATE_DELAY_MS);
            });
        });

        todayButton.addEventListener('click', () => {
            fields.base.value = toInputValue(startOfToday());
            showError('');
            updateSummary();
            scheduleLiveUpdate(0);
        });

        form.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            resetForm();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && !resultContainer.hidden) scheduleLiveUpdate(0);
        });

        languageListeners.push(() => {
            updateSummary();
            if (!errorElement.hidden) {
                const { error, field } = validateOffset(readForm());
                showError(error || '', fields[field]);
            }
            if (!resultContainer.hidden) {
                renderedKey = '';
                calculate(true);
            }
        });

        function scheduleLiveUpdate(delay) {
            if (!liveUpdates) return;
            clearTimeout(liveTimer);
            liveTimer = setTimeout(() => calculate(true), delay);
        }

        function readForm() {
            return {
                base: fields.base.value,
                from: readNumber(fields.from),
                to: readNumber(fields.to),
                unit: fields.unit.value,
            };
        }

        function updateSummary() {
            summary.textContent = describeOffsetQuery(readForm());
        }

        // live: no focus moves, and an unfinished entry hides the result without an error
        function calculate(live) {
            const raw = readForm();
            if (live && (!raw.base || !raw.from.trim())) {
                hide();
                return;
            }

            const { value, error, field } = validateOffset(raw);
            if (error) {
                showError(error, fields[field]);
                hide();
                if (!live) fields[field].focus();
                return;
            }

            showError('');
            liveUpdates = true;
            renderRange(value);
        }

        function renderRange(value) {
            const today = startOfToday();
            const key = [value.base.getTime(), value.from, value.to, value.unit, today.getTime()].join('|');
            if (!resultContainer.hidden && key === renderedKey) {
                revealResult(resultContainer);
                return;
            }

            const range = getDateRange(value, today);
            const content = buildRangeResult(range, today);
            const isFirstReveal = swapResult(resultContainer, content, range.status);
            renderedKey = key;

            const when = range.isSingleDay
                ? weekdayDate.format(range.start)
                : t('dateRange', { start: weekdayDate.format(range.start), end: weekdayDate.format(range.end) });
            const weekendNote = describeWeekendNote(range);
            const kind = t(range.isSingleDay ? 'appointmentDate' : 'appointmentWindow');
            announcement.textContent = t('announceRange', { kind, when, status: describeRangeStatus(range) })
                + (weekendNote ? ` ${weekendNote}` : '');

            if (isFirstReveal) revealResult(resultContainer);
        }

        function buildRangeResult(range, today) {
            const content = templates.range.content.cloneNode(true);
            const countdown = describeRangeCountdown(range);
            const span = describeOffsetSpan(range);
            const weekendNote = describeWeekendNote(range);

            fillFields(content, {
                title: t(range.isSingleDay ? 'appointmentDate' : 'appointmentWindow'),
                status: describeRangeStatus(range),
                countdownValue: countdown.value,
                countdownUnit: countdown.unit,
                countdownCaption: countdown.caption,
                spanValue: span.value,
                spanUnit: span.unit,
                spanCaption: span.caption,
                startLabel: `${t(range.isSingleDay ? 'dateLabel' : 'earliest')} · ${formatOffset(range.from, range.unit)}`,
                endLabel: `${t('latest')} · ${formatOffset(range.to, range.unit)}`,
                startWeekday: weekdayName.format(range.start),
                endWeekday: weekdayName.format(range.end),
                start: longDate.format(range.start),
                end: longDate.format(range.end),
                weekendNote,
            });

            const startTile = content.querySelector('[data-tile="start"]');
            const endTile = content.querySelector('[data-tile="end"]');
            startTile.toggleAttribute('data-weekend', isWeekend(range.start));
            endTile.toggleAttribute('data-weekend', isWeekend(range.end));
            endTile.hidden = range.isSingleDay;
            content.querySelector('[data-slot="weekend"]').hidden = !weekendNote;

            const calendarSlot = content.querySelector('[data-slot="calendar"]');
            if (shouldShowCalendar(range)) calendarSlot.replaceWith(buildCalendar(range, today));
            else calendarSlot.remove();

            content.querySelector('[data-slot="timeline"]').replaceWith(buildTimeline({
                startLabel: t('startTimeline', { date: shortDate.format(range.base) }),
                windowLabel: formatOffsetShort(range),
                totalDays: getTimelineDays(range),
                windowStartDay: range.startDay,
                windowEndDay: range.endDay,
                todayDay: range.daysSinceBase,
            }));

            return content;
        }

        function resetForm() {
            clearTimeout(liveTimer);
            liveUpdates = false;
            fields.base.value = toInputValue(startOfToday());
            fields.from.value = '';
            fields.to.value = '';
            fields.unit.value = 'weeks';
            showError('');
            updateSummary();
            hide();
            fields.from.focus();
        }

        // A number input reports '' for text it can't parse; pass something invalid instead
        function readNumber(input) {
            return input.validity.badInput ? 'invalid' : input.value;
        }

        // The error is shared; aria-invalid goes on the field that failed
        function showError(message, field = fields.from) {
            Object.values(fields).forEach((input) => input.removeAttribute('aria-invalid'));
            setFieldError(field, errorElement, message);
        }

        function hide() {
            renderedKey = '';
            hideResult(resultContainer, announcement);
        }
    }

    /* ----- Shared rendering ----- */

    // Puts new content in a result box; returns true when it was hidden before
    function swapResult(container, content, status) {
        const isFirstReveal = container.hidden;
        container.replaceChildren(content);
        container.dataset.status = status;
        container.hidden = false;
        countUp(container);
        return isFirstReveal;
    }

    // Summary figures count up to their value (REQ-10.3). The live region already has
    // the final text, and each frame stops once a newer result replaced this one.
    function countUp(container) {
        if (reducedMotion.matches) return;
        container.querySelectorAll('.summary-value').forEach((element) => {
            const target = Number(element.textContent);
            if (!Number.isInteger(target) || target <= 0) return;

            const startTime = performance.now();
            element.textContent = '0';
            requestAnimationFrame(function step(now) {
                if (!element.isConnected) return;
                const progress = Math.min((now - startTime) / COUNT_UP_MS, 1);
                const eased = 1 - (1 - progress) ** 3;
                element.textContent = String(progress < 1 ? Math.round(target * eased) : target);
                if (progress < 1) requestAnimationFrame(step);
            });
        });
    }

    function hideResult(container, announcement) {
        container.hidden = true;
        container.replaceChildren();
        announcement.textContent = '';
    }

    // On small screens the result can render below the fold; bring it into view
    function revealResult(container) {
        const { top } = container.getBoundingClientRect();
        if (top > window.innerHeight * 0.66) {
            container.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
        }
    }

    // Days are counted from day 0 (last shot or base date); positions are clamped to the track
    function buildTimeline({ startLabel, windowLabel, totalDays, windowStartDay, windowEndDay, todayDay }) {
        const timeline = templates.timeline.content.firstElementChild.cloneNode(true);
        const toFraction = (days) => Math.min(Math.max(days / totalDays, 0), 1);

        timeline.style.setProperty('--window-start', toFraction(windowStartDay));
        timeline.style.setProperty('--window-end', toFraction(windowEndDay));
        timeline.style.setProperty('--today', toFraction(todayDay));
        timeline.style.setProperty('--weeks', totalDays / 7);
        fillFields(timeline, {
            startLabel,
            windowLabel,
            todayLabel: todayDay >= 0 ? t('todayDay', { day: todayDay }) : t('today'),
        });

        return timeline;
    }

    function buildCalendar(dateWindow, today) {
        const calendar = templates.calendar.content.firstElementChild.cloneNode(true);
        const grid = calendar.querySelector('[data-slot="days"]');

        getWindowDays(dateWindow, today).forEach((day, index) => {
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

    function setFieldError(input, errorElement, message) {
        errorElement.querySelector('[data-error-text]').textContent = message;
        errorElement.hidden = !message;
        input.removeAttribute('aria-invalid');
        if (message) input.setAttribute('aria-invalid', 'true');
    }
});
