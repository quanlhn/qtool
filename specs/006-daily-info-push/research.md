# Research: Thông tin hàng ngày, push Firebase, Telegram

Mỗi mục: quyết định, lý do, phương án đã loại.

## R1 — Gửi push từ backend

- **Quyết định**: Gọi FCM HTTP v1 (`POST https://fcm.googleapis.com/v1/projects/{projectId}/messages:send`) bằng `RestClient` của Spring; access token OAuth2 lấy từ khóa tài khoản dịch vụ qua `com.google.auth:google-auth-library-oauth2-http` (scope `https://www.googleapis.com/auth/firebase.messaging`). Tin là **data-only** `webpush` (`title`, `body`, `link`) để service worker của website tự quyết định hiển thị.
- **Lý do**: Một thư viện nhỏ thay vì `firebase-admin` (kéo theo Firestore/Storage/gRPC). Lỗi `UNREGISTERED` (404) hoặc `INVALID_ARGUMENT` của token → xóa trình duyệt (FR-COM-13).
- **Loại**: `firebase-admin` (nặng, nhiều phụ thuộc không dùng); Web Push VAPID tự cài (phải tự mã hóa payload, không phải FCM như CODING-PRINCIPLES §1).

## R2 — Nhận push trên trình duyệt

- **Quyết định**: Gói `firebase` 13.x chỉ được `import()` động trong trang Cài đặt thông báo để `getToken(messaging, {vapidKey, serviceWorkerRegistration})`. Service worker riêng `public/push-sw.js` (không dùng SDK, không tải script ngoài): sự kiện `push` → nếu có cửa sổ của website đang hiển thị thì `postMessage({type:'push'})` cho cửa sổ đó (hộp thông báo trong web tự làm mới) và không hiện thông báo hệ điều hành; ngược lại `showNotification`. `notificationclick` → mở/focus cửa sổ tại `link` nội bộ (chỉ chấp nhận đường dẫn bắt đầu bằng `/`, không `//`).
- **Lý do**: Một nơi hiển thị cho mỗi trạng thái (CODING-PRINCIPLES §6); không tăng bundle ban đầu; cấu hình web Firebase lấy từ `GET /api/push/config` nên không phải build lại frontend khi đổi dự án Firebase.
- **Loại**: `firebase-messaging-sw.js` dùng `importScripts` từ gstatic (tài nguyên ngoài, phải nhúng cấu hình vào tệp tĩnh); `onMessage` trong shell (tải SDK cho mọi trang).

## R3 — Telegram

- **Quyết định**: Bot API qua `RestClient`: `sendMessage` (văn bản thuần, không `parse_mode`, `disable_web_page_preview=false`), `getUpdates` hỏi định kỳ mỗi 3 s (`app.telegram.poll-ms`) với `offset` tăng dần lưu trong bộ nhớ. `/start <mã>` → liên kết; mã 24 byte ngẫu nhiên base64url, hết hạn 10 phút, xóa sau khi dùng. HTTP 403 khi gửi → gỡ liên kết chat đó. Token bot chỉ nằm trong URL gọi Telegram, không log URL.
- **Lý do**: Không cần địa chỉ công khai/HTTPS cho webhook; phù hợp một instance (Assumptions).
- **Loại**: Webhook (cần URL công khai, bí mật webhook — để đợt sau nếu triển khai nhiều instance); thư viện bot Java (không cần cho 2 lệnh).

## R4 — Gửi nhắc nhở qua kênh ngoài đúng một lần

- **Quyết định**: Cột `notification.delivery_pending` (mặc định false). Câu lệnh tạo thông báo hiện có chèn `delivery_pending = true`. Sau khi transaction tạo thông báo commit, `ReminderDelivery.dispatch()` "nhận" các dòng bằng một câu `WITH claimed AS (UPDATE … SET delivery_pending=false WHERE delivery_pending RETURNING …) SELECT … JOIN reminder` rồi gửi theo cài đặt kênh **tại lúc gửi**. Nhận trước, gửi sau → tối đa một lần (FR-02-R09); máy chủ dừng giữa chừng có thể mất tin ngoài, thông báo trong web vẫn còn.
- **Lý do**: Dùng lại tính duy nhất `(reminder_id, schedule_version)` của feature 005; không cần bảng outbox riêng.
- **Loại**: Gửi trong cùng transaction (giữ khóa khi gọi mạng); outbox có thử lại (spec chốt không thử lại).

## R5 — Lịch bản tin

- **Quyết định**: `daily_digest.next_run_at` (UTC). Job mỗi 30 s (`app.digest.poll-ms`) lấy các dòng `enabled AND next_run_at <= now`; mỗi dòng "nhận" bằng `UPDATE … SET next_run_at=:next WHERE owner_id=:o AND next_run_at=:old` (1 dòng → được gửi). `next` = lần kế tiếp sau `now` theo thứ trong tuần + giờ + múi giờ (`ZonedDateTime.of` → giờ không tồn tại dời theo khoảng chuyển giờ, giờ lặp lấy offset sớm). `now - old > 60 phút` → chỉ dời lịch, không gửi. Lưu cài đặt tính lại `next_run_at`.
- **Lý do**: Chạy lại/khởi động lại không gửi trùng; gửi bù có giới hạn (FR-17-D05).
- **Loại**: Cron theo người dùng (khó tính bù, khó test với Clock giả).

## R6 — Nội dung bản tin

- **Lịch âm**: Thuật toán thiên văn của Hồ Ngọc Đức (ngày Julius, trăng mới, kinh độ mặt trời, tháng 11 âm, tháng nhuận) với múi giờ 7. Can chi: năm `(Y+6)%10/(Y+8)%12`, tháng `(Y*12+M+3)%10/(M+1)%12`, ngày `(JD+9)%10/(JD+1)%12`. Thần trực ngày: Thanh Long bắt đầu ở chi `((M-1)%6)*2` theo tháng âm; giờ: Thanh Long bắt đầu ở chi `((chiNgày%6-2+6)%6)*2`; hoàng đạo = Thanh Long, Minh Đường, Kim Quỹ, Bảo Quang, Ngọc Đường, Tư Mệnh. Nạp âm: vị trí trong chu kỳ 60 `n=(6·can−5·chi) mod 60`, bảng 30 nạp âm theo `n/2`. Kiểm bằng ngày đã biết (Tết 2024, 2026, tháng 2 nhuận 2023, tháng 6 nhuận 2025, 01/01/2000 = Mậu Ngọ).
- **Tin tức**: RSS 2.0 (VnExpress, BBC) đọc bằng JDK XML với XXE tắt; lấy `item` có `pubDate` mới nhất trong các chủ đề. URL theo `app.daily.news.<lang>.<topic>` trong `application.yaml`.
- **Thời tiết**: Open-Meteo `/v1/forecast?daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia/Ho_Chi_Minh&forecast_days=1`, không cần khóa; mã WMO → mô tả tiếng Việt. Danh sách 10 thành phố + tọa độ trong code.
- **Bộ nhớ đệm**: Kết quả RSS/thời tiết giữ 10 phút trong bộ nhớ (một instance) để nhiều bản tin cùng giờ không gọi lặp. Timeout kết nối/đọc 5 s; lỗi → "chưa lấy được".
- **Lịch LIUGEMS (bổ sung 09/12/2026)**: `GET app.daily.calendar-url/{yyyy-MM-dd}` (mặc định `https://liu.com.vn/api/ngay`), không cần khóa, chỉ gửi ngày. Cache theo ngày trong bộ nhớ, timeout 5 s. Lỗi/thiếu dữ liệu → thuật toán Hồ Ngọc Đức ở trên; tháng nhuận và Nguyệt kỵ/Tam nương luôn lấy từ thuật toán (API không có).
- **Loại**: Tự quét HTML báo (dễ vỡ).

## R7 — Kiểm thử không gọi dịch vụ thật

- **Quyết định**: Bốn cổng `TelegramGateway`, `PushGateway`, `NewsSource`, `WeatherSource`. `ApiTestSupport` thay bằng bản giả `@Primary` ghi lại tin đã gửi và cho phép giả lập lỗi (403, token không hợp lệ). Parser RSS/JSON thời tiết và lịch âm có unit test riêng với dữ liệu mẫu. Frontend: Vitest cho management (service giả); service worker kiểm thủ công.
- **Loại**: WireMock (thêm phụ thuộc, không cần khi đã có cổng).

## R8 — Đăng xuất gỡ push

- **Quyết định**: Bật push lưu token FCM của trình duyệt vào localStorage `pt-push-token` (định danh nơi nhận, không phải bí mật đăng nhập). `AuthManagement.logout()` gọi `POST /api/push/devices/unregister` trước `/api/auth/logout`; lỗi → không đăng xuất, báo lỗi (constitution III). Đăng ký token đã thuộc tài khoản khác → chuyển chủ sang tài khoản hiện tại.
- **Loại**: Gọi `deleteToken` của Firebase khi đăng xuất (phải tải SDK ở shell; gỡ phía máy chủ đã đủ để tài khoản cũ không nhận).
