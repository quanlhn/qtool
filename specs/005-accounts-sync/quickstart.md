# Quickstart & kiểm tra: Tài khoản, ghi chú, nhắc nhở và đồng bộ bộ SVG

## Backend (`backend/`, JDK 17+)

```powershell
./mvnw.cmd verify                       # build + test tích hợp trên PostgreSQL nhúng (zonky), Flyway chạy migration thật
./mvnw.cmd spring-boot:test-run         # app + PostgreSQL nhúng trên :8080, dữ liệu mất khi dừng (chỉ để dev/e2e)
$env:DB_URL='jdbc:postgresql://localhost:5432/toolbox'; $env:DB_USERNAME='…'; $env:DB_PASSWORD='…'
$env:JWT_SECRET='<chuỗi ngẫu nhiên ≥ 32 byte>'
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=postgres'   # CSDL thật
```

Biến môi trường: `JWT_SECRET` (thiếu thì sinh khóa tạm, phiên mất khi khởi động lại), `COOKIE_SECURE=true` khi chạy HTTPS, `PORT`. Từ feature này API cần CSDL: chạy không có profile `postgres` sẽ không khởi động; dùng `test-run` hoặc `postgres`. Để thử nhắc nhở nhanh hơn: `./mvnw.cmd spring-boot:test-run '-Dspring-boot.run.arguments=--app.reminder.poll-ms=5000'`.

## Frontend (`frontend/`)

```powershell
npm start                               # :4200, proxy /api -> :8080
npm run build
npm test -- --watch=false
```

Browser suite với backend thật:

```powershell
# terminal 1 (backend/)
./mvnw.cmd spring-boot:test-run
# terminal 2 (frontend/)
npm run build; $env:API_ORIGIN='http://localhost:8080'; npm run serve:dist
# terminal 3 (frontend/)
npm run test:accounts:browser           # MỚI, output .cache/accounts-sync/; thêm NO_API_URL=<serve:dist không API_ORIGIN> để kiểm tra FR-01-A07
npm run test:tools:browser; npm run test:utilities:browser; npm run test:browser   # hồi quy, kỳ vọng 16/1
```

Không đặt `API_ORIGIN` thì `serve:dist` trả 503 cho `/api/*`: trang công khai vẫn chạy, vùng tài khoản hiện lỗi kết nối (FR-01-A07).

## Ma trận kiểm tra

Kỳ vọng cụ thể nằm ở AC/SC trong [spec.md](spec.md).

| Phạm vi | Backend (MockMvc + PostgreSQL nhúng) | Frontend unit | Browser script | Thủ công |
|---|---|---|---|---|
| US1 FR-01-A01–A03 | đăng ký/username trùng khác hoa thường/mật khẩu 7 và 73 byte/sai đăng nhập cùng mã | validator form | đăng ký → header có username | Tab qua form, lỗi đọc được |
| US1 FR-01-A04/A05 | cookie HttpOnly, Max-Age, `exp` = +1 tháng UTC (31/01→28/02), `/me` không phát hành lại, token sai/hết hạn → 401 | `safeReturnUrl`, guard chờ `ready` | mở `/tools/notes` khi khách → login → quay lại; xóa localStorage + reload vẫn đăng nhập | — |
| US1 FR-01-A06 | thiếu CSRF → 403; logout xóa cookie | logout xóa state | đăng xuất → back không thấy dữ liệu | máy dùng chung |
| US1 FR-01-A07 | — | `/me` lỗi → `error` + Thử lại | `serve:dist` không API → trang công khai chạy, có Thử lại | — |
| US2 FR-03 | CRUD, tìm "hop" khớp "Họp", `%`/`_` nguyên văn, 409 kèm bản hiện tại, ghi đè bằng version mới, quá 2.000 | management: dirty, conflict, giữ nháp khi lỗi | tạo/tìm/sửa/xóa; hai tab xung đột | cảnh báo rời trang, 360 px |
| US3 FR-02 | múi giờ/DST gap/quá khứ, job tạo đúng 1 thông báo khi chạy 2 lần, hoàn tất/xóa trước hạn không tạo, sửa hạn → version mới, Clock giả | form mặc định múi giờ thiết bị, hiển thị hạn theo múi gốc | tạo nhắc +1 phút → chuông có "1 chưa đọc" ≤ 60 s, đánh dấu đã đọc | đóng web qua giờ hạn (AC3) |
| US4 FR-06 | PUT lặp cùng sha → 200 không đổi, sha sai → 400, commit thiếu mục → 409, commit bỏ mục, hạn mức, content octet-stream + nosniff | sync: bỏ qua mục đã có sha, tiến độ, lỗi từng mục, quota | lưu 20 mục → profile Chrome khác mở bộ, tải xuống so SHA-256 | 500 mục (SC), mất mạng giữa chừng |
| FR-COM-08 | B đọc/sửa/xóa ghi chú, nhắc, thông báo, bộ/mục của A → 404, dữ liệu A không đổi | — | — | — |
| FR-COM-09 | log test không chứa mật khẩu/nội dung sentinel | — | — | — |
| FR-01-A09 | — | catalog 16/1 | 16 liên kết, 1 popup | — |

Sau khi chạy, ghi kết quả thật (PASS/FAIL/NOT RUN) vào `validation.md`.
