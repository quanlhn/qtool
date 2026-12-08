# Implementation Plan: Các tiện ích độc lập (FR-04, FR-05, FR-12–FR-16)

**Branch**: `main` (không tạo/chuyển nhánh; setup-plan trả `BRANCH=004-standalone-utilities` theo tên thư mục feature) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)
**Input**: `specs/004-standalone-utilities/spec.md`. Quy tắc nghiệp vụ, giá trị biên và ví dụ nghiệm thu nằm trong spec (mã FR-xx-… và US/AC); plan chỉ ghi phần cần đổi và cách kiểm tra.
**Status**: Đã triển khai theo [tasks.md](tasks.md); kết quả ở [validation.md](validation.md).

## Summary

Bảy trang frontend-only mới, mỗi trang tải theo route trong `app-tool-page`. Catalog chuyển7 mục sang `Ready`, nên sidebar, trang chủ và ô tìm header tự cập nhật từ cùng nguồn (FR-COM-07). Logic tính toán đặt trong hàm thuần có unit test; trang chỉ giữ trạng thái bằng signal. Không có backend, API, OpenAPI, lưu trữ hay package mới. FR-17 giữ là popup (FR-17-T01).

## Technical Context

**Language/Version**: TypeScript 5.9 strict, Angular 21.2 standalone/OnPush (theo `frontend/package.json`).
**Primary Dependencies**: Nebular 17 và CDK 21.0.0 hiện có. Không thêm package; số thập phân, ngày lịch, MIME và IPv6 dùng mã thuần ([research.md](research.md)).
**Storage**: Không. Mọi trạng thái nằm trong RAM của trang (spec, Assumptions).
**Testing**: Vitest/jsdom hiện có cho engine và management. Chrome CDP qua script browser mới cho luồng native (âm thanh, clipboard, chọn tệp, sidebar). Kiểm tra thủ công cho bàn phím, 360px, máy ngủ.
**Target Platform**: Trình duyệt hiện đại; Chrome desktop để nghiệm thu.
**Project Type**: Angular web frontend trong monorepo; `backend/` không đổi.
**Performance Goals**: Tính toán tức thì; báo thức reo trong1 giây sau giờ đặt khi trang mở (SC-001).
**Constraints**: Không gửi dữ liệu nhập ra network/URL/log (FR-COM-04); không `eval`/`Function` (FR-15-K05); mỗi công cụ một lazy chunk, shell không import code công cụ.
**Scale/Scope**: 7 route mới, 14 mục hoạt động/3 popup.

## Constitution Check

Gate trước Phase 0: PASS. Gate sau Phase 1: PASS (thiết kế, chưa phải kết quả chạy).

| Nguyên tắc | Áp dụng |
|---|---|
| I — URL/danh mục chung | 7 URL trong FR-COM-07; chỉ đổi `tool-catalog.ts` + route, sidebar/home/search đọc chung. |
| II — Cục bộ | Không HTTP; ảnh đọc bằng FileReader trên thiết bị; kiểm tra network bằng dữ liệu sentinel. |
| III — Quyền sở hữu | Không có dữ liệu tài khoản. Không áp dụng. |
| IV — Bàn phím | Ô nhập có nhãn/lỗi gắn trường; chọn tệp bằng nút ngoài kéo thả; máy tính nhập bằng bàn phím; kiểm tra thủ công. |
| V — Nghiệm thu | Mọi ví dụ SRS là unit test của engine; luồng native trong script mới; ghi NOT RUN nếu thiếu. |
| VI — FR/SRS | Spec và SRS đã đồng bộ; task và test dẫn mã FR-xx-…. |

Không có ngoại lệ, không cần Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/004-standalone-utilities/
  spec.md, checklists/requirements.md
  plan.md, research.md, data-model.md, quickstart.md
  contracts/utilities.md
```

### Source Code — phần cần đổi

```text
frontend/src/app/
  app.routes.ts                    # +7 lazy routes; stopwatch-alarm dùng lại canDeactivate canLeave() như svg-editor
  core/catalog/tool-catalog.ts     # gán route cho 7 mục, mô tả một dòng + từ khóa
  core/catalog/catalog-search.spec.ts  # 14 ready, FR-02/03/17 vẫn unavailable
  shared/file-drop-zone.component.ts   # MỚI: tách từ svg-import-zone (accept/multiple/nhãn); svg-import-zone bọc lại, giữ API
  features/
    stopwatch-alarm/  page + stopwatch-alarm.management.ts + services/{stopwatch,alarm-schedule,alarm-sound}.ts
    bmi/              page + services/bmi.ts
    epoch/            page + services/epoch.ts
    image-base64/     page + image-base64.management.ts + services/image-encoding.ts
    address-generator/ page + services/address-generator.ts
    calculator/       page + services/{expression-parser,decimal}.ts
    date-calculator/  page + services/civil-date.ts
  layout/app-layout.component.html # không đổi mã: sidebar render theo catalog; chỉ kiểm tra lại
frontend/scripts/
  tools-browser.mjs, browser-smoke.mjs  # đổi kỳ vọng 7→14 liên kết, 10→3 popup, header search 14
  utilities-browser.mjs                 # MỚI: npm run test:utilities:browser, output .cache/standalone-utilities/
frontend/package.json              # thêm script test:utilities:browser
README.md, frontend/README.md      # số mục, route mới, lệnh test mới
```

Mỗi `services/*.ts` là hàm thuần có `*.spec.ts` cạnh bên. Management chỉ tạo khi trang có vòng đời (timer, đọc tệp); BMI, epoch, sinh địa chỉ, máy tính và tính ngày dùng `computed` trực tiếp trong page. Tái sử dụng: `app-tool-page`, `app-copy-code` (Base64, Data URL, danh sách địa chỉ, theo FR-COM-05), `ConfirmationService` (cảnh báo rời trang FR-04-W06), mẫu lỗi trường `aria-invalid` + `aria-describedby` + `role="alert"` của regex tester, `app-error-message` cho lỗi đọc tệp.

**Structure Decision**: Controller (page) → management (nếu có vòng đời) → service thuần, đúng `docs/CODING-PRINCIPLES.md` §4/§7 trừ tầng service-core HTTP vì không có API.

## Phase 0 — Research

[research.md](research.md): 9 quyết định kỹ thuật R1–R9 (đồng hồ đơn điệu, phát hiện bỏ lỡ, âm thanh không cần asset, số thập phân, ngày lịch không dùng Date, epoch BigInt, nhận dạng MIME, IPv6 rút gọn, tách drop zone). Không còn NEEDS CLARIFICATION.

## Phase 1 — Design & Contracts

- [data-model.md](data-model.md): trạng thái và chuyển trạng thái của các thực thể trong spec.
- [contracts/utilities.md](contracts/utilities.md): route/catalog và chữ ký hàm thuần của từng engine (đầu vào, kết quả, loại lỗi).
- [quickstart.md](quickstart.md): lệnh chạy và ma trận kiểm tra AC/SC → loại test.

### Trình tự để bước tasks phân rã

1. Engine thuần + unit test theo ví dụ SRS (mỗi công cụ độc lập, làm song song được).
2. Trang + route. Chỉ chuyển mục catalog sang `Ready` khi trang của nó đã chạy được.
3. Tách `file-drop-zone`; chạy lại test của svg-import-zone để chống hồi quy.
4. Sửa kỳ vọng của `tools-browser.mjs`/`browser-smoke.mjs`; viết `utilities-browser.mjs`.
5. Build, unit, browser suite, kiểm tra thủ công; ghi `validation.md` và cập nhật README.

Không có `.specify/extensions.yml`, nên không có hook trước/sau plan.
