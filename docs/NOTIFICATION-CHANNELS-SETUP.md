# Kết nối backend với Telegram và Firebase (FR-COM-12–15)

Tài liệu này hướng dẫn người vận hành cấu hình hai kênh gửi thông báo cho Nhắc nhở
(FR-02-R08–R09) và Thông tin hàng ngày (FR-17-D01–D06). Thiếu kênh nào thì kênh đó chỉ
hiện "Máy chủ chưa cấu hình", các chức năng khác vẫn chạy bình thường. Thông báo trong web
(chuông) không phụ thuộc hai kênh này.

Mọi khóa bí mật chỉ đặt trong biến môi trường của máy chủ. Không ghi khóa thật vào mã,
`application.yaml`, tài liệu hay commit. Backend không ghi token, mã liên kết hay nội dung
tin vào log (FR-COM-14).

## 1. Telegram

### 1.1. Tạo bot

1. Trong Telegram, mở trò chuyện với `@BotFather`, gửi `/newbot`.
2. Đặt tên hiển thị, rồi đặt username kết thúc bằng `bot`, ví dụ `my_toolbox_bot`.
3. BotFather trả về token dạng `123456789:AA...`. Giữ bí mật token này; ai có token đều điều
   khiển được bot. Nếu lộ, gửi `/revoke` cho BotFather để cấp token mới.

### 1.2. Biến môi trường

| Biến | Giá trị | Bắt buộc |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | Token từ BotFather | Có |
| `TELEGRAM_BOT_USERNAME` | Username của bot, không có `@` (dùng tạo đường dẫn `https://t.me/<username>?start=<mã>`) | Có |

Ví dụ PowerShell (chỉ cho phiên hiện tại):

```powershell
$env:TELEGRAM_BOT_TOKEN = "<token-từ-BotFather>"
$env:TELEGRAM_BOT_USERNAME = "my_toolbox_bot"
./mvnw.cmd spring-boot:test-run
```

### 1.3. Cách nhận tin: polling

Backend đọc tin gửi tới bot bằng `getUpdates` mỗi 3 giây (`app.telegram.poll-ms`), nên
**không cần URL công khai hay HTTPS** cho Telegram. Lưu ý:

- Không đặt webhook cho bot này. Nếu bot từng có webhook, xóa bằng cách mở
  `https://api.telegram.org/bot<token>/deleteWebhook` một lần; khi còn webhook, `getUpdates`
  bị Telegram từ chối và liên kết không hoạt động.
- Chỉ chạy **một** tiến trình backend với cùng token. Hai tiến trình cùng polling sẽ tranh
  nhau tin và báo lỗi 409 từ Telegram.
- Vị trí đọc tin giữ trong bộ nhớ. Sau khi khởi động lại, Telegram có thể gửi lại tin cũ;
  mã liên kết đã dùng sẽ chỉ nhận trả lời "mã không hợp lệ", không gây hại.

### 1.4. Người dùng liên kết

1. Đăng nhập, mở **Cài đặt thông báo** (menu tài khoản) → **Tạo liên kết Telegram**.
2. Bấm **Mở bot Telegram để liên kết** (mã dùng một lần, hết hạn sau 10 phút), rồi bấm **Start** trong
   Telegram.
3. Bot trả lời xác nhận; quay lại trang, bấm **Kiểm tra lại**: trạng thái đổi thành "Đã liên kết".

Một cuộc trò chuyện chỉ gắn với một tài khoản: liên kết sang tài khoản khác sẽ gỡ khỏi
tài khoản cũ. Người dùng có thể hủy liên kết trên trang, hoặc chặn bot.

## 2. Firebase Cloud Messaging (push trình duyệt)

Backend gửi qua FCM HTTP v1 bằng tài khoản dịch vụ; trình duyệt nhận qua service worker
`/push-sw.js` của ứng dụng.

### 2.1. Tạo dự án và web app

1. Vào <https://console.firebase.google.com>, tạo dự án (có thể tắt Google Analytics).
2. **Project settings → General → Your apps → Add app → Web**. Đặt tên, không cần
   Firebase Hosting. Ghi lại `apiKey`, `messagingSenderId`, `appId` trong đoạn cấu hình.
3. **Project settings → Cloud Messaging → Web configuration → Web Push certificates →
   Generate key pair**. Ghi lại khóa công khai (VAPID key).
4. **Project settings → Service accounts → Generate new private key**. Tải tệp JSON và đặt
   ngoài thư mục mã nguồn (ví dụ `C:\secrets\toolbox-fcm.json`). Tệp này là bí mật; không
   commit, không gửi cho trình duyệt.

Giá trị ở bước 2 và 3 là cấu hình web công khai: backend trả chúng cho trình duyệt đã đăng
nhập qua `GET /api/push/config`. Project ID được đọc từ tệp tài khoản dịch vụ.

### 2.2. Biến môi trường

| Biến | Giá trị |
|---|---|
| `FIREBASE_CREDENTIALS` | **Đường dẫn** tới tệp JSON tài khoản dịch vụ (không phải nội dung tệp) |
| `FIREBASE_WEB_API_KEY` | `apiKey` của web app |
| `FIREBASE_WEB_APP_ID` | `appId` của web app |
| `FIREBASE_WEB_SENDER_ID` | `messagingSenderId` |
| `FIREBASE_VAPID_KEY` | Khóa công khai Web Push |

Trên Render (xem [DEPLOY-FREE-CLOUD.md](DEPLOY-FREE-CLOUD.md)), tải tệp JSON vào
**Environment → Secret Files** tên `fcm.json` và đặt `FIREBASE_CREDENTIALS=/etc/secrets/fcm.json`.

Push chỉ bật khi đủ cả năm biến; thiếu một biến thì log khởi động có dòng
"Firebase push is not configured" và trang cài đặt hiện push chưa được cấu hình.

```powershell
$env:FIREBASE_CREDENTIALS = "C:\secrets\toolbox-fcm.json"
$env:FIREBASE_WEB_API_KEY = "<apiKey>"
$env:FIREBASE_WEB_APP_ID = "<appId>"
$env:FIREBASE_WEB_SENDER_ID = "<messagingSenderId>"
$env:FIREBASE_VAPID_KEY = "<vapid-public-key>"
```

### 2.3. Yêu cầu phía trình duyệt

- Web Push cần **HTTPS**; riêng `http://localhost` được phép khi phát triển.
- Người dùng phải bấm **Bật push trên trình duyệt này** và chấp nhận quyền thông báo. Nếu
  đã chặn, phải mở lại quyền trong cài đặt trang của trình duyệt.
- iOS/iPadOS (16.4+): chỉ nhận push khi trang đã được **Thêm vào Màn hình chính** và mở từ
  biểu tượng đó.
- Khi tab ứng dụng đang hiển thị, service worker không hiện thông báo hệ thống mà làm mới
  chuông trong trang; khi tab ẩn hoặc đóng, thông báo hệ thống hiện ra, bấm vào sẽ mở đúng
  trang.
- Đăng xuất sẽ gỡ trình duyệt này khỏi tài khoản để máy dùng chung không nhận push của
  người trước.

## 3. Kiểm tra sau khi cấu hình

1. Khởi động backend với các biến trên, đăng nhập vào frontend.
2. **Cài đặt thông báo**: liên kết Telegram, bật push trên trình duyệt.
3. Bấm **Gửi tin thử**: trang hiện kết quả từng kênh (Đã gửi / Gửi lỗi / Chưa liên kết /
   Máy chủ chưa cấu hình).
4. Chọn kênh cho Nhắc nhở, tạo một nhắc nhở đến hạn sau 1–2 phút và chờ tin.
5. **Thông tin hàng ngày**: chọn nội dung và kênh, bấm **Gửi thử ngay**.

## 4. Lỗi thường gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Liên kết Telegram báo "Máy chủ chưa cấu hình" | Thiếu `TELEGRAM_BOT_TOKEN` hoặc `TELEGRAM_BOT_USERNAME`; đặt biến rồi khởi động lại. |
| Bấm Start nhưng không liên kết | Bot còn webhook (xem 1.3), có tiến trình khác cùng token, mã đã quá 10 phút, hoặc gửi `/start` không kèm mã. Tạo mã mới. |
| Telegram "Gửi lỗi" | Người dùng đã chặn bot hoặc token bị thu hồi. Kiểm tra lại token; người dùng bỏ chặn rồi liên kết lại. |
| Nút bật push không có tác dụng | Trang không chạy trên HTTPS/localhost, trình duyệt không hỗ trợ push, hoặc quyền thông báo bị chặn. |
| Push "Chưa liên kết" dù đã bật | Token trình duyệt hết hạn hoặc bị FCM thu hồi; backend tự xóa thiết bị khi FCM báo token không còn. Bật lại push. |
| Push "Gửi lỗi" cho mọi thiết bị | Tệp tài khoản dịch vụ sai dự án hoặc đã bị xóa khóa; các giá trị web app thuộc dự án khác với tệp JSON. |
| Thông tin hàng ngày thiếu thời tiết/tin tức | Nguồn ngoài (Open-Meteo, RSS) không truy cập được; bản tin vẫn gửi với dòng "chưa lấy được". |
