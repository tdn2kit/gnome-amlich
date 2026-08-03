/**
 * Reads the user-defined anniversaries from GSettings.
 * @param {Gio.Settings} settings
 * @returns {Array<{name:string, month:number, day:number, leap:boolean, sinceYear:number|null}>}
 */
export function getCustomEvents(settings) {
    return settings.get_strv('custom-events').map(raw => {
        try {
            const item = JSON.parse(raw);
            return {
                name: String(item.name ?? ''),
                month: Number(item.month),
                day: Number(item.day),
                leap: Boolean(item.leap),
                sinceYear: item.sinceYear ? Number(item.sinceYear) : null,
            };
        } catch (e) {
            return null;
        }
    }).filter(item => item && item.name && item.month >= 1 && item.month <= 12 && item.day >= 1 && item.day <= 30);
}

/**
 * Writes the full list of user-defined anniversaries to GSettings.
 * @param {Gio.Settings} settings
 * @param {Array<{name:string, month:number, day:number, leap:boolean, sinceYear?:number|null}>} events
 */
export function setCustomEvents(settings, events) {
    const raw = events.map(ev => JSON.stringify({
        name: ev.name,
        month: ev.month,
        day: ev.day,
        leap: Boolean(ev.leap),
        sinceYear: ev.sinceYear || null,
    }));
    settings.set_strv('custom-events', raw);
}
