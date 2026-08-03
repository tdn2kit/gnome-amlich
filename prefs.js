import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {getCustomEvents, setCustomEvents} from './lib/customEvents.js';

export default class AmlichPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: _('Anniversaries'),
            icon_name: 'x-office-calendar-symbolic',
        });
        window.add(page);

        const listGroup = new Adw.PreferencesGroup({
            title: _('Saved anniversaries'),
            description: _('Highlighted on the calendar, recurring yearly by lunar date.'),
        });
        page.add(listGroup);

        const addGroup = new Adw.PreferencesGroup({title: _('Add a new anniversary')});
        page.add(addGroup);

        const nameRow = new Adw.EntryRow({title: _('Name (e.g. In Memory of a Loved One)')});
        addGroup.add(nameRow);

        const monthRow = new Adw.SpinRow({
            title: _('Lunar month'),
            adjustment: new Gtk.Adjustment({lower: 1, upper: 12, step_increment: 1, value: 1}),
        });
        addGroup.add(monthRow);

        const dayRow = new Adw.SpinRow({
            title: _('Lunar day'),
            adjustment: new Gtk.Adjustment({lower: 1, upper: 30, step_increment: 1, value: 1}),
        });
        addGroup.add(dayRow);

        const leapRow = new Adw.SwitchRow({
            title: _('Leap month'),
            subtitle: _('Enable if the anniversary falls in a leap month'),
        });
        addGroup.add(leapRow);

        const sinceYearRow = new Adw.SpinRow({
            title: _('Year of passing (lunar year)'),
            subtitle: _('Optional — leave at 0 to show every year. The anniversary only starts appearing the following lunar year.'),
            adjustment: new Gtk.Adjustment({lower: 0, upper: 9999, step_increment: 1, value: 0}),
        });
        addGroup.add(sinceYearRow);

        const addButtonRow = new Adw.ActionRow();
        const addButton = new Gtk.Button({
            label: _('Add anniversary'),
            css_classes: ['suggested-action'],
            valign: Gtk.Align.CENTER,
        });
        addButtonRow.add_suffix(addButton);
        addButtonRow.set_activatable_widget(addButton);
        addGroup.add(addButtonRow);

        let listRows = [];

        const refreshList = () => {
            listRows.forEach(row => listGroup.remove(row));
            listRows = [];

            const events = getCustomEvents(settings);

            if (events.length === 0) {
                const emptyRow = new Adw.ActionRow({title: _('No anniversaries yet')});
                listGroup.add(emptyRow);
                listRows.push(emptyRow);
                return;
            }

            events.forEach((ev, index) => {
                const dateText = ev.leap
                    ? _('Lunar %d/%d (leap)').format(ev.day, ev.month)
                    : _('Lunar %d/%d').format(ev.day, ev.month);
                const subtitle = ev.sinceYear
                    ? _('%s, from lunar year %d onward').format(dateText, ev.sinceYear)
                    : dateText;

                const row = new Adw.ActionRow({title: ev.name, subtitle});

                const deleteButton = new Gtk.Button({
                    icon_name: 'user-trash-symbolic',
                    valign: Gtk.Align.CENTER,
                    css_classes: ['flat'],
                });
                deleteButton.connect('clicked', () => {
                    const current = getCustomEvents(settings);
                    current.splice(index, 1);
                    setCustomEvents(settings, current);
                    refreshList();
                });

                row.add_suffix(deleteButton);
                listGroup.add(row);
                listRows.push(row);
            });
        };

        addButton.connect('clicked', () => {
            const name = nameRow.get_text().trim();
            if (!name)
                return;

            const events = getCustomEvents(settings);
            events.push({
                name,
                month: Math.round(monthRow.get_value()),
                day: Math.round(dayRow.get_value()),
                leap: leapRow.get_active(),
                sinceYear: Math.round(sinceYearRow.get_value()) || null,
            });
            setCustomEvents(settings, events);

            nameRow.set_text('');
            monthRow.set_value(1);
            dayRow.set_value(1);
            leapRow.set_active(false);
            sinceYearRow.set_value(0);

            refreshList();
        });

        refreshList();

        const networkGroup = new Adw.PreferencesGroup({title: _('Holiday schedule updates')});
        page.add(networkGroup);

        const fetchRow = new Adw.SwitchRow({
            title: _('Fetch updated holiday schedule'),
            subtitle: _('Downloads the multi-day public holiday schedule from the project’s GitHub repository once a day, so bridge-day changes don’t require a new extension release. When off, only the schedule bundled with the extension is used.'),
        });
        settings.bind('fetch-holiday-updates', fetchRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        networkGroup.add(fetchRow);
    }
}
