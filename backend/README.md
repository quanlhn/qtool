# Backend

Spring Boot3.5.16, Java17, Maven wrapper3.9.16. Nền tảng phục vụ các FR sau, chưa có endpoint, entity, phiên đăng nhập hoặc dữ liệu tài khoản.

```powershell
./mvnw.cmd verify
./mvnw.cmd spring-boot:run
```

Linux/macOS thay `./mvnw.cmd` bằng `sh ./mvnw`. Cổng mặc định8080, tùy chỉnh bằng PORT. Profile mặc định loại trừ datasource/JPA/Flyway; smoke test chạy server thật và xác nhận không có datasource/API auth.

## PostgreSQL và migration

Tạo database `personal_toolbox` và role `toolbox` với quyền phù hợp trên PostgreSQL của bạn. Dùng biến môi trường, không commit thông tin kết nối thật:

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/personal_toolbox'
$env:DB_USERNAME = 'toolbox'
$env:DB_PASSWORD = '<mật khẩu của môi trường local>'
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=postgres'
```

Profile postgres bật datasource, JPA và Flyway; Hibernate chỉ validate. Hiện chưa có migration nghiệp vụ. Flyway có thể tạo bảng lịch sử riêng khi bật profile. Thêm migration `V1__description.sql` trong `src/main/resources/db/migration/` cùng spec đầu tiên có schema; không dùng ddl-auto=update hoặc sửa migration đã áp dụng.

Trên Linux/macOS export các biến DB_URL, DB_USERNAME, DB_PASSWORD tương ứng rồi `sh ./mvnw spring-boot:run -Dspring-boot.run.profiles=postgres`.

PostgreSQL17 là mốc tương thích của Flyway do Boot quản lý. Đã smoke test kết nối trên PostgreSQL18.7 cục bộ, nhưng Flyway cảnh báo bản18 mới hơn phạm vi đã kiểm chứng của nó; xem validation.md của spec khởi tạo. Dùng PostgreSQL17 hoặc xác minh và nâng Flyway có chủ đích trước khi triển khai trên bản mới hơn.

## Tổ chức mã

Mỗi tính năng có package riêng dưới com.personaltoolbox, ví dụ notes, reminders, svg. Chỉ tạo controller/DTO/service/repository khi triển khai tính năng thật. Mỗi endpoint phải cập nhật ../docs/openapi.yaml. Endpoint tài khoản cần xác thực và kiểm tra quyền sở hữu phía server, kiểm thử hai tài khoản; chưa được triển khai ở bootstrap.

Không bật logging request body, mật khẩu hoặc dữ liệu tiện ích. Trước khi triển khai tài khoản/nhắc nhở cần giải quyết mâu thuẫn nghiệp vụ đã ghi trong SRS và nguyên tắc.
