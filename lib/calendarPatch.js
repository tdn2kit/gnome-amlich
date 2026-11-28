import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';

import {convertSolar2Lunar, getYearCanChi} from './lunar.js';
import {getEventNames} from './holidays.js';
import {getCustomEvents} from './customEvents.js';
import {getPeriodName} from './holidayPeriods.js';
import {QuickAddDialog} from './quickAddDialog.js';

function allEventNames(date, lunar, context, customEvents) {
    const names = getEventNames(date, lunar, context.holidays, customEvents);

    const periodName = getPeriodName(date, context.holidayPeriods ?? []);
    if (periodName && !names.includes(periodName))
        names.push(periodName);

    return names;
}

function lunarLabelText(lunar) {
    // On the 1st of a lunar month, also show the month number.
    if (lunar.day === 1)
        return lunar.leap ? `${lunar.day}/${lunar.month}N` : `${lunar.day}/${lunar.month}`;
    return `${lunar.day}`;
}

/**
 * Wraps Calendar._rebuildCalendar to add lunar-date labels, and to
 * highlight/tooltip holidays and anniversaries.
 *
 * @param {typeof import('resource:///org/gnome/shell/ui/calendar.js').Calendar} CalendarClass
 * @param {{holidays: {solar: Map, lunar: Map}, settings: Gio.Settings, tooltip: import('./tooltip.js').HolidayTooltip}} context
 */
export function patchCalendar(CalendarClass, context) {
    const original = CalendarClass.prototype._rebuildCalendar;

    CalendarClass.prototype._rebuildCalendar = function (...args) {
        const result = original.apply(this, args);
        this._buttons.forEach(button => decorateButton(button, context));
        return result;
    };

    return original;
}

export function unpatchCalendar(CalendarClass, original) {
    CalendarClass.prototype._rebuildCalendar = original;
}

/**
 * Wraps EventsSection._reloadEvents (the list of events for the selected
 * day, shown below the calendar grid in the popup) to insert a lunar-date
 * and holiday summary.
 *
 * EventsSection isn't exported from dateMenu.js, so its prototype is
 * obtained from the running instance (DateMenuButton's _eventsItem).
 *
 * @param {InstanceType<typeof import('resource:///org/gnome/shell/ui/dateMenu.js').DateMenuButton>['_eventsItem']} eventsSection
 * @param {{holidays: {solar: Map, lunar: Map}, settings: Gio.Settings}} context
 */
export function patchEventsSection(eventsSection, context) {
    const proto = Object.getPrototypeOf(eventsSection);
    const original = proto._reloadEvents;

    proto._reloadEvents = function (...args) {
        const result = original.apply(this, args);
        decorateEventsSection(this, context);
        return result;
    };

    return original;
}

export function unpatchEventsSection(eventsSection, original) {
    const proto = Object.getPrototypeOf(eventsSection);
    proto._reloadEvents = original;
    if (eventsSection._amlichInfoBox) {
        eventsSection._amlichInfoBox.destroy();
        eventsSection._amlichInfoBox = null;
    }
}

function decorateEventsSection(section, context) {
    // original._reloadEvents() (already run before this is called) always
    // destroys every child of _eventsList, including any box inserted on a
    // previous call. So the old reference is just dropped here rather than
    // destroyed again — destroying an already-destroyed actor throws inside
    // gnome-shell.
    section._amlichInfoBox = null;

    const date = section._startDate;
    if (!date)
        return;

    const lunar = convertSolar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
    const customEvents = getCustomEvents(context.settings);
    const eventNames = allEventNames(date, lunar, context, customEvents);

    const box = new St.BoxLayout({
        style_class: 'amlich-info-box',
        orientation: Clutter.Orientation.VERTICAL,
    });

    const headerRow = new St.BoxLayout({style_class: 'amlich-info-header'});

    const lunarText = lunar.leap
        ? `Âm lịch: ${lunar.day}/${lunar.month} (nhuận) - năm ${getYearCanChi(lunar.year)}`
        : `Âm lịch: ${lunar.day}/${lunar.month}/${lunar.year} - năm ${getYearCanChi(lunar.year)}`;
    headerRow.add_child(new St.Label({text: lunarText, style_class: 'amlich-info-lunar', x_expand: true}));

    const addButton = new St.Button({
        style_class: 'amlich-quickadd-button',
        child: new St.Icon({icon_name: 'list-add-symbolic', style_class: 'amlich-quickadd-icon'}),
        accessible_name: _('Add anniversary'),
    });
    addButton.connect('clicked', () => {
        new QuickAddDialog(context.settings, lunar).open();
    });
    headerRow.add_child(addButton);

    box.add_child(headerRow);

    eventNames.forEach(name => {
        box.add_child(new St.Label({text: `• ${name}`, style_class: 'amlich-info-event'}));
    });

    section._eventsList.insert_child_at_index(box, 0);
    section._amlichInfoBox = box;
}

function decorateButton(button, context) {
    const date = button._date;
    if (!date)
        return;

    const solarText = button.label;
    const lunar = convertSolar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
    const customEvents = getCustomEvents(context.settings);
    const eventNames = allEventNames(date, lunar, context, customEvents);
    const isHoliday = eventNames.length > 0;

    const box = new St.BoxLayout({
        orientation: Clutter.Orientation.VERTICAL,
        x_expand: true,
        y_expand: true,
        x_align: Clutter.ActorAlign.CENTER,
        y_align: Clutter.ActorAlign.CENTER,
    });

    const solarLabel = new St.Label({
        text: solarText,
        style_class: isHoliday ? 'amlich-solar-label amlich-holiday' : 'amlich-solar-label',
        x_align: Clutter.ActorAlign.CENTER,
    });

    let lunarStyle = lunar.day === 1
        ? 'amlich-lunar-label amlich-lunar-newmonth'
        : 'amlich-lunar-label';
    if (isHoliday)
        lunarStyle += ' amlich-holiday';

    const lunarLabel = new St.Label({
        text: lunarLabelText(lunar),
        style_class: lunarStyle,
        x_align: Clutter.ActorAlign.CENTER,
    });

    box.add_child(solarLabel);
    box.add_child(lunarLabel);
    button.set_child(box);

    if (isHoliday) {
        button.connect('enter-event', () => {
            context.tooltip.show(button, eventNames.join('\n'));
        });
        button.connect('leave-event', () => {
            context.tooltip.hide();
        });
    }
}
