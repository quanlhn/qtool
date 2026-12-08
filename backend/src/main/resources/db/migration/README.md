# Versioned PostgreSQL migrations

Thêm `V1__description.sql`, `V2__description.sql`, … trong spec nghiệp vụ đầu tiên cần lưu trữ.
Không sửa migration đã chạy. Hibernate dùng `ddl-auto=validate`; không tự tạo/cập nhật schema.
Lần bootstrap chưa có schema nghiệp vụ. Profile `postgres` bật Flyway và kết nối PostgreSQL.
