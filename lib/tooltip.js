import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

/** Tooltip nổi đơn giản, dùng để hiện tên ngày lễ/ngày giỗ khi hover vào ô ngày. */
export class HolidayTooltip {
    constructor() {
        this._label = new St.Label({
            style_class: 'amlich-tooltip',
            visible: false,
        });
        this._label.clutter_text.set_line_wrap(true);
        Main.layoutManager.addChrome(this._label);
    }

    show(actor, text) {
        this._label.text = text;
        this._label.visible = true;

        const [x, y] = actor.get_transformed_position();
        const height = actor.get_transformed_size()[1];
        const [, natWidth] = this._label.get_preferred_width(-1);

        let posX = Math.round(x + actor.get_transformed_size()[0] / 2 - natWidth / 2);
        posX = Math.max(4, posX);

        this._label.set_position(posX, Math.round(y + height + 4));
    }

    hide() {
        this._label.visible = false;
    }

    destroy() {
        Main.layoutManager.removeChrome(this._label);
        this._label.destroy();
    }
}
