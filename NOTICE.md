# Bản quyền và giấy phép

Toàn bộ mã nguồn của extension "Âm lịch" được phát hành theo giấy phép
**GNU General Public License v2.0 hoặc mới hơn (GPL-2.0-or-later)** — xem file
[LICENSE](LICENSE).

## Nguồn gốc thuật toán Âm lịch

[lib/lunar.js](lib/lunar.js) là cài đặt độc lập (viết mới hoàn toàn) của thuật
toán chuyển đổi Dương lịch - Âm lịch Việt Nam, dựa trên:

- Công thức đổi ngày Dương lịch <-> số ngày Julius (JDN), theo tài liệu công
  khai "Calendar FAQ" của Claus Tøndering
  (<https://www.tondering.dk/claus/cal/julperiod.php>).
- Công thức thiên văn tính vị trí Mặt Trời và thời điểm Sóc (New Moon) trong
  sách *"Astronomical Algorithms"* của Jean Meeus (1991).
- Quy tắc lịch Âm Việt Nam hiện hành (múi giờ UTC+7, tháng 11 âm lịch luôn
  chứa Đông chí, tháng nhuận là tháng không chứa Trung khí).

Dự án ban đầu tham khảo và lấy cảm hứng từ mã nguồn `amlich.js` của tác giả
**Hồ Ngọc Đức** (<https://www.informatik.uni-leipzig.de/~duc/amlich/>), người
đã phổ biến cách cài đặt thuật toán này bằng JavaScript từ năm 2006. Tuy
nhiên do mã nguồn gốc của ông Đức được cấp phép "chỉ dùng cá nhân, phi
thương mại" (không tương thích với GPL và với yêu cầu cấp phép của kho
extensions.gnome.org), phần `lib/lunar.js` trong dự án này đã được **viết
lại hoàn toàn** từ các công thức thiên văn công khai nêu trên, không sao
chép mã nguồn của ông Đức. Xin chân thành cảm ơn ông Đức vì đã phổ biến rộng
rãi thuật toán này tới cộng đồng.
