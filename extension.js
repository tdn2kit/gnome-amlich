import Gio from 'gi://Gio';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Calendar from 'resource:///org/gnome/shell/ui/calendar.js';

import {
    patchCalendar, unpatchCalendar,
    patchEventsSection, unpatchEventsSection,
} from './lib/calendarPatch.js';
import {loadHolidays} from './lib/holidays.js';
import {HolidayTooltip} from './lib/tooltip.js';

export default class AmlichExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._tooltip = new HolidayTooltip();
        this._cancellable = new Gio.Cancellable();

        const context = {
            holidays: {solar: new Map(), lunar: new Map()},
            settings: this._settings,
            tooltip: this._tooltip,
        };
        this._context = context;

        this._originalRebuildCalendar = patchCalendar(Calendar.Calendar, context);

        const eventsSection = Main.panel.statusArea.dateMenu?._eventsItem;
        if (eventsSection)
            this._originalReloadEvents = patchEventsSection(eventsSection, context);

        this._settingsChangedId = this._settings.connect('changed::custom-events', () => {
            this._forceRebuild();
        });

        loadHolidays(this.path, this._cancellable).then(holidays => {
            context.holidays = holidays;
            this._forceRebuild();
        }).catch(e => {
            if (!e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                logError(e, 'amlich: lỗi tải data/holidays.json');
        });

        this._forceRebuild();
    }

    disable() {
        if (this._cancellable) {
            this._cancellable.cancel();
            this._cancellable = null;
        }

        if (this._originalRebuildCalendar) {
            unpatchCalendar(Calendar.Calendar, this._originalRebuildCalendar);
            this._originalRebuildCalendar = null;
        }

        const eventsSection = Main.panel.statusArea.dateMenu?._eventsItem;
        if (this._originalReloadEvents && eventsSection) {
            unpatchEventsSection(eventsSection, this._originalReloadEvents);
            this._originalReloadEvents = null;
        }

        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }

        this._forceRebuild();

        if (this._tooltip) {
            this._tooltip.destroy();
            this._tooltip = null;
        }

        this._settings = null;
        this._context = null;
    }

    _forceRebuild() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        if (dateMenu && dateMenu._calendar)
            dateMenu._calendar._rebuildCalendar();
        if (dateMenu && dateMenu._eventsItem && dateMenu._eventsItem._eventSource)
            dateMenu._eventsItem._reloadEvents();
    }
}
