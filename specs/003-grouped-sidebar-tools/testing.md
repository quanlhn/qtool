# Validation Design — FR-01, FR-06–FR-11

Kế hoạch kiểm chứng, chưa chạy feature003. Không tái sử dụng kết quả74 tests/12 native groups002 như kết quả003. Kết quả triển khai sau này ghi validation.md và .cache/grouped-tools/ với build hash, môi trường, lệnh/exit code, sample counts, ảnh và manual notes. Không tạo validation PASS trong bước plan.

## 1. Ma trận từng US/AC

| AC | FR | Oracle / loại test |
|---|---|---|
| US1/AC1 | FR-01-N01/N02 | catalog unit count17/4, uniqueFR/id/order; DOM đúng17 nav actions không home thứ18 |
| US1/AC2 | FR-01-N03/N05 | native click và keyboard từng7 ready, expanded/compact, URL/title/aria-current/reload |
| US1/AC3 | FR-01-N04/N06 | native10 unavailable buttons, editor dirty nguyên URL/history/draft/selection, không auth/guard |
| US1/AC4 | FR-01-N04/N05 | popup tab cycle/ShiftTab/Escape/Đóng/restore trigger/single instance |
| US1/AC5 | FR-01-N05 | desktop/360px, scroll tới mục17, compact name/group/status, focus screenshot+manual |
| US1/AC6 | FR-01-N02/N06/N07 | header search phải trên7pages, accent/case/literal/empty/clear, click+TabEnter result, no typing nav, dirty guard cancel |
| US2/AC1 | FR-06-E01/E02, FR-07-E01 |2 same-name/different-shape originals→đúng ID source, same-source reload; diagnostics chỉ1original |
| US2/AC2 | FR-07-E01/E02 | chooser file/empty/cancel giữdoc; picker thật manual bổ sung |
| US2/AC3 | FR-07-E03/E04 | selected path fill/stroke/width; canonical unaffected tree, size200×100→400×200/400×150 |
| US2/AC4 | FR-07-E05/E06 | multi-undo về source; export capture browser download→reimport/raster, originalSHA256 unchanged |
| US2/AC5 | FR-07-E06/E07, FR-06-E03 | commit newID/count+1, sourceoriginal/PNG hashes unchanged; native quota/after-request abort no orphan |
| US2/AC6 | FR-07-E02/E03 | gradient/style/class!important/transform preservation; shared-use target readonly, selected direct shape only |
| US2/AC7 | FR-07-E02/E08 |002 valid/unsupported/unsafe corpus trước preview/write; raster/source errors giữdoc, invalid property near field |
| US2/AC8 | FR-06-E02, FR-07-E08 | missing both stores vs partialcorrupt vsreadfail, retry/no empty overwrite; source deleted at open |
| US2/AC9 | FR-07-E09 | dirty through sidebar/header/back/source-query/file replace/reload prompts; cancel giữsource, placeholder popup không rời |
| US3/AC1 | FR-08-T01/T02 |9 sample IDs, preview/export cùngdata, disabled/error variants |
| US3/AC2 | FR-08-T02/T03 | paste HTML/CSS sang isolated blank page, inspect rows/colspan2/rowspan2/computedCSS; outside-scope control unaffected |
| US3/AC3 | FR-08-T03, FR-COM-02 | HTML/CSS clipboard exact individually, rejection/manualselection,360px code/table scroll |
| US4/AC1 | FR-09-H01/H02 | nbsp/160/&#160;/invisiblelabel,16initial records, literal search |
| US4/AC2 | FR-09-H02/H03 | copy raw& entity strings/decimal, nbsp6chars not NBSP char; code text no execution |
| US4/AC3 | FR-09-H02/H03, FR-COM-02 | filterempty/clear, clipboarddenied retainsvalue/manualselection |
| US5/AC1 | FR-10-R01/R02 |4 IDs with fields, matching/negative examples via engine, wholetext incl trailingnewline rejection |
| US5/AC2 | FR-10-R02/R03, FR-11-X01 |4 handoffs exact3fields, hexexamplepass/fail, existingdraft keep/replaceonce, no payload URL |
| US5/AC3 | FR-10-R02 | date limits text visible,31/02 matchesstructure not labelledvaliddate |
| US6/AC1 | FR-11-X01/X02 |(ab)/g→2 ranges/captures; no-g→1; gy gap→1 |
| US6/AC2 | FR-11-X02/X03 | syntax vs invalid/duplicateflags field; no-match0 distinct; input retained/result stale cleared |
| US6/AC3 | FR-11-X02/X04 | empty ASCII3; Unicode surrogate g/gu/gv; optional vs empty capture, named entries |
| US6/AC4 | FR-11-X04 | native worker timeout/Dừng, header/sidebar still responds, visible≤2s, valid run afterward |
| US6/AC5 | FR-11-X03/X04 | fake/native race A→B/inputedit/destroy, late response ignored, timer/worker cleanup |
| US6/AC6 | FR-COM-01 | offline after route/worker assets load, no payload in network/URL/log, reconnect no upload |

Cross-cutting FR-COM-01–03 được kiểm cùng các hàng liên quan, không chỉ unit business.

## 2. Unit/component/storage/worker layers

- Catalog exact IDs/count/order/status/route union, normalize Vietnamese, pending Telegram không tự cấp quyền; computed header results chỉready7, no feature imports. Component label/aria/current, popup trigger/reentry/focus. Search không trùng input home hoặc chiếm SVG filter query.
- Storage fake-indexeddb txcomplete/abort đúng semantics source metadata+original, read failure no writes. Existing002 tests vẫn chạy; source reader injection không có trong library management/grid. Blob byte/raster cần native vì jsdom structuredclone limitations.
- SvgDocumentService tests canonical XML tree trước/sau bỏ qua chỉ property mục tiêu/serialization differences; giữ namespaces, paths, defs, order, gradient, transformations và other CSS declarations/priority. Include CSS !important, definitions/use-reference, encoded SVG input/output, invalid dimensions and viewBox fallback. Management asynccommand/token/undo/history/dirty/saving failure; không test chỉ mirror private helpers.
- Shared copy tests promise resolve/reject and stale result; static sample data validity, entity raw strings; preset examples include newline/leadingzeros/dateinvalid-calendar label.
- Runner fake Worker tests protocol+deadline+terminate exactlyonce, startupfailure, messageerror, out-of-order responses and result vs timer race; pure workerengine tests deterministic vectors. Không chạy catastrophic regex trên main test runner.

## 3. Native harness/fixtures

Giữ Chrome CDP utility/profile cleanup hiện có. Mở rộng browser-test entry/providers cho source-read/corrupt/preview/save faults và fixed-label diagnostics; không thêm endpoint/queryfault switch ở production. Thêm scripts/tools-browser.mjs và script test:tools:browser ở implement; hiện chưa tồn tại. Baseline scripts/browser-smoke.mjs phải đổi selector home-search cũ sang header mới.

Dùng002 generator500+1/security; thêm deterministic editor fixtures vào test-fixtures/grouped-tools/ với manifesthash, không public/assets: two-color, gradient+stroke, stylesheet!important, shared-use, transforms, viewBox-only, UTF-16source, unsupportedunits, sourcefault cases. Regex fixtures gồm vectors contracts/regex-worker.md và catastrophic `(a+)+$` trên32K a+`!`; nếu target engine tối ưu ca này, chọn fixture tái lập trong engine thực và ghi input size, không giả timeout bằng fault. Không log text/pattern.

Native correctness suite kiểm tra:

1. Shell17/4, searchheader phải7pages, expanded/compact, click+keyboard, dialog giữdirty. 1280×800 và360×800, image evidence và horizontal-overflow assertions. Kiểm tra header wrap có chiều cao đúng, không che main hoặc vùngfocus.
2. Import500+broken→500/1, ARROW→2, reload IDs/PNG; scope diagnostics: restore/search originals0, edit selectedsource exactly1. Đọc original bằng oracle hashing bên ngoài cửa sổ counters/measurement.
3. Editor hành vi/vectors theo ma trận, tải tệp quan sát Page.downloadWillBegin/Browser download behavior của profile test riêng, đọc nội dung tệp testdownload rồi reimport để kiểm tra. Không suy đoán thành công OS bằng chỉclick. Native abort sau requestsuccess của save trảfail/no-orphans, bản nguồn immutable.
4. Clipboard granted/denied kiểm thử trong context riêng; không thay quyền profile cá nhân. Read/paste exact HTML/CSS/entity/pattern. Iframe sandbox preview kiểm tra bằng CDP isolated frame evaluation/screenshot hoặc render exportedpair trong page test; không bật allow-same-origin/allow-scripts chỉ để test.
5. Worker module thật qua static production server: timeout/deadline/no-mainblock, Dừng, emptyunicode, captures, syntax/flags, afterterminate validagain. UI responsiveness probe tương tác popup unavailable/header trong run; đo timeout `performance.now()` labels cố định, không payload.
6. Network watcher gồm fetch/XHR/navigation URLs/WS/EventSource và console/runtime errors; không outside-origin hoặc API request; grep payloadsentinels từ input và query. Worker asset download cùngorigin là hợp lệ, không chứa usertext ở URL. Offline sau page+worker load không làm firstload/PWA promise.
7. Production JS không có bridge/testfault/fixturecontent; home shell không tải SVG/CSS parser/storage/presets/regexworker chunks. Chỉ clicktool mới tải lazy page và worker chỉ tạo khi Chạy.

## 4. Manual và500 regression gates

Bắt buộc người kiểm ghi thiết bị/browser/actions/expected/actual/ảnh: clickmouse từngready/placeholder, Tab/Enter/Space/ShiftTab, headersearch/clear/Escape/results; sourcechooser thật/cancel, propertyedit/undo/dirtyconfirm; copy/pastemanual khi bịchặn, download/reopen; cả360px vàdesktop, expanded/compact. Không gọi CDP automation là “thủ công”. Thiếu kiểm tra hoặc máy đo phải NOT RUN, giữtask tương ứng mở.

Sau header/library layout changes, đo lại protocol002 đúng production build đóngbăng: Chrome máy4 lõi/8GB,500×10KB,5 reloads và5 filters, end-to-end viewportPNG/frame. Lưu samples/median/hardware/buildhash và diagnosticsoriginalreads riêng. Máy khác referenceonly; không throttle giả4lõi/8GB. Không chạy correctness/load khác đồng thời với lượt đo chứng nhận.

## 5. SC/hiến chương và completion

| SC | Gate |
|---|---|
| SC-001 | all US1, headersearch7 routes/click+keyboard/360,17/4/7/10 |
| SC-002 | duplicate source/hash + editor undo/export/save/abort |
| SC-003 | safety corpus + CSS/use/gradient preservation |
| SC-004 |9UI +16entity +copyraw/fallback |
| SC-005 |4presets→tester +matches/captures/empty |
| SC-006 | native timeout≤2s +UI responsive +rerun |
| SC-007 | manual mouse/keyboard/360/code/table/picker/copy/download |
| SC-008 | payloadwatcher +originalportboundary +500regression |

Build/unit/native pass + manual+applicable performance gates mới chứng nhận hoàn tất; có NOT RUN phải nêu cụ thể, không tick tasks dựa trên files đã có. validation.md cần liệt kê mỗi30 AC,8 SC, FR, lệnh/exitcode, môi trường/buildhash, warnings và residualgates002; hiến chươngIII không áp dụng vì không tài khoản. Không chạy backend/migration/OpenAPI checks nếu không đổi phần đó. Không gọi converge để thay bằng chứng thiếu.
