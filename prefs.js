import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {getCustomEvents, setCustomEvents} from './lib/customEvents.js';

export default class AmlichPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'Ngày giỗ',
            icon_name: 'x-office-calendar-symbolic',
        });
        window.add(page);

        const listGroup = new Adw.PreferencesGroup({
            title: 'Ngày giỗ đã lưu',
            description: 'Được tô đỏ trên lịch, lặp lại hằng năm theo ngày Âm lịch.',
        });
        page.add(listGroup);

        const addGroup = new Adw.PreferencesGroup({title: 'Thêm ngày giỗ mới'});
        page.add(addGroup);

        const nameRow = new Adw.EntryRow({title: 'Tên (ví dụ: Giỗ Ông Nội)'});
        addGroup.add(nameRow);

        const monthRow = new Adw.SpinRow({
            title: 'Tháng Âm lịch',
            adjustment: new Gtk.Adjustment({lower: 1, upper: 12, step_increment: 1, value: 1}),
        });
        addGroup.add(monthRow);

        const dayRow = new Adw.SpinRow({
            title: 'Ngày Âm lịch',
            adjustment: new Gtk.Adjustment({lower: 1, upper: 30, step_increment: 1, value: 1}),
        });
        addGroup.add(dayRow);

        const leapRow = new Adw.SwitchRow({
            title: 'Tháng nhuận',
            subtitle: 'Bật nếu ngày giỗ rơi vào một tháng nhuận',
        });
        addGroup.add(leapRow);

        const addButtonRow = new Adw.ActionRow();
        const addButton = new Gtk.Button({
            label: 'Thêm ngày giỗ',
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
                const emptyRow = new Adw.ActionRow({title: 'Chưa có ngày giỗ nào'});
                listGroup.add(emptyRow);
                listRows.push(emptyRow);
                return;
            }

            events.forEach((ev, index) => {
                const row = new Adw.ActionRow({
                    title: ev.name,
                    subtitle: `Ngày ${ev.day}/${ev.month} Âm lịch${ev.leap ? ' (nhuận)' : ''}`,
                });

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
            });
            setCustomEvents(settings, events);

            nameRow.set_text('');
            monthRow.set_value(1);
            dayRow.set_value(1);
            leapRow.set_active(false);

            refreshList();
        });

        refreshList();
    }
}
