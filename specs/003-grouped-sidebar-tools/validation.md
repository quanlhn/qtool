# Validation — Feature003, FR-01/FR-06–FR-11

Ngày:08/12/2026. Mã đã triển khai: sidebar17 mục/4 nhóm, search bên phải header, popup unavailable,5 lazy pages mới, kết nối SVG theoID, editor chỉnh/xuất/lưu bản mới,9 UI samples,16 entities,4 regex presets và tester Worker có deadline.

**Kết luận**: automatic suites PASS. Chưa chứng nhận toàn bộ gate feature vì T021 kiểm tra bằng tay và T022 benchmark đúng4lõi/8GB còn mở. Không lấy ngoại lệ/manual của feature002 làm bằng chứng cho UI003. Checklist requirements giữ nguyên16/16; không có extensions.yml khi kiểm tra trước/sau tasks/implement, không hook phải chạy. Không thay backend/API/OpenAPI/schema DB hoặc thêm package/nâng stack.

## Build và lệnh cuối

Frontend dùng dependencies đã có trong node_modules/lockfile; không chạy npm ci trong lượt này, không báo cài sạch. Node22.17.1, Windows10.0.19045, Chrome158.0.8127.108. Các scripts CDP có profile riêng, không chạm profile người dùng.

| Lệnh (từ frontend nếu không ghi khác) | Kết quả |
|---|---|
| `node node_modules/@angular/cli/bin/ng.js test --watch=false` | Exit0: **86 tests/22 files**, không skip. Có safety42, metadata/storage10, SVG property2/race1, worker engine2/lifecycle1, header/copy/entity/preset/UI data và hồi quy002. |
| `node node_modules/@angular/cli/bin/ng.js build` | Exit0, initial1.05MB, dưới budget1.1MB warning/1.5MB error;5 page mới và worker tách lazy. |
| `node node_modules/@angular/cli/bin/ng.js build --configuration=browser-test` | Exit0, bridge chỉ test entry, cùng feature code. |
| `APP_URL=http://127.0.0.1:14200 node scripts/browser-smoke.mjs` | Exit0: menu/header, Enter/Space/Escape/focus,360px, reload/404, local fonts/assets. |
| `node scripts/tools-browser.mjs` | Exit0, production14200:8 nhóm kiểm tra US1–US6/cross-cutting. |
| `APP_URL=http://127.0.0.1:14201 node scripts/tools-browser.mjs` | Exit0, browser-test:8 nhóm trên và native editor commit-abort/read-retry/source-read counters. |
| `node scripts/svg-library-browser.mjs` | Exit0, browser-test14201:12 nhóm hồi quy500+1/security/abort/quota/reload/offline/rename/remove/versionchange. |
| `node scripts/measure-svg-library.mjs` | Exit0:5 lượt production cuối, REFERENCE_ONLY_WRONG_HARDWARE. Chạy sau khi suites correctness đã xong. |
| Quét production JS |20 JS, không `__svgTest`/`svg-test-next-read`/domain corpus. Native production home tải JS không chứa DOMPurify/namespace lưu SVG/engine regex. |
| `git diff --check` từ repo root | Exit0 sau sửa newline thừa; có cảnh báo CRLF→LF ở các file PowerShell đã ghi. |

Production JS SHA-256: `6e01afa96df811bc03782a21cd8c77fd707f63bb23fc10c53022460ad434bf81`.

Cảnh báo build còn như002: CommonJS source-map-js qua css-tree và14 selector `0%` bị CSS processor bỏ qua. Không có runtime exception hoặc API/request khác origin trong suites cuối. Build/test compiler chạy ngoài sandbox vì esbuild bị chặn đọc thư mục cha trong sandbox. Các lỗi RED ban đầu (missing component/catalog/models/engine/dataset) là trước implementation; một lần gọi CLI sai cwd đã sửa. Các lỗi harness do chọn nút trước khi dialog/kết quả search render xong và navigation hard reload làm mất draft đã sửa trong harness, không bỏ assertions. Không dùng lượt thất bại làm PASS.

## Thay đổi và invariant

- Catalog là ready/unavailable union:17 FR, ready7 có route, unavailable10 không route; metadata chung home/header/sidebar. Nhắc nhở/Ghi chú giữ nhãn đăng nhập tương lai, Telegram planned quyền chưa chốt. Không fake route hoặc triển khai tài khoản.
- Header search dùng signal/computed, normalize Vietnamese, panel links thường; nhập không navigate, chọn qua Router/dirty guard; home không có input trùng. SVG/entity filter riêng. Mobile header128px, nút wrap để không làm cuộn ngang layout.
- Editor-only source reader đọc metadata+original cùng readonly tx đúng1ID, phân biệt missing/corrupt/read errors; grid vẫn chỉ thumbnail. Original immutable; working XML detached, CSS property patch!important trên shape được phép, definitions/use targets readonly. PNG512 preview riêng; wrapper thumbnail128/model002 không đổi. Publish candidate chỉ sau gate+raster, history/dirty checkpoint và source generation chống stale. Query đổi bị hủy/lỗi giữ URL/tài liệu cũ; source load cũ không ghi lỗi vào source mới.
- Lưu mới dùng original/PNG/metadata+collection transaction hiện có, ID mới; request success chưa được coi saved. Native abort giữ bản chỉnh, không orphan. Download được đọc từ thư mục test và reimport, hash PNG512 bằng preview trước xuất. Không raw SVG vào DOM app.
- UI sample preview chỉ nhận ID của dataset static, iframe sandbox rỗng và markup/CSS cùng nguồn copy; không nhận user HTML. Copy chờ clipboard resolve, có fallback chọn textarea khi reject. Entities copy text nguyên chuỗi. Regex input/results dùng text binding.
- Worker mới mỗi Chạy,1000ms main deadline, terminate ở Stop/timeout/edit/destroy; runId/inputVersion chống stale. Không eval hoặc fallback main. Match rỗng g/gu/gv và capture absent/empty đúng UTF-16. Mẫu→tester qua RAM, pending handoff consume một lần; chỉ replace khi người dùng chọn.
- Một số component nhỏ (element list/properties/results) nằm trực tiếp trong page thay vì thêm wrapper chỉ dùng một lần; source models/types nằm cạnh service/port hiện có. Giữ ranh giới controller→management→local service và không eager engine từ shell.

## Ma trận30 AC — bằng chứng và giới hạn

PASS dưới đây là phần tự động đã chạy, không thay kiểm tra bằng tay. PARTIAL nghĩa là đã có mã/kiểm tra liên quan nhưng chưa đủ toàn bộ tình huống được mô tả; giữ rõ phần còn thiếu.

| AC | FR | Bằng chứng / trạng thái |
|---|---|---|
| US1/AC1 | FR-01-N01/N02 | PASS: unit unique17FR/4groups; native17 actions/7links/10buttons, không home thứ18. |
| US1/AC2 | FR-01-N03/N05 | PASS tự động: mở7 routes/reload/header search; Enter trên từng ready ở expanded/compact, click flows và aria-current. Full Tab order bằng tay chưa chạy. |
| US1/AC3 | FR-01-N04/N06 | PASS: editor dirty→placeholder popup giữURL/nháp, không auth/leave guard. |
| US1/AC4 | FR-01-N04/N05 | PASS Escape/restore trigger/single promise; CDK trap/initial focus được dùng. Full Tab/ShiftTab vòng modal bằng tay NOT RUN. |
| US1/AC5 | FR-01-N05 | PASS auto keyboard action trên đủ17 ở compact/expanded,360px không tràn document/layout; đã xem ảnh. Manual NOT RUN. |
| US1/AC6 | FR-01-N02/N06/N07 | PASS: search từ7 pages, không typing nav, accent/literal/empty/clear/Enter và cancel dirty route; header phải có trên360px. |
| US2/AC1 | FR-06-E01/E02,FR-07-E01 | PASS: duplicateIDs/source hashes/PNG; selected-source read originals1 trong browser-test. Reload source có qua native read-retry. |
| US2/AC2 | FR-07-E01/E02 | PARTIAL: route empty/chooser đã có; openBlob nguồn/FileReader và native picker library→editor đã chạy. Chọn tệp trực tiếp trong editor/cancel OS picker bằng tay chưa chạy. |
| US2/AC3 | FR-07-E03/E04 | PASS unit: targetstroke-width giữ gradient/otherpath, width200→400 tínhheight200, invalid0 reject; native targetfill. Full stroke/khóa mở400×150 bằng tay chưa chạy. |
| US2/AC4 | FR-07-E05/E06 | PASS: native fill/undo clean source, download bytes→reimport→PNG512 SHA-256 giống preview; source bytes/PNG unchanged. |
| US2/AC5 | FR-07-E06/E07,FR-06-E03 | PASS: native newID/count+1; after-request abort không thêmrecord, retry thành công; nguồn hashes không đổi. |
| US2/AC6 | FR-07-E02/E03 | PASS unit gradient/CSS declaration/other shape, shared-use readonly;002 safety/raster corpus giữ transforms/use. Kiểm tra trực quan đầy đủ editor gradient/filter/text bằng tay chưa chạy. |
| US2/AC7 | FR-07-E02/E08 | PASS safety42 unit + native14 corpus từ002, cùnggate được gọi ở editor open/preview/export/save. Riêng native editor reject từng corpus qua direct chooser chưa chạy. |
| US2/AC8 | FR-06-E02,FR-07-E08 | PASS: native missing và fail-read-on-reload/retry; fake tx phân biệt missing/corrupt; native sourcecorrupt riêng chưa bơm record hỏng. |
| US2/AC9 | FR-07-E09 | PASS native header route cancel/placeholder giữdraft; unit source-load race/undo. Code guard cho file/query, beforeunload chỉ gắn dirty. Query/file/reload browser prompt bằng tay chưa chạy. |
| US3/AC1 | FR-08-T01/T02 | PASS unit9 variants và IDs/scoped pair, native chọncolspan/iframe preview. Native từng9 biến thể chưa đối chiếu pixels riêng. |
| US3/AC2 | FR-08-T02/T03 | PARTIAL:9 records/shared htmlcss, colspan/rowspan cấu trúc cóunit, native srcdoc chứa đúngexportHTML+sandbox. Dán sang HTML trống/đối chiếu computedCSS bằng tay chưa chạy. |
| US3/AC3 | FR-08-T03,FR-COM-02 | PASS shared copy resolve/reject/manual textarea unit và native rawentity clipboard; copy riêngHTML/CSS/paste bằng tay NOT RUN. |
| US4/AC1 | FR-09-H01/H02 | PASS unit nbsp/name/160/decimal/literal và16records; native160→mộtentry/invisible text. |
| US4/AC2 | FR-09-H02/H03 | PASS native clipboard đọc đúng `&nbsp;`6chars, unit raw amp/decimal dataset. |
| US4/AC3 | FR-09-H02/H03,FR-COM-02 | PASS filterempty unit và copyreject shared component giữrawvalue/manual select. Native quyền clipboard denied riêng chưa chạy. |
| US5/AC1 | FR-10-R01/R02 | PASS unit4presets/examples/negatives/trailingnewline, UI có purpose/flags/limits/copy/try. |
| US5/AC2 | FR-10-R02/R03,FR-11-X01 | PASS unit pending/consume/atomic3fields; nativehex Thửngay từ userdraft→Thay→1match. Các preset khác được engineunit xác minh, handoff cùnghandler. |
| US5/AC3 | FR-10-R02 | PASS dữ liệu limitation nói31/02 không chứng minh ngày lịch, pattern theoDD/MM/YYYY; không hiển thị “ngày hợp lệ”. |
| US6/AC1 | FR-11-X01/X02 | PASS native(ab)/g2ranges; unitno-g/captures/gy gap. |
| US6/AC2 | FR-11-X02/X03 | PASS native syntax/flags preserve text; input edit invalidate,0 match phân biệtstate. |
| US6/AC3 | FR-11-X02/X04 | PASS unitASCII/emoji g/gu/gv/captureabsent vs empty, nativeUnicodegu2zero matches. |
| US6/AC4 | FR-11-X04 | PASS actual catastrophic Worker timeout, Dừng/rerun/offline; popup vẫn tương tác trong run. Production1006ms, browser-test1026ms, đều≤2s. |
| US6/AC5 | FR-11-X03/X04 | PASS fakeworker deadline/stale/runA→B/cleanup và native Stop/rerun; không partial success. |
| US6/AC6 | FR-COM-01 | PASS native warm worker→offline rerun, reconnect không upload; payload watcher. First-run offline không hứa. |

## SC, counters, manual

SC-001/002/003/004/005/006/008 có bằng chứng tự động như bảng, các phần PARTIAL/manual vẫn theo dõi; **SC-007 chưa chứng nhận thủ công**. Không đánh dấu toàn30AC đã được nghiệm thu cuối cùng.

Report: `.cache/grouped-tools/tools-browser-production.json`, `tools-browser-test.json`, `editor-1280.png`, `editor-360.png`, `arrow-edited.svg`; `.cache/browser-smoke/{desktop,mobile}.png`. Native500 report `.cache/svg-library/browser.json`: restore collections1/metadata500/PNG10/**originals0**; filter collections0/metadata0/PNG2/**originals0**. Source editor trong tools-test assert **originals1** khi mở đúng mục. Hash oracle chạy ngoài cửa sổ counters. Actual500+broken→500 saved/1failed, hai arrow độc lập, toàn500 originals SHA-256 bằngfixture. No unsafe preview/write/execution/external request; quota/abort rollback, reload giữa lô, offline, remove/rename/versionchange đều PASS.

Manual003 **NOT RUN bằng tay**: full Tab/ShiftTab/focus order, native OS file chooser/drop trong editor, paste UI mã vào trang trống, clipboard bị chặn thực và download thao tác bằng tay. Ảnh là CDP automation; agent đã xem ảnh360px và sửa header/button overflow, không gọi việc này là manual. T021 giữ mở.

## Performance — chỉ tham khảo

Máy i5-13400 **10 lõi vật lý/16GB**, Chrome158, viewport1280×800, loopback không throttle, cache disabled5reloads. Corpus500×10240bytes, seed7919, production hash như trên. Correctness suites đã kết thúc trước timing.

| Lượt | Mở lưới ms | Lọc ms |
|---|---:|---:|
|1|538.1|99.4|
|2|440.2|119.7|
|3|429.4|93.4|
|4|444.1|92.5|
|5|479.5|123.4|
|Median|444.1|99.4|

Report `.cache/svg-library/performance.json`: qualified=false, REFERENCE_ONLY_WRONG_HARDWARE. **NOT RUN trên máy4lõi/8GB**, T022 và gate002 liên quan giữ mở; không dùng throttle hoặc số tham khảo làm chứng nhận SRS.

## Bàn giao/hiến chương

I/II/VI: URLs/catalog/status đồng bộ, dữ liệu local/không API, FR có spec/tasks/evidence. III ngoài scope account. IV/V: tự độngPASS phần nêu trên, manual/hardware/PARTIAL còn rõ ràng; chưa tuyên bố feature đủ mọi cổng nghiệm thu. Source safety/bản gốc được giữ, DBschema không đổi. README/quickstart phản ánh scripts/pages có thật. Không có extension hook; không gọi converge thay cho kiểm tra thiếu.
