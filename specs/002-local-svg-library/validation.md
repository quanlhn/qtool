# Validation — FR-01 công khai và FR-06 cục bộ

## Cập nhật Phase 5–7 — 08/12/2026

Đã triển khai catalog/home/search (FR-01-P01–P04), đổi tên bộ và bỏ đúng ID (FR-06-L08/L10), hồi quy và tài liệu chạy (T033–T036, T038–T042, T044–T045). Người dùng xác nhận **“xác nhận ngoại lệ, đã tự kiểm tra test rồi”**, cho phép làm Phase5–7 trước các gate phụ thuộc còn mở của Phase1–4. Đây là xác nhận do người dùng cung cấp cho phần trước, không phải bằng chứng agent đã thực hiện kiểm tra bằng tay trên UI mới hoặc benchmark đúng cấu hình SRS. Giữ mở T037/T043 (phần thủ công mới), T046/T047 (nghiệm thu tổng thể); không công bố hoàn tất toàn bộ feature/MVP.

Checklist requirements.md vẫn16/16, không sửa marker. Đã kiểm tra trước và sau triển khai: không có `.specify/extensions.yml`, không có hook phải thực thi. Không đổi SRS/spec/plan, backend hoặc OpenAPI trong đợt Phase5–7 này. Ignore hiện có đã phù hợp: node_modules/dist/.angular/coverage/target/cache/log/env; package private không cần npmignore, không có Docker/ESLint/Terraform/Helm cần ignore mới.

### Kết quả build cuối

Lệnh chạy tại frontend (qua Node CLI tương đương scripts package.json), ngoại trừ git diff từ root. Các lần lỗi trong quá trình triển khai không được dùng làm kết quả PASS:

| Lệnh | Kết quả cuối |
|---|---|
| `node node_modules/@angular/cli/bin/ng.js test --watch=false` | Exit0, **74/74 tests,12 files**. Từ67 lên74: catalog2, home1, repository mutation2, management mutation1, page focus/field1. |
| `node node_modules/@angular/cli/bin/ng.js build` | Exit0; initial1.02MB, SVG lazy268.18kB, home lazy3.18kB; không vượt budget. |
| `node node_modules/@angular/cli/bin/ng.js build --configuration=browser-test` | Exit0, entry riêng, SVG lazy520.32kB ở cấu hình unminified/test. |
| `APP_URL=http://127.0.0.1:14200 node scripts/browser-smoke.mjs` | Exit0 trên production; home/search3 queries/clear, lazy dependencies, keyboard sidebar,360px,404/deep-link/reload, font cùng origin. |
| `node scripts/svg-library-browser.mjs` | Exit0, **12 nhóm native Chrome**, gồm US1–US4; static browser-test127.0.0.1:14201, profile riêng. |
| `node scripts/measure-svg-library.mjs` | Exit0;5 samples trên production cuối; `REFERENCE_ONLY_WRONG_HARDWARE`. |
| Quét JS production | Không thấy `__svgTest`, `svg-test-next-read` hoặc domain corpus `unsafe.invalid`. Smoke kiểm tra JS thực sự tải ở home không chứa storage namespace/DOMPurify; feature vẫn lazy. |
| `git diff --check` | Exit0. Có cảnh báo chuẩn hóa CRLF→LF trên package.json/lockfile đã có trước đợt này. |

T033/T038 đã thêm kỳ vọng thiếu trước code. Lượt RED catalog/home thất bại vì chưa có search/groups, đồng thời sandbox chặn esbuild đọc thư mục cha; chạy các kiểm chứng tiếp theo ngoài sandbox thành công. Lượt RED mutation thất bại vì chưa có rename/remove/state. Các lỗi tích hợp đã sửa: form tên bộ trùng class selector bộ lọc và khối lỗi rỗng; thêm Nebular test providers. fake-indexeddb/jsdom không chứng minh bytes Blob: unit xác minh record/cascade/rollback, Chrome native kiểm tra SHA-256 originals và PNG thật. Bộ đếm URL kiểm thử được cài lại qua new-document hook để tồn tại qua reload.

Cảnh báo build còn như trước: CommonJS source-map-js qua css-tree và14 selector `0%` bị CSS processor bỏ qua. Không có lỗi build/runtime được ghi nhận trong các suite. Không cài thêm package, không chạy backend vì không thay đổi backend/API.

### Ma trận nghiệm thu trên mã cuối

| US / AC | FR / SC | Bằng chứng / kết quả |
|---|---|---|
| US1/AC1 | FR-01-P03, FR-06-L01 | PASS tự động: route công khai/empty/picker; sidebar và deep link. |
| US1/AC2–AC3 | FR-06-L01/L02, SC-001 | PASS native: picker500+1 và drop500+1 riêng →500 saved/1 lỗi; ID trùng tên độc lập, SHA-256 toàn500 originals bằng fixture. |
| US1/AC4 | FR-06-L03, SC-007 | PASS:42 safety unit cases và14 native corpus fixtures; lỗi đúng invalid/unsupported/unsafe, không preview/write/execution/request ngoài cho tệp bị từ chối. |
| US1/AC5–AC6 | FR-06-L04, SC-007 | PASS native: quota/abort sau request success, reload giữa lô; ba stores có cùng số committed, không mục mồ côi. |
| US1/AC7 | FR-06-L09, SC-007 | PASS native: offline sau route load nhập/lọc/lưu được, reconnect không upload; không auth/API/request ngoài/payload log ở cửa sổ kiểm tra US1/US2. |
| US2/AC1 | FR-06-L05, SC-002 | PASS native: reload giữ500 IDs, rời/mở lại route giữ bộ; versionchange không xóa dữ liệu. |
| US2/AC2–AC3 | FR-06-L06/L07 | PASS: ARROW tìm2 trước cuộn, `[` literal/empty-filter, clear500. |
| US2/AC4 | FR-06-L07, SC-003/SC-004 | Diagnostics PASS: restore collection1/metadata500/PNG10/**originals0**; filter collection0/metadata0/PNG2/**originals0**. Timing chỉ tham khảo, chưa chứng nhận đúng hardware. |
| US2/AC5 | FR-06-L05/L10 | PASS native read-error không thành empty, không cho ghi, retry khôi phục đúng IDs. |
| US3/AC1–AC2 | FR-01-P01/P02, SC-006 | PASS catalog/home unit + Chrome: cùng metadata object, nhóm Thiết kế, Công khai, URL đúng; THU VIEN SVG/icon/BIEU TUONG cùng mục. Normalize có kiểm tra Đ/đ/dấu/case. |
| US3/AC3–AC4 | FR-01-P02/P03/P04 | PASS smoke: không khớp có empty, clear trả danh mục và giữ focus ở search; Enter mở route, reload/404 hoạt động. SVG storage/sanitizer chưa tải ở home. |
| US4/AC1 | FR-06-L08/L10 | PASS unit/native: trim tên, trắng báo lỗi aria-describedby tại trường; abort giữ draft/tên committed; retry và reload giữ tên mới. |
| US4/AC2 | FR-06-L08, SC-002 | PASS native: hai arrow→bỏ đúng một ID→reload499; SHA-256 của toàn bộ originals/PNG còn lại không đổi; cả3 stores499. Bỏ tiếp toàn bộ qua UI→empty, focus vùng bộ trống, mọi Blob URL đã revoke. |
| US4/AC3 | FR-06-L08/L10, SC-007 | PASS fake/native abort sau request success: giữ draft/card/query, retry không nhập lại, UI sau complete; lock khi import hoặc mutation pending. Focus tới nút của duplicate còn lại sau commit. |
| UI mới Phase5–6 | FR-01-P04, FR-06-L10, SC-005 | Automation PASS labels/focus/field error/360px; đã xem ảnh360px. **NOT RUN bằng tay trên UI vừa thêm**: search/clear/card, rename/remove/retry và hành trình bàn phím đầy đủ. T037/T043 còn mở; xác nhận tự kiểm tra của người dùng được ghi riêng. |

Evidence: `.cache/svg-library/browser.json`, `us4-browser.json`, `us4-1280.png`, `us4-360.png`, `us4-manual.md` (NOT RUN), `.cache/browser-smoke/{desktop,mobile}.png`. Cache được ignore; các kết quả chính đã được chép vào tài liệu này.

### Hiệu năng production cuối — chỉ tham khảo

Windows10.0.19045; i5-13400,10 lõi vật lý/16GB; Chrome158.0.8127.108; viewport1280×800; loopback/không throttle; cache disabled cho cả5 lượt. Corpus seed7919,500 SVG trung bình10240bytes. Production JS SHA-256 `9b83178709c228510e703e0c76448c40d4fd0b19b80bfb745b74166fc607d4e9`.

| Lượt | Mở lưới (ms) | Lọc (ms) |
|---|---:|---:|
| 1 |846.7|170.0|
| 2 |534.7|106.3|
| 3 |568.8|121.6|
| 4 |498.6|114.4|
| 5 |493.7|108.1|
| Trung vị |534.7|114.4|

Đúng protocol navigationStart→viewport PNG/frame và input cuối→2 kết quả/PNG/frame; diagnostics là run riêng. Có chạy correctness suite ở profile riêng cùng thời gian một phần phép đo; các số này vẫn chỉ tham khảo, không dùng chứng nhận SRS. T032/T046 cần đo trên máy4 lõi/8GB; không quy đổi bằng throttle hoặc coi xác nhận tự kiểm tra chung là đủ10 mẫu/điều kiện máy.

### Bàn giao và hiến chương

FR-01/FR-06 đã có mã/tests/docs trong scope. Hiến chương I/II/VI được giữ qua catalog/lazy URL, không API/payload upload, không thêm nghiệp vụ; III không áp dụng dữ liệu tài khoản; safety gate và tách original-reader được giữ. IV/V có bằng chứng tự động, còn phần thủ công mới và hardware như ghi trên. README gốc/frontend/quickstart đã đồng bộ lệnh và origin lưu trữ. Chưa gọi speckit-converge; có thể đối chiếu source với ma trận này sau khi bổ sung các gate nghiệm thu.

## Lịch sử kiểm chứng Phase 1–4 (trước đợt Phase5–7)

Các số và trạng thái bên dưới là lịch sử; kết quả build cuối và phạm vi hiện tại nằm ở phần cập nhật trên.

Ngày kiểm chứng: 08/12/2026, cập nhật sau lựa chọn A cho use. **Chưa hoàn tất Phase 1–4/MVP**: còn kiểm tra thủ công và máy benchmark đúng SRS. Toàn bộ67 unit tests, build và native browser suite đã đạt. Không triển khai Phase 5/home catalog, Phase 6/rename/remove, backend, tài khoản, cloud hay editor.

## Mã đã có và cổng chưa đóng

| Phần | Hiện trạng |
|---|---|
| T001–T010 | Dependency, fixtures, CDP/static server, typed records, split read ports, atomic IndexedDB adapter và browser-test entry đã kiểm chứng. |
| T011–T013 | Tests đã viết trước phần triển khai tương ứng; RED ban đầu do thiếu service/component hoặc hành vi. |
| T014 | PASS: ngoại lệ chỉ use được người dùng phê duyệt; safe href/xlink và symbol/use giữ bytes, tham chiếu ngoài/missing/cycle bị từ chối; canonical/SANITIZE_DOM giữ nguyên. |
| T015, T018, T019 | PNG pipeline, file controls/results, grid/card đã có và tests liên quan đạt. |
| T016–T017, T020–T022 | PASS: pipeline/route/harness, unit và native500+1 đạt; đã đóng checkbox sau khi T014 được giải quyết. |
| T023 | Chưa đóng: OS picker/drag thật bằng tay chưa chạy. |
| T024–T030 | Mã/tests lọc500 metadata, viewport queue, lỗi/retry, offline, diagnostics và production measurement đã có. Giữ checkbox mở vì cổng T023 còn thiếu, không coi code US2 đã chuẩn bị là nghiệm thu pha trước. |
| T031 | Kiểm tra tự động US2 đạt; gate vẫn mở do kiểm tra thủ công và phụ thuộc T023. |
| T032 | **NOT RUN trên máy đúng SRS**; đã đo5 lượt tham khảo trên máy10 lõi/16GB. |

Các checkbox task thể hiện cả điều kiện phụ thuộc, không chỉ việc file mã đã tồn tại. Không sửa marker checklist yêu cầu (16 checked, 0 unchecked). Không có `.specify/extensions.yml`, nên không có before/after hooks cần chạy.

## Quyết định use đã chốt

Trước thay đổi, spec/SRS yêu cầu nhận defs/symbol/use nhưng DOMPurify3.5.1 loại use, trong khi contract cấm mở allowlist. Ca test hợp lệ đã thất bại và được giữ để kiểm chứng bản sửa.

Người dùng trả lời **“chọn A”**: cho phép riêng use sau kiểm tra fragment nội bộ tồn tại, namespace, thuộc tính và chu trình. Đã đồng bộ SRS/spec/plan/contract, thêm duy nhất `ADD_TAGS: ['use']` sau các cổng kiểm tra; không thêm tag/attribute khác, không bỏ SANITIZE_DOM/canonical equivalence. Ca cũ đã PASS; thêm tests xlink/symbol/use và chu trình gián tiếp. Bộ500 fixture có57 SVG dùng defs/use; native import/raster và original-byte oracle đều đạt. Không còn câu hỏi chờ trả lời cho use.

## Lệnh đã chạy

Từ `frontend/`, trừ khi ghi khác:

| Lệnh | Kết quả thực tế |
|---|---|
| `npm.cmd ci --offline --no-audit --no-fund` | Exit0, added483 packages/13s; đã cài sạch từ lockfile và cache. Lần thử ở phiên trước từng gặp EPERM/esbuild; lần kiểm chứng cuối thành công. |
| `node scripts/generate-svg-fixtures.mjs` | Exit0; seed7919,500 SVG mỗi tệp10240 bytes, hai arrow khác bytes, broken và14 security/unsupported fixtures. SVG sinh ra bị gitignore; manifest và generator được giữ. |
| `node node_modules/@angular/cli/bin/ng.js test --watch=false` | **Exit0:67 PASS/0 FAIL,9 files**, gồm42 safety tests; không skip. |
| `node node_modules/@angular/cli/bin/ng.js build --configuration=browser-test` | Exit0, lazy SVG chunk; test bridge ở entry riêng. |
| `DIST_DIR=browser-test/browser PORT=14201 node scripts/serve-dist.mjs` | Static loopback dùng cho browser suite, SPA deep link. PowerShell đặt hai biến qua `$env:`. |
| `node scripts/svg-library-browser.mjs` | Exit0;10 nhóm kiểm tra native Chrome, chi tiết bên dưới. |
| `node node_modules/@angular/cli/bin/ng.js build` | Exit0; initial1.02MB, SVG lazy262.69kB, estimated transfer69.61kB. |
| `APP_URL=http://127.0.0.1:14200 node scripts/browser-smoke.mjs` | Exit0; shell, Enter/Space/Tab, focus, sidebar,360px,404/deep-link/reload, font cục bộ. PowerShell đặt APP_URL qua `$env:`. |
| `node scripts/measure-svg-library.mjs` | Exit0; đúng5 lượt production cuối, trạng thái `REFERENCE_ONLY_WRONG_HARDWARE`. Chạy riêng sau build/unit/native/smoke, không dùng lượt thăm dò trước đó. |
| `git diff --check` từ root | Exit0. |

Production có cảnh báo CommonJS `source-map-js` qua css-tree và14 selector `0%` từ CSS processing. Build không lỗi hoặc vượt budget. Quét cả8 JS production không thấy `__svgTest`, namespace/fault test hoặc domain corpus. Không tải thêm browser. Không chạy backend vì không thay đổi backend/API.

## Native Chrome và ma trận nghiệm thu

Windows10 build19045; Chrome158.0.8127.108, profile mới riêng từng run; static browser-test tại127.0.0.1:14201. Suite dùng DOM.setFileInputFiles và DataTransfer/File cho drop; Enter/Space mở file chooser được CDP intercept. Đây là **automation**, không thay thế OS picker/drag bằng tay.

| Nghiệm thu / FR | Kết quả |
|---|---|
| US1/AC1–AC3, SC-001, FR-06-L01/L02 | PASS tự động: picker500+1 →500 saved/1 failed; drop500+1 trong profile mới cũng500/1.500 ID duy nhất; hai arrow giữ tên, ID khác; SHA-256 toàn500 originals khớp bytes fixture. |
| US1/AC4, SC-007, FR-06-L03 | PASS: corpus14 danger/unsupported phân loại đúng; không preview Blob request/write/execution/network ngoài. Profile unit và native500 gồm57 use PASS. Gradient/transform/style/text/clipping/mask/filter, xlink/symbol/use và sanitizer-mutation rejection có unit tests. |
| US1/AC5–AC6, FR-06-L04 | PASS native: fault quota và abort sau add.onsuccess đều không saved và cả3 stores vẫn500; reload giữa lô chỉ có các record đã commit, số metadata/PNG/original bằng nhau. |
| US1/AC7, FR-06-L09 | PASS tự động sau route load: offline import/lưu/lọc được; reconnect không upload. Không API/auth request, không external request/WebSocket, không filename/query/SVG trong console. Không yêu cầu first-load offline/PWA. |
| US2/AC1, SC-002, FR-06-L05 | PASS tự động: reload giữ đủ500 ID, khỏi chọn lại tệp; rời trang rồi mở lại giữ bộ; native versionchange đóng connection, chặn ghi, không mất metadata. Chưa kiểm tra thủ công đóng/mở toàn bộ Chrome; suite dùng cùng profile/tab navigation. |
| US2/AC2–AC3, FR-06-L06 | PASS tự động: ARROW tìm2 trước cuộn, clear500; `[` là literal và có empty-filter; không xóa dữ liệu. |
| US2/AC5, FR-06-L05/L10 | PASS native: read fault khi reload hiển thị lỗi, không cho ghi; retry khôi phục cùng500 ID, không tạo bộ rỗng thay thế. |
| US2/AC4, SC-003/SC-004 | NOT RUN đúng hardware; số tham khảo bên dưới. |
| FR-06-L07 | PASS diagnostics riêng: restore collections1/metadata500/thumbnails15/originals0; filter collections0/metadata0/thumbnails2/originals0. Queue unit giới hạn4, chưa active không đọc, bỏ kết quả cũ, retry PNG, revoke URL. |
| SC-005, FR-01-P04/FR-06-L10 | Automation kiểm tra Enter/Space/Tab, visible focus, không tràn ngang360px và sidebar compact. Đã xem ảnh360px ở cả hai trạng thái sidebar. **NOT RUN bằng tay**: native OS picker nhiều tệp, kéo thả thật, toàn luồng progress/error/retry/filter bằng bàn phím. T023/T031 giữ mở. |

Evidence cục bộ: `.cache/svg-library/browser.json`, `import-1280.png`, `import-360.png`, `import-360-compact.png`, `.cache/browser-smoke/`. Cache bị gitignore; các số liệu chính đã chép vào báo cáo này. Không dùng browser bridge trong production.

## SC-003/SC-004 — chỉ tham khảo

CPU i5-13400, **10 lõi vật lý,16GB RAM**, Chrome158; viewport1280×800, loopback, không throttle, cache disabled cả5 reloads. Production JS build SHA-256: `b3c381d0836b203afef53c97f4060561c3973f48d86c8c5f26ddf8544970459b`.

Nhập thật500 SVG trung bình10240 bytes trong profile mới; mỗi reload từ navigationStart đến metadata/input/lưới và PNG viewport hoàn tất, sau hai frame rAF. Filter từ input event cuối (`ARROW`) đến2 card/PNG/frame. Mốc cục bộ tên cố định, không payload/telemetry. Poll/CDP có thể cộng overhead vào kết quả; không đo riêng thời gian query DB. Diagnostics nêu trên thuộc run khác.

| Lượt | Mở lưới (ms) | Lọc (ms) |
|---|---:|---:|
| 1 |354.4|108.6|
| 2 |295.3|94.4|
| 3 |295.6|96.0|
| 4 |298.1|85.0|
| 5 |297.6|93.2|
| Trung vị |297.6|94.4|

Report: `.cache/svg-library/performance.json`. Các số thấp hơn ngưỡng nhưng **không chứng nhận SRS**, vì cần máy4 lõi/8GB; không tự dùng throttle thay hardware. T032 vẫn mở.

## Tiếp tục

Use đã xử lý và full unit/build/native/smoke đã chạy lại trên build mới. Còn kiểm tra OS picker/drop/bàn phím bằng tay và benchmark đúng4 lõi/8GB; ghi bằng chứng rồi mới đóng các gate phụ thuộc. Các mã US2 đã chuẩn bị không miễn cổng US1. Phase5–7 còn nguyên, không tự coi feature hoàn chỉnh hoặc gọi converge thay các kiểm chứng thiếu.

## Bổ sung sidebar — T048, FR-01-P03/P04, FR-06-L10

Theo yêu cầu trực tiếp của người dùng: cập nhật quy tắc trong AGENTS.md/CODING-PRINCIPLES.md và thêm Thư viện SVG vào app-layout.component.html. Giữ nguyên lazy route, thêm aria-label/title, routerLinkActive/aria-current và nhãn theo trạng thái mở rộng. SRS/spec/UI contract đã ghi hành vi sidebar.

- `ng test --watch=false --include=src/app/app.component.spec.ts` qua CLI Node: exit0,2/2 tests đạt, gồm href/nhãn/tooltip khi sidebar thu gọn.
- Production build qua CLI Node: exit0, SVG chunk vẫn262.69kB lazy; cảnh báo CommonJS/CSS như trước.
- Smoke Chrome production: exit0; Tab từ Trang chủ tới Thư viện SVG trong sidebar thu gọn, focus nhìn thấy, Enter mở đúng route, aria-current chỉ mục đang mở và reload giữ đúng mục; shell/360px/404 tiếp tục đạt, không runtime exception/request ngoài origin.
- `git diff --check`: exit0. Không chạy lại native500/performance cho thay đổi liên kết; các số performance phía trên thuộc build trước bổ sung sidebar và chỉ là tham khảo. T023/T031/T032 vẫn chưa đóng.
