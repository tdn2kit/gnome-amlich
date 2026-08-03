import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Soup from 'gi://Soup?version=3.0';

Gio._promisify(Gio.File.prototype, 'replace_contents_bytes_async', 'replace_contents_finish');
Gio._promisify(Gio.File.prototype, 'make_directory_async', 'make_directory_finish');
Gio._promisify(Soup.Session.prototype, 'send_and_read_async', 'send_and_read_finish');

const REMOTE_URL = 'https://raw.githubusercontent.com/tdn2kit/gnome-amlich/main/data/holiday-periods.json';
const CACHE_TTL_SECONDS = 24 * 60 * 60;

function cachePaths() {
    const dir = GLib.build_filenamev([GLib.get_user_cache_dir(), 'amlich']);
    return {
        dir: Gio.File.new_for_path(dir),
        file: Gio.File.new_for_path(GLib.build_filenamev([dir, 'holiday-periods-cache.json'])),
    };
}

async function readJsonFile(file, cancellable) {
    const [contents] = await file.load_contents_async(cancellable);
    return JSON.parse(new TextDecoder('utf-8').decode(contents));
}

async function readCache(cancellable) {
    try {
        return await readJsonFile(cachePaths().file, cancellable);
    } catch (e) {
        return null;
    }
}

async function writeCache(periods, cancellable) {
    try {
        const {dir, file} = cachePaths();
        if (!dir.query_exists(null)) {
            try {
                await dir.make_directory_async(GLib.PRIORITY_DEFAULT, cancellable);
            } catch (e) {
                // May already exist from a race; a real problem surfaces on the write below.
            }
        }

        const bytes = new TextEncoder().encode(JSON.stringify({
            fetchedAt: GLib.DateTime.new_now_utc().to_unix(),
            periods,
        }));
        await file.replace_contents_bytes_async(
            new GLib.Bytes(bytes), null, false, Gio.FileCreateFlags.REPLACE_DESTINATION, cancellable);
    } catch (e) {
        logError(e, 'amlich: failed to write holiday periods cache');
    }
}

async function fetchRemotePeriods(cancellable) {
    const session = new Soup.Session({timeout: 10});
    const message = Soup.Message.new('GET', REMOTE_URL);
    const bytes = await session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, cancellable);

    if (message.get_status() !== Soup.Status.OK)
        throw new Error(`amlich: holiday periods request failed with HTTP ${message.get_status()}`);

    const data = JSON.parse(new TextDecoder('utf-8').decode(bytes.get_data()));
    return data.periods ?? [];
}

async function loadBundledPeriods(extensionPath, cancellable) {
    try {
        const path = GLib.build_filenamev([extensionPath, 'data', 'holiday-periods.json']);
        const data = await readJsonFile(Gio.File.new_for_path(path), cancellable);
        return data.periods ?? [];
    } catch (e) {
        logError(e, 'amlich: failed to read bundled data/holiday-periods.json');
        return [];
    }
}

/**
 * Loads multi-day holiday periods (e.g. Vietnam's swapped bridge days around
 * a public holiday). These are set by the government each year and can't be
 * derived from a fixed date rule, so this prefers a same-day cached copy
 * fetched from the project's GitHub repository over the copy bundled with
 * the extension, which only updates with a new release.
 *
 * @param {string} extensionPath extension root directory (this.path)
 * @param {{cancellable?: Gio.Cancellable, allowNetwork?: boolean}} options
 * @returns {Promise<Array<{start:string, end:string, name:string}>>}
 */
export async function loadHolidayPeriods(extensionPath, {cancellable = null, allowNetwork = true} = {}) {
    if (!allowNetwork)
        return loadBundledPeriods(extensionPath, cancellable);

    const cache = await readCache(cancellable);
    const now = GLib.DateTime.new_now_utc().to_unix();
    if (cache && now - cache.fetchedAt < CACHE_TTL_SECONDS)
        return cache.periods;

    try {
        const periods = await fetchRemotePeriods(cancellable);
        await writeCache(periods, cancellable);
        return periods;
    } catch (e) {
        if (cancellable?.is_cancelled())
            throw e;
        if (cache)
            return cache.periods;
        return loadBundledPeriods(extensionPath, cancellable);
    }
}

/**
 * Returns the name of the holiday period containing solarDate, if any.
 * @param {Date} solarDate
 * @param {Array<{start:string, end:string, name:string}>} periods
 * @returns {string|null}
 */
export function getPeriodName(solarDate, periods) {
    // Build the date string from local components, not toISOString() (UTC) —
    // solarDate always represents a local calendar day here.
    const y = solarDate.getFullYear();
    const m = String(solarDate.getMonth() + 1).padStart(2, '0');
    const d = String(solarDate.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;

    const match = periods.find(p => iso >= p.start && iso <= p.end);
    return match ? match.name : null;
}
