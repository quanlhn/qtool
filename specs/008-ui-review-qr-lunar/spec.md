# Feature Specification: Sửa giao diện theo đánh giá, Mã QR, Lịch âm dương

**Ngày:** 25/12/2026. **Nguồn yêu cầu:** chủ dự án yêu cầu đánh giá giao diện, sửa và mở rộng công cụ. Hành vi chi tiết nằm ở [SRS](../../docs/SRS-Personal-Toolbox.md); tệp này chỉ ghi phạm vi và quyết định.

## Phạm vi

1. Sửa các mục TB-01–TB-29 của bản đánh giá: trang chủ, menu, tìm kiếm, ô giờ, múi giờ, Regex, Máy tính, BMI, Chỉnh SVG và các trang nhỏ khác. Mã FR mới nằm trong mục SRS của từng công cụ, đánh dấu "đợt 7".
2. FR-30 Mã QR tại `/tools/qr-code`.
3. FR-31 Lịch âm dương và đếm ngày tại `/tools/lunar-calendar`.

## Quyết định

- **Mã QR:** feature 007 bỏ vì chưa có cách kiểm chứng. Nay test đọc lại mã bằng `jsqr`, thư viện không chung mã nguồn với bộ tạo mã `qrcode-generator`.
- **VietQR:** chuỗi chuyển khoản được so từng ký tự với ví dụ mà các thư viện VietQR khác công bố, CRC so với giá trị kiểm chuẩn `29B1`. Trang không kiểm tra được tài khoản có thật nên luôn nhắc đối chiếu tên người nhận.
- **Danh sách ngân hàng** lấy ngày 25/12/2026, nằm trong mã nguồn, không gọi mạng khi dùng. Ví điện tử không có trong danh sách.
- **Lịch âm:** tính theo UTC+7, chỉ nhận 1968–2100. Không dùng lịch Trung Quốc có sẵn của trình duyệt vì lệch múi giờ và lệch một ngày ở vài năm.
- **Máy tính có danh sách "Đã tính"** (FR-15-K06), thay giới hạn "không có lịch sử" của bản đầu; danh sách mất khi rời trang.

## Để sau

PDF trên máy; lương gộp/thực nhận và VAT (phải tra văn bản pháp luật hiện hành); Pomodoro và đếm ngược.
