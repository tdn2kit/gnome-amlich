import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {convertSolar2Lunar, getYearCanChi} from './lunar.js';
import {getEventNames} from './holidays.js';
import {getCustomEvents} from './customEvents.js';

function lunarLabelText(lunar) {
    // Ngày mùng 1 âm lịch: hiện thêm số tháng để biết đầu tháng mới.
    if (lunar.day === 1)
        return lunar.leap ? `${lunar.day}/${lunar.month}N` : `${lunar.day}/${lunar.month}`;
    return `${lunar.day}`;
}

/**
 * Bọc lại Calendar._rebuildCalendar để gắn thêm nhãn Âm lịch, và tô đỏ +
 * tooltip cho ngày lễ / ngày giỗ.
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
 * Bọc lại EventsSection._reloadEvents (danh sách sự kiện của ngày đang chọn,
 * nằm ngay dưới bảng lịch trong popup) để chèn thêm dòng Âm lịch + ngày lễ.
 *
 * EventsSection không được export từ dateMenu.js nên ta lấy prototype thông
 * qua chính instance đang chạy (this._eventsItem của DateMenuButton).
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
    // original._reloadEvents() (đã chạy trước khi hàm này được gọi) luôn xoá
    // toàn bộ children của _eventsList, kể cả box đã chèn ở lần trước, nên ở
    // đây chỉ cần bỏ tham chiếu cũ chứ không được gọi destroy() lần nữa (sẽ
    // là double-destroy trên actor đã bị huỷ, gây lỗi trong gnome-shell).
    section._amlichInfoBox = null;

    const date = section._startDate;
    if (!date)
        return;

    const lunar = convertSolar2Lunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
    const customEvents = getCustomEvents(context.settings);
    const eventNames = getEventNames(date, lunar, context.holidays, customEvents);

    const box = new St.BoxLayout({
        style_class: 'amlich-info-box',
        orientation: Clutter.Orientation.VERTICAL,
    });

    const lunarText = lunar.leap
        ? `Âm lịch: ${lunar.day}/${lunar.month} (nhuận) - năm ${getYearCanChi(lunar.year)}`
        : `Âm lịch: ${lunar.day}/${lunar.month}/${lunar.year} - năm ${getYearCanChi(lunar.year)}`;
    box.add_child(new St.Label({text: lunarText, style_class: 'amlich-info-lunar'}));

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
    const eventNames = getEventNames(date, lunar, context.holidays, customEvents);
    const isHoliday = eventNames.length > 0;

    const box = new St.BoxLayout({
        vertical: true,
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
