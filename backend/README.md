# Backend

Spring Boot 3.5.16, Java 17, Maven wrapper 3.9.16, PostgreSQL. Feature 005 (FR-01 tài khoản, FR-02 nhắc nhở, FR-03 ghi chú, FR-06 lưu bộ SVG): hợp đồng ở [../docs/openapi.yaml](../docs/openapi.yaml), thiết kế ở [../specs/005-accounts-sync/](../specs/005-accounts-sync/plan.md).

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
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=postgres'
```

Flyway áp dụng `V1__accounts_notes_reminders_svg.sql`; Hibernate chỉ validate. Không sửa migration đã áp dụng, không dùng `ddl-auto=update`. PostgreSQL 17 là mốc Flyway hỗ trợ; test chạy trên binary PostgreSQL 18.7 nhúng (Flyway cảnh báo bản 18 mới hơn phạm vi kiểm chứng của nó).

## Tổ chức mã

Package theo tính năng dưới `com.personaltoolbox`: `auth`, `note`, `reminder` (gồm `ReminderScheduler` chạy mỗi `app.reminder.poll-ms`, mặc định 15 s), `notification`, `svg`; `security` (JWT cookie, CSRF), `common` (lỗi `ApiError`, chuẩn hóa tìm kiếm). Controller dùng DTO record → service → repository. Danh tính chỉ lấy từ JWT đã kiểm chữ ký; mọi truy vấn lọc theo chủ sở hữu, tài nguyên của người khác trả 404. Không log body, mật khẩu, token hay nội dung người dùng; lỗi không xác định chỉ log tên lớp exception.
