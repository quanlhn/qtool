# Quickstart: Thông tin hàng ngày, push Firebase, Telegram

## Chạy

```powershell
# backend/ — không cần Telegram/Firebase để chạy; kênh thiếu cấu hình hiện "Máy chủ chưa cấu hình"
./mvnw.cmd verify
$env:TELEGRAM_BOT_TOKEN='...'; $env:TELEGRAM_BOT_USERNAME='my_toolbox_bot'
$env:FIREBASE_CREDENTIALS='C:\secrets\firebase-sa.json'; $env:FIREBASE_WEB_API_KEY='...'; $env:FIREBASE_WEB_APP_ID='...'
$env:FIREBASE_WEB_SENDER_ID='...'; $env:FIREBASE_VAPID_KEY='...'
./mvnw.cmd spring-boot:test-run
# frontend/
npm run build; npm test -- --watch=false
npm start   # http://localhost:4200 (localhost được phép dùng push không cần HTTPS)
```

Chi tiết tạo bot/dự án Firebase: [docs/NOTIFICATION-CHANNELS-SETUP.md](../../docs/NOTIFICATION-CHANNELS-SETUP.md).

## Ma trận nghiệm thu → kiểm tra

| AC | Tự động | Thủ công |
|---|---|---|
| US1/AC1–AC2 (FR-COM-12) | `ChannelApiTests`: tạo mã, `/start` qua update giả → liên kết, mã sai/hết hạn/đã dùng, chat chuyển tài khoản, hủy, 403 → gỡ | Liên kết bot thật |
| US1/AC3–AC4 (FR-COM-13) | `ChannelApiTests`: đăng ký/chuyển chủ/gỡ token; unit `AuthManagement.logout` gỡ token trước | Cho phép/từ chối quyền; đăng xuất rồi gửi push thử |
| US1/AC5 (FR-02-R08) | `ChannelApiTests`: kênh chưa liên kết → 400 tại trường; unit management | Bàn phím |
| US1/AC6–AC7 (FR-02-R09) | `ReminderDeliveryTests`: cả hai kênh → 1 Telegram + 1 push/thiết bị, chạy lại 3 lần không tăng, hoàn tất/xóa → 0, token không hợp lệ → gỡ | Push khi đóng web, nhấn mở nhắc; tab mở không hiện trùng |
| US1/AC8, SC-006 | `ChannelApiTests` hai tài khoản | — |
| US2/AC1–AC2 (FR-17-D01–D04) | `DailyDigestApiTests`: mặc định, kiểm tra trường, `nextRunAt`; unit management | Bàn phím, 360 px |
| US2/AC3, AC8 (FR-17-D05), SC-003 | `DailyDigestApiTests` với Clock giả: 7 ngày → 5 bản, chạy lại không tăng, trễ 30/90 phút, DST | — |
| US2/AC4 (FR-17-C01), SC-004 | `LunarCalendarTests`: 5 ngày đối chiếu | So với lịch vạn niên |
| US2/AC5–AC6 (N01/W01/T01) | `NewsAndWeatherParserTests`; `DailyDigestApiTests` (nguồn lỗi → "chưa lấy được", hôm nay chỉ tiêu đề) | Nguồn thật |
| US2/AC7 (D06) | `DailyDigestApiTests` send-now không đổi `nextRunAt` | — |
| US3 (FR-COM-15) | Khởi động test không cấu hình kênh; `GET /api/push/config` → `configured=false` | Làm theo tài liệu với bot/Firebase thật |
| FR-COM-14 | Test log không chứa mã liên kết/token/nội dung tin | — |
