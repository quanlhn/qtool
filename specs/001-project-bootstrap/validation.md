# Validation — 2026-12-07

Phạm vi: hạ tầng và khung công khai **FR-01 subset**, không chứng nhận FR-01 tài khoản/tìm kiếm đầy đủ hoặc FR công cụ.

## Môi trường

Windows, Node22.17.1/npm10.9.2, JDK17.0.12/Maven3.9.16, Chrome cài sẵn. Angular21.2.0, Nebular17.0.0, CDK21.0.0, Boot3.5.16. Dependency frontend được cố định trong package-lock.json.

## Bằng chứng

| Kiểm tra | Kết quả thực tế |
|---|---|
| backend: `./mvnw.cmd -B verify` | PASS; jar đóng gói thành công; 1 integration smoke test, 0 lỗi, server chạy cổng ngẫu nhiên không DB; `/api/auth/me` trả404. |
| backend jar với profile postgres | PASS; PostgreSQL18.7 tạm, loopback55432; Hikari kết nối, Flyway tạo bảng lịch sử, JPA khởi tạo, server18080 chạy. |
| SQL kiểm tra lịch sử Flyway | PASS; bảng flyway_schema_history tồn tại, 0 migration vì chưa có schema nghiệp vụ. |
| frontend: `npm ls --depth=0` | PASS; không dependency peer invalid. |
| frontend: `npm test -- --watch=false` | PASS; 2 tests: trang chủ rỗng/sidebar có tên truy cập sau thu gọn; URL không tồn tại dùng khung trang chung. |
| frontend: `npm run build` | PASS ở lượt cuối; initial1.02MB, transfer ước tính142.07kB, trong budget1.1MB/1.5MB; home và404 tách lazy chunk. |
| Chrome thật: `APP_URL=http://127.0.0.1:14200 npm run test:browser` | PASS: Tab/Enter/Space, skip link tới main, aria-expanded, focus-visible, nội dung rộng thêm khi sidebar thu gọn, không tràn ngang360px, URL404/reload/về trang chủ, font Roboto cục bộ, không HTTP request ngoài origin hoặc exception runtime. |
| Xem ảnh desktop/mobile | Đã xem ảnh1280×800 và360×800 tại .cache/browser-smoke/; sidebar trái/main phải, chữ và nút hiển thị. Ở360px có thể thu gọn sidebar để tăng vùng nội dung. |
| docs/openapi.yaml | Parse thành công bằng SnakeYAML2.4; paths rỗng, không có reference cần giải quyết hoặc endpoint giả. |

Các lượt chạy ban đầu đã phát hiện: sandbox chặn esbuild đọc đường dẫn cha (chạy lại với quyền phù hợp); npm registry timeout (cài lại từ cache thành công); Nebular không tương thích CDK21.2 (ghim21.0.0); outline bị reset bởi variant nút Nebular (CSS giữ focus-visible). Không coi các lượt chạy lỗi này là đạt.

## Giới hạn và cảnh báo

- PostgreSQL17 là mốc Flyway đi kèm Boot hỗ trợ; chạy18.7 có cảnh báo mới hơn phạm vi đã kiểm chứng. Đã xác minh kết nối/bảng lịch sử trên18.7, chưa kiểm tra migration nghiệp vụ hoặc PostgreSQL17 ở máy này.
- Chưa có migration nghiệp vụ; không thêm bảng giả chỉ để làm smoke test. Chưa có tài khoản nên không chạy kiểm tra quyền sở hữu hai tài khoản, auth/CSRF/push.
- Angular animations là dependency Nebular yêu cầu, đã bị Angular đánh dấu deprecated. Giữ để tương thích Nebular.
- Production build báo14 selector keyframe `0%` bị bộ inline critical CSS bỏ qua trong theme Nebular. CSS đầy đủ vẫn được đóng gói; kiểm tra Chrome không có lỗi runtime. Theo dõi khi nâng Nebular/Angular.
- Kiểm tra bàn phím thực hiện bằng sự kiện bàn phím Chrome qua CDP và xem ảnh thủ công; chưa có buổi kiểm tra với trình đọc màn hình hoặc người dùng thật. Chưa kiểm tra clipboard/tệp vì không thuộc khung khởi tạo.
- Cổng4200 đã có ứng dụng khác; kiểm tra dev server trên14200, không dừng ứng dụng đó. Các tài nguyên kiểm thử do đợt này khởi tạo được dừng sau kiểm tra.
- Không sửa SRS về email/username hoặc web/FCM: hai quyết định vẫn cần chốt khi làm tính năng liên quan.

## Đối chiếu

US1: hai build/config có hướng dẫn và smoke; profile DB đã chạy. US2: hai lazy route, khung chung, danh mục metadata rỗng, accessibility smoke và ảnh. Sáu nguyên tắc hiến chương đã đối chiếu; III chỉ áp dụng khi thêm dữ liệu tài khoản. Không mở rộng phạm vi sang FR-06 hoặc tính năng tài khoản.
