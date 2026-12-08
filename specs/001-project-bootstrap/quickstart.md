# Quickstart validation

Xem [README gốc](../../README.md) cho yêu cầu môi trường và lệnh cụ thể.

1. Frontend: npm ci, npm run build, npm test -- --watch=false trong frontend/.
2. Backend: ./mvnw verify (Windows ./mvnw.cmd verify) trong backend/.
3. Chạy frontend, mở `/`, Tab tới sidebar, Enter/Space để mở/thu gọn; kiểm tra focus và nhãn.
4. Mở `/missing`, reload, dùng liên kết về trang chủ.
5. Ở360px kiểm tra không cuộn ngang toàn trang, điều khiển còn dùng được.
6. Chạy backend mặc định không DB; chạy profile postgres với DB thật, kiểm tra datasource/Flyway. Thiếu DB thì ghi chưa kiểm tra, không coi context test là bằng chứng PostgreSQL.
7. Đối chiếu kết quả trong validation.md; không chứng nhận FR-01 tài khoản hoặc FR công cụ.
