# Âm lịch

Extension cho GNOME Shell hiển thị ngày Âm lịch Việt Nam ngay dưới mỗi ô ngày
Dương lịch trong lịch của khay hệ thống (system tray calendar), tô đỏ các
ngày lễ/Tết, hiện tooltip khi rê chuột, và cho phép khai báo thêm ngày giỗ
riêng.

## Tính năng

- Hiển thị ngày Âm lịch bên dưới từng ô ngày trong lưới lịch popup.
- Tô đỏ và hiện tooltip cho các ngày lễ Dương lịch/Âm lịch (từ
  `data/holidays.json`) và ngày giỗ tuỳ chỉnh.
- Click vào một ngày để xem chi tiết Âm lịch + danh sách sự kiện của ngày đó
  ở phần "Events" bên dưới lịch.
- Khai báo ngày giỗ (ngày Âm lịch, có hỗ trợ tháng nhuận) qua trang cài đặt
  của extension (`prefs.js`).
- Hiển thị năm theo Can Chi (ví dụ: Giáp Thìn).

Hỗ trợ GNOME Shell 45 → 50.

## Thuật toán Âm lịch

`lib/lunar.js` là cài đặt độc lập, dựa trên các công thức thiên văn công
khai trong sách *Astronomical Algorithms* (Jean Meeus, 1991, chương 25 và
49) để tính vị trí Mặt Trời và thời điểm Sóc, kết hợp công thức đổi ngày
Julius của Claus Tøndering. Quy tắc lịch Âm Việt Nam (múi giờ UTC+7, tháng
11 luôn chứa Đông chí, tháng nhuận là tháng không chứa Trung khí) áp dụng
theo quy định lịch Nhà nước hiện hành. Lấy cảm hứng từ mã nguồn `amlich.js`
phổ biến của Hồ Ngọc Đức (2006) nhưng không sao chép code gốc do khác biệt
giấy phép — xem [NOTICE.md](NOTICE.md) để biết chi tiết.

## Cài đặt

### Cách 1: Từ extensions.gnome.org (khuyến nghị)

Extension đang chờ duyệt trên kho extensions.gnome.org. Sau khi được duyệt,
bạn có thể cài trực tiếp từ đó (tìm "Âm lịch") hoặc qua trình duyệt tại
trang extension.

### Cách 2: Cài thủ công từ mã nguồn

Dùng cách này nếu extension chưa được duyệt hoặc bạn muốn dùng bản mới nhất
từ Git.

```bash
git clone https://github.com/tdn2kit/gnome-amlich.git
cd gnome-amlich
```

Biên dịch schema cho GSettings:

```bash
glib-compile-schemas schemas/
```

Sao chép vào thư mục extension của người dùng:

```bash
mkdir -p ~/.local/share/gnome-shell/extensions/amlich@duynguyen.dev
cp -r extension.js prefs.js metadata.json stylesheet.css lib data schemas \
    ~/.local/share/gnome-shell/extensions/amlich@duynguyen.dev/
```

**Quan trọng**: GNOME Shell chỉ quét thư mục extensions **một lần khi khởi
động phiên làm việc**, nên dù đã copy file vào đúng chỗ, chạy ngay
`gnome-extensions enable` thường sẽ báo lỗi `does not exist`. Cần khởi động
lại Shell (hoặc đăng nhập lại) trước:

- **X11**: chạy lệnh sau để khởi động lại Shell tại chỗ (không mất phiên
  làm việc, các cửa sổ đang mở vẫn giữ nguyên):
  ```bash
  killall -SIGQUIT gnome-shell
  ```
  (Cách cũ `Alt+F2` → gõ `r` → Enter cũng tương đương nhưng đã bị bỏ ở một
  số phiên bản GNOME gần đây.)
- **Wayland**: không thể khởi động lại Shell tại chỗ — phải đăng xuất rồi
  đăng nhập lại.

Sau khi Shell đã khởi động lại / đăng nhập lại, bật extension bằng:

```bash
gnome-extensions enable amlich@duynguyen.dev
```

Có thể quản lý/tắt/bật extension bằng ứng dụng **Extensions** (hoặc
**Extension Manager**) có sẵn trên GNOME, hoặc qua
[extensions.gnome.org](https://extensions.gnome.org) nếu đã cài
GNOME Shell integration cho trình duyệt.

### Cách 3: Đóng gói bằng `gnome-extensions pack`

Cần cài gói `gettext` (cung cấp `msgfmt`) để biên dịch bản dịch trong `po/`:

```bash
sudo apt install gettext   # hoặc trình quản lý gói tương ứng
```

```bash
gnome-extensions pack . \
    --extra-source=lib --extra-source=data \
    --extra-source=LICENSE --extra-source=NOTICE.md \
    --podir=po \
    -o /tmp -f
gnome-extensions install /tmp/amlich@duynguyen.dev.shell-extension.zip
```

Sau đó bật extension như hướng dẫn ở Cách 2.

## Cập nhật

Nếu cài thủ công (Cách 2/3), để cập nhật bản mới: `git pull`, chạy lại
`glib-compile-schemas schemas/`, sao chép đè các file vào thư mục extension,
rồi tắt/bật lại extension:

```bash
gnome-extensions disable amlich@duynguyen.dev
gnome-extensions enable amlich@duynguyen.dev
```

## Xử lý sự cố

**`Extension "amlich@duynguyen.dev" does not exist` khi chạy
`gnome-extensions enable`**: đây là do chưa khởi động lại GNOME Shell /
đăng nhập lại sau khi copy file — xem bước "Quan trọng" ở phần cài đặt thủ
công phía trên.

## Cấu hình ngày giỗ tuỳ chỉnh

Mở trang cài đặt của extension (qua ứng dụng Extensions, hoặc
`gnome-extensions prefs amlich@duynguyen.dev`) để thêm/xoá ngày giỗ theo
Âm lịch.

## Dịch thuật

Giao diện trang cài đặt (Preferences) dùng gettext, chuỗi gốc bằng tiếng
Anh, bản dịch tiếng Việt có sẵn tại [po/vi.po](po/vi.po). Xem thêm
[Extension Guide: Translations](https://gjs.guide/extensions/development/translations.html).

Để thêm ngôn ngữ mới, sao chép `po/amlich.pot` thành `po/<mã ngôn ngữ>.po`
rồi dịch các chuỗi `msgstr`. Để cập nhật `po/amlich.pot` sau khi sửa chuỗi
trong `prefs.js` (cần gói `gettext`):

```bash
xgettext --from-code=UTF-8 --add-comments --keyword=_ --keyword=_,gettext \
    --output=po/amlich.pot prefs.js
```

## Báo lỗi / đóng góp

Tạo issue hoặc pull request tại
[github.com/tdn2kit/gnome-amlich](https://github.com/tdn2kit/gnome-amlich).

## Giấy phép

GPL-2.0-or-later. Xem [LICENSE](LICENSE) và [NOTICE.md](NOTICE.md).
