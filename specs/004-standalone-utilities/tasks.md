# Tasks: Các tiện ích độc lập (FR-04, FR-05, FR-12–FR-16)

**Status**: Mã và kiểm thử tự động đã xong; 29/30 tasks. T029 (kiểm tra bằng tay) giữ mở, kết quả và mục NOT RUN ở [validation.md](validation.md). Hai điểm lệch nhỏ so với mô tả task: test management ảnh nằm chung trong `image-encoding.spec.ts` (T018); kiểm tra không có `eval`/`Function` (T007) chạy bằng quét mã ghi trong validation, không phải unit test.

Input: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md), [research.md](research.md), [contracts/utilities.md](contracts/utilities.md), [quickstart.md](quickstart.md). Mỗi phase là một kết quả nghiệm thu được: một công cụ chạy từ URL riêng, đạt AC của user story tương ứng. Kỳ vọng cụ thể nằm ở AC/SC trong spec và ma trận trong quickstart; task chỉ dẫn mã, không chép lại. Tests trước code (hiến chương V: ví dụ SRS là unit test của engine). Không có `.specify/extensions.yml`, nên không có hook. Checklist requirements: xem [checklists/requirements.md](checklists/requirements.md).

Quy ước chung cho mọi trang (không nhắc lại trong từng task): `app-tool-page` với tên giống catalog; lỗi trường theo mẫu `aria-invalid` + `aria-describedby` + `role="alert"` của regex tester; FR-COM-04/06; route lazy và title theo bảng trong contracts; chuyển mục catalog sang `Ready` (gán `route`, mô tả một dòng, từ khóa) và thêm assert cho id đó trong `core/catalog/catalog-search.spec.ts` chỉ khi trang đã chạy được (plan, trình tự bước 2). Sidebar (`layout/app-layout.component.html`) render theo catalog nên không sửa mã.

## Phase 1: Setup

- [X] T001 Chạy `npm ci`, `npm run build`, `npm test -- --watch=false` trong frontend/ và ghi baseline (exit code, số test, kích thước bundle) vào specs/004-standalone-utilities/validation.md (tạo mới). Không thêm package (plan, Technical Context). Phụ thuộc: không.

## Phase 2: Foundation

- [X] T002 Tạo khung frontend/scripts/utilities-browser.mjs và script `test:utilities:browser` trong frontend/package.json. Dùng lại `startChrome` từ frontend/scripts/lib/ và cách tổ chức của tools-browser.mjs; output .cache/standalone-utilities/. Khung gồm: danh sách route để story bổ sung dần; với mỗi route, kiểm tra mở trực tiếp, reload và không tràn ngang ở 360px (FR-COM-06/07); bộ ghi network/URL/console để kiểm tra giá trị sentinel không lọt ra (FR-COM-04, SC-008). Các kịch bản riêng do từng story thêm vào. Phụ thuộc: T001.

**Checkpoint**: các story sau có thể bắt đầu. Tests/engine của các story khác nhau làm song song được, nhưng các task trang cùng sửa app.routes.ts và tool-catalog.ts nên làm tuần tự.

## Phase 3: US1 (P1) — Bấm giờ và báo thức `/tools/stopwatch-alarm` 🎯 MVP

Kết quả nghiệm thu: US1/AC1–AC7, SC-001 (phần tự động).

- [X] T003 [P] [US1] Viết test trước code: frontend/src/app/features/stopwatch-alarm/services/stopwatch.spec.ts, alarm-schedule.spec.ts cho `elapsedMs`, `nextTrigger`, `alarmCheck` (contracts; các trường hợp theo dòng US1 của quickstart và Edge Cases của spec); stopwatch-alarm.management.spec.ts với đồng hồ và âm thanh giả, kiểm tra chuyển trạng thái của data-model.md `StopwatchState.status`, `AlarmState.status`, `AlarmState.audio` và `canLeave()`. Phụ thuộc: T002.
- [X] T004 [US1] Triển khai frontend/src/app/features/stopwatch-alarm/services/stopwatch.ts, alarm-schedule.ts (research R1/R2; data-model.md `StopwatchState.accumulatedMs`, `StopwatchState.segmentStart`, `AlarmState.triggerAt`) và alarm-sound.ts (R3: Web Audio, phát hiện bị chặn). Phụ thuộc: T003.
- [X] T005 [US1] Triển khai stopwatch-alarm.management.ts và trang stopwatch-alarm-page.component.ts/html/scss; thêm route với `canDeactivate` dùng lại guard nội tuyến `canLeave()` của svg-editor trong app.routes.ts, `ConfirmationService.ask` + `beforeunload` (FR-04-W06); ghi chú cố định FR-04-W04; tín hiệu reo/bỏ lỡ có chữ. Chuyển `stopwatch-alarm` sang Ready trong core/catalog/tool-catalog.ts. Phụ thuộc: T004.
- [X] T006 [US1] Thêm kịch bản vào frontend/scripts/utilities-browser.mjs: reo + Dừng chuông, âm thanh bị chặn (autoplay policy), cảnh báo khi rời trang/reload, popup FR-17 không làm mất trạng thái (US1/AC4, AC5, AC7). Phụ thuộc: T005.

## Phase 4: US2 (P1) — Máy tính `/tools/calculator`

Kết quả nghiệm thu: US2/AC1–AC4, SC-002.

- [X] T007 [P] [US2] Viết test trước code: frontend/src/app/features/calculator/services/decimal.spec.ts, expression-parser.spec.ts cho `evaluate` gồm 4 biểu thức SC-002, mọi giá trị của data-model.md `CalcExpression.error` và các edge case máy tính trong spec; thêm assert rằng thư mục calculator không chứa `eval`/`new Function` (FR-15-K05). Phụ thuộc: T002.
- [X] T008 [US2] Triển khai frontend/src/app/features/calculator/services/decimal.ts, expression-parser.ts theo research R4. Phụ thuộc: T007.
- [X] T009 [US2] Triển khai trang calculator-page.component.ts/html/scss: nút trên màn hình và phím theo FR-15-K03, cả hai đi qua cùng một hàm nhập; sửa văn bản thì xóa `CalcExpression.result`/`CalcExpression.error` cũ (data-model.md). Thêm route; chuyển `calculator` sang Ready. Phụ thuộc: T008.
- [X] T010 [US2] Thêm kịch bản vào frontend/scripts/utilities-browser.mjs: nhập SC-002 bằng bàn phím và bằng nút, so kết quả; `5/0` và `(2+3` cho hai thông báo khác nhau, biểu thức còn nguyên. Phụ thuộc: T009.

## Phase 5: US3 (P1) — Tra epoch `/tools/epoch`

Kết quả nghiệm thu: US3/AC1–AC4, SC-003.

- [X] T011 [P] [US3] Viết test trước code: frontend/src/app/features/epoch/services/epoch.spec.ts cho `interpretEpoch` với các giá trị trong dòng US3 của quickstart và Edge Cases epoch; truyền `timeZone` cố định để kết quả xác định. Phụ thuộc: T002.
- [X] T012 [US3] Triển khai frontend/src/app/features/epoch/services/epoch.ts theo research R6; data-model.md `EpochQuery.mode`, `EpochQuery.interpretations`. Phụ thuộc: T011.
- [X] T013 [US3] Triển khai trang epoch-page.component.ts/html/scss: chọn chế độ Tự động/Giây/Mili giây, khi có hai cách hiểu thì hiển thị cả hai để chọn (FR-12-P02/P03), lỗi gắn ô nhập. Thêm route; chuyển `epoch` sang Ready. Phụ thuộc: T012.

## Phase 6: US4 (P1) — Tính ngày `/tools/date-calculator`

Kết quả nghiệm thu: US4/AC1–AC4, SC-004.

- [X] T014 [P] [US4] Viết test trước code: frontend/src/app/features/date-calculator/services/civil-date.spec.ts cho `parseDmy`, `daysBetween`, `shiftDays` theo dòng US4 của quickstart (ví dụ SRS, đảo chiều, 29/02, năm 1900/2000, biên 0001/9999). Phụ thuộc: T002.
- [X] T015 [US4] Triển khai frontend/src/app/features/date-calculator/services/civil-date.ts theo research R5, trả data-model.md `FieldResult<T>`. Phụ thuộc: T014.
- [X] T016 [US4] Triển khai trang date-calculator-page.component.ts/html/scss: hai chế độ theo data-model.md `DateCalc.mode`, tùy chọn `DateCalc.inclusive`, lỗi theo từng trường và giữ giá trị nhập (FR-16-D04). Thêm route; chuyển `date-calculator` sang Ready. Phụ thuộc: T015.

**Checkpoint**: 4 công cụ P1 chạy được, có thể bàn giao từng phần.

## Phase 7: US5 (P2) — Ảnh sang Base64 `/tools/image-base64`

Kết quả nghiệm thu: US5/AC1–AC4, SC-005.

- [X] T017 [US5] Tách frontend/src/app/shared/file-drop-zone.component.ts (+ .spec.ts) từ features/svg-library/components/svg-import-zone.component.ts theo research R9: input `accept`, `multiple`, nhãn; output `filesSelected`; giữ nút chọn tệp cho bàn phím. svg-import-zone bọc lại component mới và giữ nguyên API; svg-import-zone.component.spec.ts phải pass mà không sửa. Phụ thuộc: T002.
- [X] T018 [P] [US5] Viết test trước code: frontend/src/app/features/image-base64/services/image-encoding.spec.ts cho `encodeImage` (chữ ký PNG/JPEG/WebP dựng bằng byte trong test, tệp đổi đuôi, 0 byte, đúng 5 MB/vượt 1 byte, ảnh hỏng); image-base64.management.spec.ts cho trạng thái của data-model.md `ImageEncoding` (bị từ chối hoặc chọn nhiều tệp vẫn giữ kết quả `ready` trước đó). Phụ thuộc: T002.
- [X] T019 [US5] Triển khai frontend/src/app/features/image-base64/services/image-encoding.ts (research R7; data-model.md `ImageEncoding.mime` lấy theo chữ ký, `ImageEncoding.base64`, `ImageEncoding.dataUrl`) và image-base64.management.ts. Phụ thuộc: T018.
- [X] T020 [US5] Triển khai trang image-base64-page.component.ts/html/scss: `app-file-drop-zone` theo contracts, định dạng và giới hạn hiển thị trước khi chọn, xem trước, MIME, dung lượng, hai `app-copy-code` (Base64, Data URL) trong vùng cuộn riêng, `app-error-message` cho lý do từ chối. Thêm route; chuyển `image-base64` sang Ready. Phụ thuộc: T017, T019.
- [X] T021 [US5] Thêm kịch bản vào frontend/scripts/utilities-browser.mjs: tạo PNG/JPEG/WebP và tệp sai định dạng trong .cache/standalone-utilities/, chọn qua input file, giải mã Data URL và so SHA-256 với tệp gốc, sao chép từng chuỗi, kiểm tra sentinel network (US5/AC1–AC4). Phụ thuộc: T020.

## Phase 8: US6 (P2) — Sinh địa chỉ mẫu `/tools/address-generator`

Kết quả nghiệm thu: US6/AC1–AC4, SC-006.

- [X] T022 [P] [US6] Viết test trước code: frontend/src/app/features/address-generator/services/address-generator.spec.ts cho `generateAddresses` với `random` giả, theo dòng US6 của quickstart; số lượng sai (`0`, `2.5`, `101`, trống) và hợp lệ (`007`, có dấu cách) theo data-model.md `AddressBatch.count`; random giả trả trùng để kiểm tra vòng sinh lại. Phụ thuộc: T002.
- [X] T023 [US6] Triển khai frontend/src/app/features/address-generator/services/address-generator.ts theo research R8; data-model.md `AddressBatch.kind`, `AddressBatch.addresses`. Phụ thuộc: T022.
- [X] T024 [US6] Triển khai trang address-generator-page.component.ts/html/scss: chọn loại và số lượng, mỗi địa chỉ một dòng trong `app-copy-code`; số lượng sai thì giữ lô cũ (FR-14-G01). Thêm route; chuyển `address-generator` sang Ready. Thêm kịch bản sao chép toàn bộ 100 dòng vào frontend/scripts/utilities-browser.mjs. Phụ thuộc: T023.

## Phase 9: US7 (P2) — BMI `/tools/bmi`

Kết quả nghiệm thu: US7/AC1–AC3, SC-007.

- [X] T025 [P] [US7] Viết test trước code: frontend/src/app/features/bmi/services/bmi.spec.ts cho `bmi` theo dòng US7 của quickstart và Edge Cases BMI (giá trị cực nhỏ/lớn, chỉ một ô có giá trị); data-model.md `BmiInput.weight`, `BmiInput.height`. Phụ thuộc: T002.
- [X] T026 [US7] Triển khai frontend/src/app/features/bmi/services/bmi.ts và trang bmi-page.component.ts/html/scss: đơn vị cạnh ô, chỉ báo lỗi ô đã chạm tới (Edge Cases BMI). Thêm route; chuyển `bmi` sang Ready. Phụ thuộc: T025.

## Phase 10: Tích hợp và nghiệm thu

- [X] T027 Chốt kỳ vọng 14 ready/3 unavailable: frontend/src/app/core/catalog/catalog-search.spec.ts (14 route khớp contracts; `reminders`, `notes`, `telegram-daily` vẫn Unavailable, FR-17-T01); frontend/scripts/tools-browser.mjs và browser-smoke.mjs đổi từ 7 sang 14 liên kết, từ 10 sang 3 popup, header search ra 14 (SC-008). Phụ thuộc: T026.
- [X] T028 Chạy `npm run build` (budget 1.1/1.5 MB, mỗi công cụ một lazy chunk), `npm test -- --watch=false`, `test:utilities:browser`, `test:tools:browser`, `test:browser`, `test:svg:browser` (hồi quy drop zone); ghi PASS/FAIL, exit code, phiên bản Chrome và máy vào specs/004-standalone-utilities/validation.md. Phụ thuộc: T027.
- [ ] T029 Kiểm tra thủ công theo cột "Thủ công" của quickstart: Tab qua từng trang, 360px, tab nền 30 s, máy ngủ qua giờ reo 3 lần (US1/AC6), kéo thả ảnh, clipboard bị chặn, tên múi giờ epoch. Ghi vào validation.md. Mục chưa chạy ghi NOT RUN và giữ task mở. Phụ thuộc: T028.
- [X] T030 Cập nhật README.md, frontend/README.md (số mục, 7 route, lệnh `test:utilities:browser`) và Status trong spec.md/plan.md theo kết quả thật. Không cần T029 PASS mới ghi tài liệu, nhưng không tuyên bố đã nghiệm thu đủ khi còn NOT RUN. Phụ thuộc: T028.

## Dependencies & strategy

T001 → T002 → các story → T027 → T028 → (T029, T030).

Trong một story: test → engine → trang → kịch bản browser. Các story không phụ thuộc nhau. Chỉ T020 phụ thuộc thêm T017 (drop zone dùng chung).

Song song ([P]): sau T002, các task test (T003, T007, T011, T014, T018, T022, T025) và engine tương ứng có thể chạy song song vì nằm ở các thư mục feature khác nhau. Không làm song song các task trang và kịch bản browser vì cùng sửa app.routes.ts, tool-catalog.ts, catalog-search.spec.ts và utilities-browser.mjs.

```text
Sau T002, song song:  T003 (stopwatch)  T007 (calculator)  T011 (epoch)  T014 (date)
                      T018 (image)      T022 (address)     T025 (bmi)    T017 (drop zone)
Sau đó tuần tự:       T005 → T009 → T013 → T016 → T020 → T024 → T026
```

MVP: Phase 1–3 (US1). Bàn giao tăng dần theo thứ tự P1 (US1–US4) rồi P2 (US5–US7); mỗi phase kết thúc khi công cụ chạy từ URL riêng và đạt AC của story. Trong thời gian giữa chừng, tools-browser.mjs/browser-smoke.mjs sẽ fail vì đếm sai số mục cho tới T027; đó là trạng thái đã biết, không phải hồi quy.

Tổng 30 tasks: setup 1, foundation 1, US1 4, US2 4, US3 3, US4 3, US5 5, US6 3, US7 2, tích hợp 4.
