import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {convertSolar2Lunar} from './lunar.js';

Gio._promisify(Gio.File.prototype, 'load_contents_async', 'load_contents_finish');

function key(month, day) {
    return `${month}-${day}`;
}

/**
 * Loads data/holidays.json from the extension directory.
 * @param {string} extensionPath extension root directory (this.path)
 * @param {Gio.Cancellable=} cancellable
 */
export async function loadHolidays(extensionPath, cancellable = null) {
    const solar = new Map();
    const lunar = new Map();

    try {
        const path = GLib.build_filenamev([extensionPath, 'data', 'holidays.json']);
        const file = Gio.File.new_for_path(path);
        const [contents] = await file.load_contents_async(cancellable);

        const text = new TextDecoder('utf-8').decode(contents);
        const data = JSON.parse(text);

        for (const item of data.solar ?? []) {
            const k = key(item.month, item.day);
            if (!solar.has(k))
                solar.set(k, []);
            solar.get(k).push(item.name);
        }
        for (const item of data.lunar ?? []) {
            const k = key(item.month, item.day);
            if (!lunar.has(k))
                lunar.set(k, []);
            lunar.get(k).push(item.name);
        }
    } catch (e) {
        logError(e, 'amlich: failed to read data/holidays.json');
    }

    return {solar, lunar};
}

/**
 * Returns the event names (fixed holidays + custom anniversaries) matching
 * the given solar/lunar date.
 *
 * @param {Date} solarDate
 * @param {{day:number, month:number, year:number, leap:boolean}} lunar
 * @param {{solar: Map, lunar: Map}} holidays result of loadHolidays()
 * @param {Array<{name:string, month:number, day:number, leap?:boolean, sinceYear?:number|null}>} customEvents user-defined anniversaries
 * @returns {string[]}
 */
export function getEventNames(solarDate, lunar, holidays, customEvents) {
    const names = [];

    const solarKey = key(solarDate.getMonth() + 1, solarDate.getDate());
    if (holidays.solar.has(solarKey))
        names.push(...holidays.solar.get(solarKey));

    const lunarKey = key(lunar.month, lunar.day);
    if (holidays.lunar.has(lunarKey))
        names.push(...holidays.lunar.get(lunarKey));

    for (const ev of customEvents) {
        if (ev.month !== lunar.month || ev.day !== lunar.day || Boolean(ev.leap) !== lunar.leap)
            continue;
        // An anniversary only starts the lunar year after the year of
        // passing (e.g. "giỗ đầu" is exactly one lunar year later).
        if (ev.sinceYear && lunar.year <= ev.sinceYear)
            continue;
        names.push(ev.name);
    }

    // The last day of the lunar year (the 29th or 30th of month 12) isn't a
    // fixed date, so detect it by checking whether the next solar day is
    // Lunar New Year's Day.
    if (lunar.month === 12) {
        const nextDay = new Date(solarDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextLunar = convertSolar2Lunar(nextDay.getDate(), nextDay.getMonth() + 1, nextDay.getFullYear());
        if (nextLunar.month === 1 && nextLunar.day === 1)
            names.push('Giao thừa (Tất niên)');
    }

    return names;
}
