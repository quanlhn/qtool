# Backend

Spring Boot 3.5.16, Java 17, Maven wrapper 3.9.16, PostgreSQL. Feature 005 (FR-01 tài khoản, FR-02 nhắc nhở, FR-03 ghi chú, FR-06 lưu bộ SVG): hợp đồng ở [../docs/openapi.yaml](../docs/openapi.yaml), thiết kế ở [../specs/005-accounts-sync/](../specs/005-accounts-sync/plan.md). Feature 006 (kênh Telegram/push Firebase, FR-02-R08–R09, FR-17 Thông tin hàng ngày, FR-COM-12–15): [../specs/006-daily-info-push/](../specs/006-daily-info-push/plan.md).

```powershell
./mvnw.cmd verify                  # build + test tích hợp trên PostgreSQL nhúng (zonky, không cần Docker)
./mvnw.cmd spring-boot:test-run    # API :8080 với PostgreSQL nhúng, dữ liệu mất khi dừng (dev/e2e)
```

Linux/macOS thay `./mvnw.cmd` bằng `sh ./mvnw`. Từ đợt 4 API cần CSDL: `spring-boot:run` không kèm profile `postgres` sẽ không khởi động được vì thiếu datasource.

## Chạy với PostgreSQL thật

Tạo database `personal_toolbox` và role `toolbox`. Dùng biến môi trường, không commit thông tin thật:

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/personal_toolbox'
$env:DB_USERNAME = 'toolbox'
$env:DB_PASSWORD = '<mật khẩu local>'
$env:JWT_SECRET = '<chuỗi ngẫu nhiên >= 32 byte>'   # thiếu: khóa tạm, phiên mất khi khởi động lại
$env:COOKIE_SECURE = 'true'                          # khi chạy sau HTTPS
$env:TELEGRAM_BOT_TOKEN = "<token bot local>"
$env:TELEGRAM_BOT_USERNAME = "<username bot local>"
$env:FIREBASE_CREDENTIALS = "C:\secrets\toolbox-fcm.json"
$env:FIREBASE_WEB_API_KEY = "<apiKey>"
$env:FIREBASE_WEB_APP_ID = "<appId>"
$env:FIREBASE_WEB_SENDER_ID = "<messagingSenderId>"
$env:FIREBASE_VAPID_KEY = "<vapid key>"
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=postgres'
```

Kênh thông báo (tùy chọn, thiếu thì kênh đó báo "Máy chủ chưa cấu hình" và máy chủ vẫn khởi động): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `FIREBASE_CREDENTIALS` (đường dẫn tệp JSON tài khoản dịch vụ), `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_APP_ID`, `FIREBASE_WEB_SENDER_ID`, `FIREBASE_VAPID_KEY`. Cách lấy giá trị: [../docs/NOTIFICATION-CHANNELS-SETUP.md](../docs/NOTIFICATION-CHANNELS-SETUP.md). Thông tin hàng ngày gọi Open-Meteo và RSS VnExpress/BBC (`app.daily.*`), không cần khóa.

Flyway áp dụng `V1__accounts_notes_reminders_svg.sql`, `V2__notification_channels_daily_digest.sql`; Hibernate chỉ validate. Không sửa migration đã áp dụng, không dùng `ddl-auto=update`. PostgreSQL 17 là mốc Flyway hỗ trợ; test chạy trên binary PostgreSQL 18.7 nhúng (Flyway cảnh báo bản 18 mới hơn phạm vi kiểm chứng của nó).

## Tổ chức mã

Package theo tính năng dưới `com.personaltoolbox`: `auth`, `note`, `reminder` (gồm `ReminderScheduler` chạy mỗi `app.reminder.poll-ms`, mặc định 15 s), `notification`, `svg`, `channel` (cài đặt kênh, `TelegramBotApi` + `TelegramPoller` polling `getUpdates` mỗi 3 s, `FcmPushApi` FCM HTTP v1, `ChannelSender`), `daily` (`LunarCalendar`, `DigestComposer`, nguồn tin/thời tiết, `DailyDigestScheduler` mỗi `app.digest.poll-ms`, mặc định 30 s); `security` (JWT cookie, CSRF), `common` (lỗi `ApiError`, chuẩn hóa tìm kiếm). Controller dùng DTO record → service → repository. Nhắc đến hạn: `ReminderScheduler` commit thông báo trong web (`delivery_pending`) rồi `ReminderDelivery` nhận và gửi qua kênh đã chọn tối đa một lần. Test thay Telegram/FCM/RSS/thời tiết bằng bản giả trong `support/FakeChannels.java`. Danh tính chỉ lấy từ JWT đã kiểm chữ ký; mọi truy vấn lọc theo chủ sở hữu, tài nguyên của người khác trả 404. Không log body, mật khẩu, token hay nội dung người dùng; lỗi không xác định chỉ log tên lớp exception.
