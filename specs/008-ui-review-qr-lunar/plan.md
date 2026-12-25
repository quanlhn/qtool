# Plan

Theo cấu trúc đang dùng: trang → `*.management.ts` (signals, cấp ở trang) → hàm thuần trong `services/`.

- `features/qr-code`: `services/qr-content.ts` (kiểm tra và ghép nội dung), `services/vietqr.ts` (TLV, CRC), `services/qr-image.ts` (ma trận, SVG, PNG), `data/vietnam-banks.ts`.
- `features/lunar-calendar`: `services/lunar.ts` (trăng mới, vị trí mặt trời, tháng nhuận, can chi), `services/yearly-events.ts` (ngày lặp hằng năm). Ngày biểu diễn bằng số ngày từ 01/01/1970, dùng lại `date-calculator/services/civil-date.ts`.
- Thư viện mới: `qrcode-generator` 2.0.4 (MIT), tải theo route; `jsqr` 1.4.0 (Apache-2.0), chỉ trong test.
- Lưu trữ: chỉ `pt-lunar-events` trong localStorage, tối đa 50 mục, đọc có kiểm tra kiểu.

Hiến chương: không gọi API, không đưa nội dung vào URL, log hoặc telemetry; SRS cập nhật cùng thay đổi.
