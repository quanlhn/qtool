# Quickstart Validation — Sidebar/header và FR-07–FR-11

**Trạng thái**: mã003 đã triển khai. Các trang và `test:tools:browser` đã có; kết quả thực tế/giới hạn gate ở [validation.md](validation.md). Xem [contracts](contracts/navigation.md), [data-model](data-model.md) và [testing](testing.md). Không coi hướng dẫn là bằng chứng đã PASS.

## 1. Điều kiện và chạy ứng dụng

Node22.12+ nhánh22 hoặc24, npm10+, Chrome cài sẵn. Dùng localhost/HTTPS cho môi trường kiểm chứng clipboard/worker. Không cần Java/PostgreSQL/API/auth. Từ repo root:

~~~powershell
cd frontend
npm ci
npm start
~~~

Mở http://localhost:4200. Giữ nguyên host/port/profile khi nhập và mở lại SVG: dữ liệu cục bộ thuộc origin. localhost:4200 và127.0.0.1:14200 không dùng chung bộ. Không xóa dữ liệu website để sửa lỗi đọc. Có thể đặt CHROME_PATH/APP_URL theo máy cho các script Chrome.

## 2. Build và kiểm thử sau implement

Các script hiện có, chạy trong frontend:

~~~powershell
npm run build
npm test -- --watch=false
npm run fixtures:svg
npm run serve:dist
~~~

serve:dist phục vụ production tại http://127.0.0.1:14200 với SPA fallback. Terminal frontend khác:

~~~powershell
$env:APP_URL = 'http://127.0.0.1:14200'
npm run test:browser
~~~

Smoke đã cập nhật cho header/menu003; home không còn input tìm chức năng riêng. Script `npm run test:tools:browser` → scripts/tools-browser.mjs đã có, kiểm tra US1–US6 trên Chrome với profile riêng.

Native storage/fault suite dùng browser-test entry riêng:

~~~powershell
node node_modules/@angular/cli/bin/ng.js build --configuration=browser-test
$env:DIST_DIR = 'browser-test/browser'
$env:PORT = '14201'
npm run serve:dist
~~~

Terminal mới từ frontend:

~~~powershell
$env:APP_URL = 'http://127.0.0.1:14201'
npm run test:svg:browser
npm run test:tools:browser
~~~

Browser-test có bridge/fault seams; không dùng làm production hoặc timing. Trước serve production dùng terminal mới không có DIST_DIR/PORT hoặc gỡ các biến đó. Worker asset phải được phục vụ cùng origin, đúng MIME JavaScript; không dùng file:// để kiểm chứng. Static server đã cache JS có hash bằng fresh/immutable policy, HTML vẫn revalidate. Trước kiểm tra tester offline, chạy thành công một lần để worker module đã tải/còn trong cache; mở route đơn thuần chưa bảo đảm asset này có. Không tải thêm browser.

## 3. Luồng nghiệm thu đích

1. Ô tìm bên phải header xuất hiện ở mọi trang. Sidebar có17 mục/4 nhóm: kiểm tra click và Tab/Enter trên7 trang hoạt động, reload vẫn đúng;10 mục khác mở popup giữ URL. Thu gọn/360px vẫn đến mục cuối và nhận biết tên/nhóm. Tìm THU VIEN SVG/icon/BIEU TUONG từ header của cả7 trang; thử không khớp/xóa/focus. Gõ không điều hướng, home không có input tìm chức năng trùng.
2. Nhập bộ002 gồm500 SVG và broken.svg; ARROW tìm2 mục. Chọn Chỉnh sửa của từng mục trùng tên phải mở đúng ID. Editor trống cho chọn tệp; mất nguồn, dữ liệu thiếu và lỗi đọc có thông báo tương ứng.
3. Với icon hai màu: đổi một path, fill/stroke/nét rồi hoàn tác. Đổi kích thước200×100 thành400×200 khi khóa tỷ lệ, hoặc400×150 khi bỏ khóa. Gradient/style !important/transform không mất; shape dùng chung qua use chỉ đọc. Tải rồi mở lại cho cùng hình; lưu ID mới giữ bytes/PNG nguồn. Lưu lỗi giữ nháp, retry được, abort không sinh mục thiếu dữ liệu.
4. Chín mẫu UI có preview/HTML/CSS khớp khi dán sang trang trống, gồm colspan2/rowspan2; CSS không ảnh hưởng ngoài lớp mẫu. Entity nbsp tìm được theo tên/ký tự/mã; copy `&nbsp;` đúng6 ký tự. Clipboard bị chặn có cách chọn bằng tay.
5. Bốn mẫu regex có mô tả giới hạn. Thử ngay chuyển đúng ba trường; tester có nháp thì hỏi giữ/thay một lần. `(ab)`/g/`ab ab` trả hai khoảng và groups; bỏ g trả một. Kiểm tra match rỗng ASCII/emoji, syntax/flags sai, quá hạn/Dừng và chạy biểu thức hợp lệ sau khi hủy.
6. Editor có nháp: chọn trang qua header/sidebar có cảnh báo rời; chọn placeholder chỉ mở popup giữ nháp. Chọn tệp mới/đổi item cùng route cũng cần xác nhận. Sau khi assets cần thiết đã tải, thử offline và reconnect; không có upload hoặc log payload.

Các kịch bản đầy đủ và30 AC ở testing.md. Thực hiện kiểm tra chọn tệp, copy, tải tệp và bàn phím bằng tay riêng, không gọi CDP automation là kiểm tra thủ công.

## 4. Đo và bàn giao

Dùng production build đóng băng; terminal frontend với APP_URL production chạy script hiện có `npm run measure:svg`. Protocol002:500 SVG trung bình10KB,5 lượt và median, Chrome máy4 lõi/8GB. Diagnostics là run riêng: original reads0 khi restore/filter, editor lookup chỉ1 mục. Số máy khác chỉ tham khảo. Không chạy correctness suite đồng thời với timing chứng nhận.

Sau implement, validation.md của003 ghi lệnh/exit codes, build hash, browser/máy, từng30 AC/8 SC, ảnh desktop/360px, manual và warnings/NOT RUN. Report cục bộ ở `.cache/grouped-tools/`; report500/performance có thể giữ `.cache/svg-library/` và liên kết bằng build hash. Không tuyên bố các gate002 đạt nếu thiếu máy/manual. Không chạy backend khi không đổi API.

Task triển khai và gate còn mở ở [tasks.md](tasks.md); chỉ tick task khi có bằng chứng tương ứng. Có thể dùng `$speckit-converge` để rà tiếp sau khi bổ sung các kiểm tra thủ công/hardware còn thiếu.
