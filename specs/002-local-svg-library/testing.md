# Test Design / Evidence — FR-01 và FR-06

Đây là thiết kế kiểm tra cho implement/tasks, chưa có test feature nào được thực thi trong bước plan. Không lấy kết quả bootstrap làm bằng chứng hoàn thành feature.

MVP đã chốt gồm US1+US2. Checkpoint nhập sau Phase3 chưa đóng MVP; phải nghiệm thu cả lọc offline US1/AC7, restore/filter US2 và đủ5 lượt hiệu năng SC-003/SC-004 tới T032. US3/US4 và các nghiệm thu tương ứng vẫn bắt buộc cho feature hoàn chỉnh.

## 1. Ma trận truy vết

| FR / nghiệm thu | Kiểm tra dự kiến / đầu vào | Kết quả cần chứng minh |
|---|---|---|
| FR-01-P01, FR-01-P02, US3/AC1–AC3, SC-006 | catalog-search.spec.ts: tên, keyword, hoa thường, dấu/đ, query rỗng/không khớp | Một nguồn cấu hình; THU VIEN SVG/icon/BIEU TUONG cùng mục; xóa filter khôi phục; group/URL/access đúng. |
| FR-01-P03, FR-01-P04, US3/AC4 | route test và Chrome deep link/reload | Lazy /tools/svg-library, khung chung, không auth,404 vẫn đúng; bundle SVG/safety không ở home path. |
| FR-06-L01, FR-06-L02, US1/AC1–AC3, SC-001 | svg-library.management.spec.ts và Chrome import picker/drop bộ501 | 500 saved/1 failed có tên; mỗi entry có key riêng; hai arrow.svg không gộp; cancel/empty no-op. |
| FR-06-L03, US1/AC4, SC-007 | svg-safety.spec.ts + Chrome corpus profile/unsupported/security theo contracts/svg-safety.md | Profile v1 được nhận và giữ bytes; CSS transform/PNG nhúng không nguy hiểm báo unsupported-svg; tệp ngoài profile kèm script ưu tiên unsafe-svg. Mọi tệp từ chối không preview/write/execution/network. |
| FR-06-L04, US1/AC5–AC6 | repository.spec.ts fake-indexeddb + Chrome abort/reload giữa lô | Request success rồi abort không saved; rollback3 records; lỗi từng tệp không hủy mục committed trước. |
| FR-06-L05, US2/AC1/AC5, SC-002 | native IndexedDB mở lại trong cùng browser profile; đọc lỗi/fail-next injection | Cùng IDs/byte sizes/ảnh/tên; read-error không empty/ghi đè; retry khôi phục; blocked/versionchange không deleteDB. |
| FR-06-L06, FR-06-L07, US2/AC2–AC4 | management computed + browser storage counters | Query ARROW tìm cả2 trước cuộn; [ là literal; 500 metadata, chỉ viewport PNG,0 original reads trong restore/filter. |
| FR-06-L08, US4/AC1–AC3 | mutation tests: rename blank/success/fail; delete đúng ID/success/fail | Tên committed còn sau reload; draft/card còn khi lỗi; bỏ đúng một arrow.svg; focus tiếp tục hợp lý. |
| FR-06-L09, US1/AC7, SC-007 | Chrome offline sau khi route đã tải + CDP network/log spy | Import/filter/persist vẫn chạy; reconnect không upload; không tên/bytes/query vào request/log; không gọi /api/auth/me. |
| FR-01-P04 / FR-06-L10, SC-005 | Browser keyboard + kiểm tra thủ công picker/drop/360px | Label/focus, progress thông báo vừa đủ, nội dung/controls dùng được, lỗi gần trường, không tràn ngang body. |
| FR-06-L07, SC-003/SC-004 | 5 lượt production benchmark theo mục4 | Trung vị mở lưới<=2000ms, lọc<=200ms; ghi cả5 giá trị và điều kiện máy. |

Unit/logic chạy trên Vitest/jsdom. IDB adapter dùng fake-indexeddb6.2.9 dev để kiểm tra tính nguyên tử; không khẳng định quota thật/durability/performance từ mock. Native Chrome là cổng bắt buộc cho persistence/Blob/DOMParser/raster/security.

## 2. Fixtures

Đường dẫn dự kiến frontend/test-fixtures/svg-library/, gồm manifest.json, valid/, duplicate-a/arrow.svg, duplicate-b/arrow.svg, invalid/ và security/. Bộ valid500 có hai tên trùng nhưng bytes/hình khác, trung bình10KB (manifest dùng10240 bytes làm đơn vị KB), cộng broken.svg thành501 tệp. Generate bằng script Node scripts/generate-svg-fixtures.mjs, đầu ra deterministic/seed cố định; không tải icon có nguồn/bản quyền không xác định.

Manifest chứa fixture path, tên, size bytes, nhóm valid/invalid/unsupported/unsafe, đặc điểm hình/gradient và expected status/errorCode. Bộ valid500 phải thuộc profile v1 đã chốt; SVG transform attribute/gradient/use được nhận. Thêm riêng CSS transform, PNG nhúng và tệp ngoài profile kèm script để kiểm tra phân loại/ưu tiên lỗi. Không đưa fixture corpus vào public/ hoặc assets production. SVG10KB phải là SVG thật có hình dùng được, không chỉ500 file rỗng hoặc metadata giả. Corpus ngoài profile/security không tính vào bộ chuẩn500+1.

Đối chiếu original bytes bằng oracle ngoài cửa sổ đo restore/filter; không chỉ so tên/count. Hai arrow.svg nằm ở vị trí khác nhau trong bộ500 và cùng được tìm thấy trước cuộn cuối.

## 3. Browser harness và fault injection

Tái sử dụng Chrome CDP utility của scripts/browser-smoke.mjs qua module riêng scripts/lib/chrome-cdp.mjs, giữ smoke bootstrap. Thêm scripts/svg-library-browser.mjs cho feature và scripts/measure-svg-library.mjs cho đo.

Browser test build có entry src/testing/main.browser-test.ts và provider trong src/testing/svg-library-test.providers.ts:
- Cùng app/feature thật; chỉ thay diagnostic sink và hook gây lỗi một lần tại repository seam.
- Hook tạo quota/read error và abort sau request onsuccess; kiểm tra bản ghi3 store sau rollback.
- Đếm store/operation/record, không log tên/query/bytes; không bật bridge/URL fault flags trong production.
- Mỗi run profile riêng và namespace DB test; không xóa dữ liệu ở browser profile người dùng. onversionchange test bằng connection thứ hai.
- File chooser tự động qua DOM.setFileInputFiles; drop tự động bằng DataTransfer/File từ fixture. Bổ sung kiểm tra thủ công picker/drop thật theo hiến chương.
- Network watcher bắt mọi transport: Network.requestWillBeSent, WebSocket/EventSource và console/runtime exceptions. Sau tải route, test offline mới nhập; không yêu cầu lần mở URL chưa cache chạy offline vì PWA/service worker ngoài scope.
- Sửa harness assertion hiện tại: home có catalog thật thay vì trạng thái chưa có công cụ. Không giữ expectation bootstrap mâu thuẫn feature.

Fault tests phải có phần chứng minh native transaction rollback, không chỉ fake repository trả lỗi trước write. Việc bơm lỗi chỉ trong test entry; build production vẫn dùng adapter thật và không thêm dữ liệu test/bridge.

## 4. Protocol đo SC-003/SC-004

1. Dùng npm run build production, static server loopback có SPA fallback; không dev/HMR và không dùng fake storage. Chọn một origin/cổng ổn định suốt seed→5 lượt reload để không đổi database origin.
2. Ghi OS, CPU thật4 lõi, RAM8GB, Chrome version, viewport desktop1280×800, commit/build, cache/network policy, tệp manifest/count/average size. Máy khác chỉ là kết quả tham khảo, không tự coi tương đương bằng throttle.
3. Trong profile đo riêng, nhập thật500 SVG một lần và chờ500 commit; bỏ tệp lỗi khỏi phép đo reload nhưng ghi kết quả import500+1 riêng. Dữ liệu/mẫu tìm cố định cho cả5 lượt.
4. Mỗi lượt mở/reload trực tiếp /tools/svg-library, scroll đầu trang. navigationStart là mốc0; mốc kết thúc sau metadata ready, input enabled, card đầu tương tác được, PNG của viewport đầu decode xong và đã có frame trình bày (rAF). Đo end-to-end, không chỉ thời gian query IndexedDB. Đánh dấu cục bộ qua performance.mark/measure.
5. Trong từng lượt, gõ query cố định ARROW; mốc đầu là timestamp của input event cuối, mốc cuối khi computed đúng2 items và view cập nhật/thumbnail visible hoàn tất. Bao gồm mọi debounce nếu có; dự kiến không debounce cho500 metadata.
6. Lưu đúng5 thời gian mở và5 thời gian lọc; lấy phần tử thứ3 sau sort riêng mỗi dãy. Chỉ PASS khi median<=2000ms và<=200ms. Không bỏ lượt xấu hoặc thay median bằng lượt nhanh nhất.
7. Lưu report không chứa dữ liệu người dùng vào .cache/svg-library/performance.json gồm môi trường, samples, medians, counts, pass/fail. DevTools trace là bằng chứng thêm, không mở trace nặng trong lượt timing chuẩn.
8. Chạy riêng browser-test diagnostics build cùng đường feature để chứng minh restore/filter có0 reads originals và thumbnail chỉ viewport/overscan. Report counters tách khỏi timing production; không tính lượt diagnostics làm một trong5 lượt benchmark.
9. Không đủ máy/Chrome/corpus hoặc thiếu cả5 mẫu thì ghi chưa đo/không đủ điều kiện. Không chứng nhận2giây/200ms bằng unit tests hoặc số liệu suy đoán.

Không ghi elapsed/count instrumentation vào telemetry. Benchmark có thể đọc performance marks qua CDP, marker chỉ tên sự kiện cố định không payload tệp/query.

## 5. Bằng chứng bàn giao sau implement

Tạo validation.md lúc triển khai: lệnh, exit code, số tests, từng US/AC/SC PASS/FAIL/NOT RUN, ảnh desktop/360px, browser version, network/storage counters, tất cả5 mẫu/median, các lỗi/cảnh báo còn lại. Build và test liên quan phải đạt; không cần chạy backend vì feature không đổi backend/API.

Nguyên tắc bắt buộc còn áp dụng: component/input/output tái sử dụng, signal/pure pipe thay hàm tính trong template, catalog dùng chung, lazy feature, enum tường minh, lỗi giữ draft, focus/keyboard, privacy và SVG safety gate trước mọi preview/write.
