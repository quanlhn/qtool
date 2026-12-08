# Quickstart: FR-01 công khai và Thư viện SVG cục bộ

**Trạng thái**: Mã Phase 1–6 và các script dưới đây đã có, gồm home/search và rename/remove; trạng thái nghiệm thu/bàn giao Phase 7 ở [validation.md](validation.md). Mô hình và contract ở [data-model.md](data-model.md), [contracts/](contracts/), protocol đầy đủ ở [testing.md](testing.md).

Mốc MVP đã chốt là US1+US2, Phase1–4 tới T032 trong tasks.md: nhập → lọc → reload → tìm lại icon và đủ bằng chứng hiệu năng500 theo SRS. Chỉ xong phần nhập ở Phase3 hoặc chưa đo hiệu năng thì chưa coi MVP hoàn tất. Các luồng home/search US3 và rename/remove US4 dưới đây thuộc feature hoàn chỉnh.

## 1. Điều kiện và chạy scaffold từ checkout mới

Node22.12+ trong nhánh22 hoặc Node24, npm10+, Chrome cài sẵn cho browser tests. Dùng HTTP localhost/127.0.0.1 hoặc HTTPS; không cần Java, PostgreSQL, API, tài khoản hay Firebase cho feature này. Lần npm ci đầu cần mạng để lấy dependency.

Tại gốc repository trong PowerShell hoặc shell tương đương:

~~~powershell
cd frontend
npm ci
npm start
~~~

Mở http://localhost:4200 rồi tìm Thư viện SVG, hoặc mở http://localhost:4200/tools/svg-library trực tiếp. Khi4200 bận, dùng trực tiếp CLI để tránh PowerShell chuyển sai tham số npm:

~~~powershell
node node_modules/@angular/cli/bin/ng.js serve --proxy-config proxy.conf.json --host 127.0.0.1 --port 14200
~~~

Giữ nguyên host/port khi nhập rồi reload: localhost:4200 và127.0.0.1:14200 là hai origin, không dùng chung bộ IndexedDB. Dev proxy đã có nhưng feature không cần gọi backend.

Các lệnh hiện có, chạy trong terminal frontend khác:

~~~powershell
npm run build
npm test -- --watch=false
npm run test:browser
~~~

test:browser kiểm tra shell/sidebar, danh mục/search/clear, dependency SVG vẫn lazy trên home, deep link/reload, focus và360px. Nếu dùng cổng khác:

~~~powershell
$env:APP_URL = 'http://127.0.0.1:14200'
npm run test:browser
~~~

CHROME_PATH có thể đặt theo đường dẫn Chrome trên máy; script mặc định Windows theo scaffold. Linux/macOS dùng export APP_URL/CHROME_PATH. Không cần tải browser trong npm ci.

## 2. Dependency / scripts hiện có

Runtime, chỉ lazy route SVG: DOMPurify3.5.1, css-tree3.2.1. Dev: @types/css-tree3.2.0, fake-indexeddb6.2.9 đã ghim trong package-lock.json; checkout mới dùng npm ci, không --legacy-peer-deps.

Các script đã được triển khai:

| Lệnh hiện có | Entry / mục đích |
|---|---|
| npm run fixtures:svg | scripts/generate-svg-fixtures.mjs, tạo deterministic corpus500+1/security + manifest trong test-fixtures/svg-library/. |
| npm run test:svg:browser | scripts/svg-library-browser.mjs, E2E native IndexedDB/preview/picker/drop/reload/fault/network. |
| npm run serve:dist | scripts/serve-dist.mjs, loopback14200, SPA fallback cho dist/personal-toolbox/browser. |
| npm run measure:svg | scripts/measure-svg-library.mjs, production5 lượt + report; APP_URL trỏ static server, không dev server. |

Browser correctness/fault dùng cấu hình browser-test riêng trong angular.json:
~~~powershell
node node_modules/@angular/cli/bin/ng.js serve --configuration browser-test --host 127.0.0.1 --port 14201
~~~
Đặt APP_URL=http://127.0.0.1:14201 rồi chạy test:svg:browser. Hoặc build --configuration=browser-test, đặt DIST_DIR=browser-test/browser và PORT=14201 rồi chạy serve:dist để dùng static build. Mỗi run profile/DB test riêng; không chạm profile người dùng. Build browser-test không dùng làm bản production. Bỏ DIST_DIR khi phục vụ production.

## 3. Luồng nghiệm thu sau implement

1. Home: nhập THU VIEN SVG, icon, BIEU TUONG; đều thấy Thư viện SVG/nhóm Thiết kế. Query vô nghĩa thấy rỗng và xóa được filter.
2. Mở công cụ từ card, reload /tools/svg-library, thấy đúng khung và bộ trống nếu chưa nhập.
3. Chạy fixtures:svg; chọn/thả 500 valid và broken.svg vào bộ trống. Đúng500 saved/1 lỗi theo tên; hai arrow.svg có ID/hình riêng.
4. Lọc ARROW trước khi cuộn cuối: đủ2 mục. Xóa filter:500. Query [ là literal; không khớp có cách xóa.
5. Reload và đóng/mở lại cùng browser profile/origin: khôi phục đủ500, tên/size/ID/PNG không đổi. Không chọn lại tệp.
6. Đổi tên bộ, bỏ một arrow.svg và reload: tên mới và499 mục, arrow còn lại không bị ảnh hưởng. Tên trắng báo lỗi gần input.
7. Corpus profile/unsupported/security: profile v1 và SVG transform attribute/gradient hợp lệ vẫn nhập, bytes bằng input. CSS transform/PNG nhúng không nguy hiểm báo chưa hỗ trợ; ngoài profile kèm script báo không an toàn. Mọi tệp bị từ chối không preview/write/execution/request ngoài; các tệp trong profile cùng lô vẫn nhập.
8. Dùng test:svg:browser để bơm quota/read/abort, kiểm tra rollback/không báo lưu giả và retry giữ draft/card. Reload giữa lô chỉ khôi phục committed.
9. Khi route đã tải, DevTools Offline rồi nhập/lọc/lưu, bật mạng lại không upload. Không thử offline reload lần đầu chưa cache và gọi đó là lỗi feature.
10. Thực hiện thủ công Tab/Enter/Space, picker nhiều tệp, drag/drop thật, focus sau delete, error/retry, sidebar thu gọn và màn hình360px. Ghi kết quả thực tế.

## 4. Đo500 icon trên bản production sau implement

~~~powershell
npm run fixtures:svg
npm run build
npm run serve:dist
~~~

Terminal khác, đặt APP_URL theo static server rồi npm run measure:svg. Script nhập corpus vào profile đo và thực hiện đúng5 lần. Chạy diagnostics riêng trên browser-test build theo testing.md để chứng minh0 reads originals, không dùng lượt diagnostics làm số liệu production.

Điều kiện SRS: Chrome desktop, máy4 lõi/8GB,500 SVG trung bình10KB. Đo trung vị5 lần: lưới đầu<=2giây, lọc<=200ms. Thiếu môi trường hoặc chưa có script thì ghi chưa chạy, không tự suy ra đạt.

## 5. Bàn giao

Ghi validation.md sau implement với build/tests, US/AC và SC, cảnh báo, ảnh/keyboard/manual/network/IDB evidence,5 samples/median và điều kiện máy. Mọi URL frontend cần SPA fallback ở hosting. Không đổi backend/docs/openapi.yaml trong feature này; không chạy migration hoặc auth/push flow.
