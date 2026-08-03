import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import {ModalDialog} from 'resource:///org/gnome/shell/ui/modalDialog.js';

import {getCustomEvents, setCustomEvents} from './customEvents.js';

/**
 * Lightweight St/Clutter dialog (no Gtk — this runs in the Shell process)
 * for adding a custom anniversary without leaving the calendar popup.
 */
export const QuickAddDialog = GObject.registerClass(
class QuickAddDialog extends ModalDialog {
    _init(settings, lunar) {
        super._init({styleClass: 'amlich-quickadd-dialog'});

        this._settings = settings;

        const content = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            style_class: 'amlich-quickadd-content',
        });

        this._nameEntry = new St.Entry({
            hint_text: _('Name (e.g. In Memory of a Loved One)'),
            can_focus: true,
            x_expand: true,
        });
        content.add_child(this._nameEntry);

        const dateBox = new St.BoxLayout({style_class: 'amlich-quickadd-daterow'});
        dateBox.add_child(new St.Label({text: _('Lunar month'), y_align: Clutter.ActorAlign.CENTER}));
        this._monthEntry = new St.Entry({
            text: String(lunar.month),
            can_focus: true,
            style_class: 'amlich-quickadd-num',
        });
        dateBox.add_child(this._monthEntry);
        dateBox.add_child(new St.Label({text: _('Lunar day'), y_align: Clutter.ActorAlign.CENTER}));
        this._dayEntry = new St.Entry({
            text: String(lunar.day),
            can_focus: true,
            style_class: 'amlich-quickadd-num',
        });
        dateBox.add_child(this._dayEntry);
        content.add_child(dateBox);

        this._leapToggle = new St.Button({
            style_class: 'amlich-quickadd-leap',
            toggle_mode: true,
            checked: lunar.leap,
        });
        this._updateLeapLabel();
        this._leapToggle.connect('clicked', () => this._updateLeapLabel());
        content.add_child(this._leapToggle);

        const sinceYearBox = new St.BoxLayout({style_class: 'amlich-quickadd-daterow'});
        sinceYearBox.add_child(new St.Label({
            text: _('Year of passing (lunar, optional)'),
            y_align: Clutter.ActorAlign.CENTER,
        }));
        this._sinceYearEntry = new St.Entry({
            hint_text: '0',
            can_focus: true,
            style_class: 'amlich-quickadd-num',
        });
        sinceYearBox.add_child(this._sinceYearEntry);
        content.add_child(sinceYearBox);

        this.contentLayout.add_child(content);

        this.setButtons([
            {label: _('Cancel'), action: () => this.close(), key: Clutter.KEY_Escape},
            {label: _('Add anniversary'), action: () => this._save(), default: true},
        ]);
    }

    _updateLeapLabel() {
        this._leapToggle.label = this._leapToggle.checked
            ? _('Leap month: Yes')
            : _('Leap month: No');
    }

    _save() {
        const name = this._nameEntry.get_text().trim();
        if (!name)
            return;

        const month = Math.min(12, Math.max(1, parseInt(this._monthEntry.get_text(), 10) || 1));
        const day = Math.min(30, Math.max(1, parseInt(this._dayEntry.get_text(), 10) || 1));
        const leap = this._leapToggle.checked;
        const sinceYear = parseInt(this._sinceYearEntry.get_text(), 10) || null;

        const events = getCustomEvents(this._settings);
        events.push({name, month, day, leap, sinceYear});
        setCustomEvents(this._settings, events);

        this.close();
    }
});
