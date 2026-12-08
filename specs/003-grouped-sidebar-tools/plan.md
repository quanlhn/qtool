# Implementation Plan: Sidebar đầy đủ và bộ công cụ SVG, HTML/CSS, entity, regex

**Branch**: `main` (Git thực tế; không tạo/chuyển nhánh) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)
**Input**: `specs/003-grouped-sidebar-tools/spec.md`; bổ sung trực tiếp: ô tìm chức năng bên phải header chung.
**Feature context**: setup-plan trả `BRANCH=003-grouped-sidebar-tools` từ feature directory, không phải tên nhánh Git.
**Status**: Đã triển khai mã, tạo tasks.md và kiểm chứng tự động; xem [validation.md](validation.md) cho kết quả thực tế và các gate manual/hardware còn mở. Các phần mô tả cấu trúc bên dưới là thiết kế đầu vào, tên file thực tế được ghi trong README/source.

## Summary

Triển khai FR-01-N01–N07, FR-06-E01–E03 và FR-07–FR-11 trong một feature frontend-only. Sidebar17 mục/4 nhóm có7 trang hoạt động và10 nút mở popup; không tạo route giả. Ô tìm chức năng đặt bên phải header trên mọi trang, tìm7 mục hoạt động, không điều hướng khi gõ. Home giữ danh mục nhóm và bỏ ô tìm trùng; lọc cục bộ SVG/entity độc lập.

Năm trang mới tải theo route. Editor đọc đúng nguồn cục bộ theo ID, làm việc trên bản sao detached, chỉ chỉnh thuộc tính đã chọn, kiểm tra an toàn trước PNG preview/xuất/lưu ID mới. Thư viện giữ snapshot metadata/PNG và không được cấp original-reader. Regex tester chạy trong dedicated Worker có deadline1000ms, terminate khi hủy/quá hạn và loại kết quả cũ. Mẫu UI/entity/regex là dữ liệu versioned đóng gói với tính năng.

## Technical Context

**Language/Version**: TypeScript5.9.3 strict, Angular21.2.0 standalone/OnPush; Node22.12+ nhánh22 hoặc24, npm10+ theo package.json.
**Primary Dependencies**: Nebular17.0.0, CDK21.0.0, RxJS7.8.2, DOMPurify3.5.1, css-tree3.2.1 hiện có. Không dự kiến thêm runtime/dev package. NbDialogModule/NbDialogService cùng CDK focus trap dùng cho popup; NbInput/NbButton/NbCard và app-tool-page/app-error-message tái sử dụng.
**Storage**: IndexedDB v1 bốn stores hiện có; không schema upgrade. Thêm editor-only readSource port đọc metadata+original theo ID, giữ original-reader ngoài grid/library management. Nháp/editor history/tester/search chỉ trong RAM của phiên, không localStorage/URL/log. Dữ liệu mẫu theo phiên bản website.
**Testing**: Vitest/jsdom/fake-indexeddb hiện có; Chrome CDP với profile riêng và browser-test providers, fault seam riêng. Kiểm tra thủ công chuột/bàn phím/clipboard/download/360px; protocol500 SVG giữ từ002. Unit không thay native worker/PNG/clipboard evidence.
**Target Platform**: Browser hiện đại trên localhost/HTTPS; Chrome desktop cho nghiệm thu; không SSR/PWA. Worker hoặc clipboard không có phải báo khả năng tương ứng, không fallback regex vào main thread.
**Project Type**: Angular web frontend trong monorepo; backend/PostgreSQL/OpenAPI không đổi.
**Performance Goals**: Regex execution deadline1000ms tính từ Chạy; thông báo quá hạn≤2s, UI còn tương tác; danh mục17 nhẹ. SVG500 vẫn theo SRS: median5 lượt mở≤2s/lọc≤200ms trên4 lõi/8GB, original reads0 khi restore/filter. Các gate hardware chưa đạt của002 không được đóng bằng số tham khảo.
**Constraints**: Không payload/network/telemetry; không raw SVG vào DOM ứng dụng; không chạy user HTML/JS; không eager feature/worker từ shell. Input/output typed, computed/pure formatting, enum string tường minh, URL ổn định, bảo toàn source bytes và ý nghĩa thuộc tính chưa chỉnh.
**Scale/Scope**:17 mục,7 routes hoạt động,10 placeholders;9 biến thể UI, ít nhất16 entities,4 regex presets,1 tài liệu SVG đang chỉnh/lần,1 regex run hiện hành. Không tài khoản/cloud/Telegram/editor vẽ tự do; không tự thêm giới hạn số match hoặc truncate kết quả thành công.

## Constitution Check

Gate trước research: PASS ở mức thiết kế dự kiến. Gate sau Phase1: PASS thiết kế theo bảng; không đồng nghĩa đã đạt nghiệm thu runtime.

| Nguyên tắc | Thiết kế và bằng chứng cần có |
|---|---|
| I — URL/danh mục chung | Một catalog17, route union chỉ ready; sidebar/home/header search cùng metadata; URL bảng spec, reload/404 và chunk checks. Placeholder là button không có URL, không vi phạm yêu cầu URL cho trang hoạt động. |
| II — Local-first | Source đọc cục bộ, bản mới chỉ commit local; regex worker cùng origin; draft/search RAM. Network/URL/console watcher với dữ liệu sentinel. |
| III — Quyền sở hữu | Không dữ liệu tài khoản/API; không auth bootstrap, userId hoặc backend changes. |
| IV — Chuột/bàn phím | Kiểm tra riêng click và Tab/Enter; popup trap/restore focus; search label, header360px; chọn tệp ngoài drag/drop, copy manual fallback. |
| V — Nghiệm thu thực tế | testing.md truy vết toàn30 AC và8 SC; unit + native + manual +500 protocol, ghi NOT RUN nếu thiếu. Không lấy74 tests của002 làm kết quả003. |
| VI — FR/SRS | spec/SRS đã đồng bộ chuột+bàn phím và FR-01-N07 search header; task sau phải dẫn FR và AC. Không tự quyết email/username hoặc FCM/web. |
| SVG integrity/safety | Immutable source, property-scoped patch, gate trước preview/export/save, atomic ID mới; CSS !important/use-reference/missing/corrupt/race corpus. |
| Stack/layout | app-tool-page, error/theme chung; Nebular dialogs/shared copy block; không HTTP service-core giả cho local workflow. |

Không cần ngoại lệ hiến chương. Các gate manual/performance002 còn mở được theo dõi như phụ thuộc chất lượng, không cản việc lập thiết kế003; không suy diễn ngoại lệ triển khai trước đó thành bằng chứng đạt chúng.

## Project Structure

### Documentation (this feature)

~~~text
specs/003-grouped-sidebar-tools/
  spec.md
  checklists/requirements.md
  plan.md
  research.md
  data-model.md
  contracts/navigation.md
  contracts/svg-editor.md
  contracts/content-tools.md
  contracts/regex-worker.md
  testing.md
  quickstart.md
~~~

tasks.md chỉ được tạo ở bước speckit-tasks. Không sinh mã ứng dụng ở bước plan.

### Source Code (repository root)

Cấu trúc dưới là đích triển khai, file mới chưa có:

~~~text
frontend/src/app/
  app.config.ts                         # root dialog providers, Router giữ lazy
  app.routes.ts                         # 5 routes, editor guard, titles, wildcard cuối
  core/catalog/
    tool-catalog.ts                     # ToolAvailability + ready/unavailable union17
    catalog-search.ts                  # reuse normalize Vietnamese
    catalog-search.management.ts       # transient query/results/panel
  layout/
    app-layout.component.ts/.html      # grouped nav, header search phải
    header-tool-search.component.ts    # label/input/list links, clear/close
    unavailable-tool-dialog.component.ts
  shared/
    tool-page.component.ts             # reuse
    error-message.component.ts         # reuse
    copy-code.component.ts             # text, copy promise/status/manual select
    confirmation-dialog.component.ts  # reusable leave/replace
  features/
    home/home.component.ts             # grouped ready cards, bỏ input tìm riêng
    svg-library/
      components/svg-grid.component.ts # edit action + giữ remove/viewport
      storage/svg-storage.tokens.ts    # editor source token riêng
      storage/svg-indexeddb.repository.ts # readSource snapshot, không schema đổi
      services/svg-safety.service.ts   # reuse profile v1, không nới policy
      services/svg-thumbnail.service.ts # reuse raster options cho editor
      services/svg-raster.service.ts    # PNG result chung; wrapper thumbnail vẫn128
    svg-editor/
      svg-editor-page.component.ts/.html/.scss
      svg-editor.management.ts
      models/svg-editor.models.ts
      services/svg-document.service.ts
      services/svg-editor-preview.service.ts
      guards/svg-unsaved-changes.guard.ts
      components/svg-element-list.component.ts
      components/svg-properties.component.ts
    html-css-samples/
      html-css-samples-page.component.ts
      data/ui-samples.ts
      components/ui-sample-preview.component.ts
    html-entities/
      html-entities-page.component.ts
      data/html-entities.ts
    regex-library/
      regex-library-page.component.ts
    regex-tester/
      regex-tester-page.component.ts
      regex-tester.management.ts
      services/regex-runner.service.ts
      workers/regex.worker.ts
      models/regex-worker.models.ts
      components/regex-results.component.ts
    regex-shared/
      data/regex-presets.ts             # lazy shared library+tester
      regex-draft.store.ts             # root provider nhưng lazy import/type boundary
frontend/
  tsconfig.worker.json                # WebWorker lib tách DOM app
  angular.json                        # webWorkerTsConfig build + test config phù hợp
  scripts/browser-smoke.mjs            # header/menu expectations thay home search cũ
  scripts/svg-library-browser.mjs      # giữ002 suite + editor read boundary
  scripts/tools-browser.mjs           # mới: US1–US6 native, clipboard/worker/download
  scripts/serve-dist.mjs              # hashed JS cache cho worker offline, HTML revalidate
  src/testing/                        # mở rộng entry seam hiện có, không production
~~~

Test đặt cạnh module tương ứng (*.spec.ts), giữ spec002 và harness không mất corpus/expectations cũ còn hợp lệ. Layout hiện chỉ có .ts/.html, styles chung trong src/styles.scss; thêm CSS ở layout/shared khi cần, không giả định đã có app-layout.component.scss.

**Structure Decision**: Controller→management→local service/port. Catalog/search/dialog không import SVG/regex feature code. Editor import trực tiếp typed services/models/storage hiện có từ svg-library, không import library page/management để tránh side effects. Bundler có thể tách shared lazy chunks; chỉ editor được cung cấp nguồn reader. Raster helper trả PNG result độc lập, SvgThumbnailService.create vẫn wrapper128/model002. Tái sử dụng services không bắt buộc di chuyển cả feature002 hoặc thêm framework.

## Phase 0 — Research

[research.md](research.md) chốt thiết kế trên code/lockfile hiện có và nguồn chính thức. Hai nhánh nghiên cứu read-only theo skill đã rà SVG/CSS/source port và worker/header flow. Không có quyết định nghiệp vụ còn bỏ ngỏ; vị trí search từ user đã ghi vào spec/SRS thay vì chỉ tồn tại trong plan.

## Phase 1 — Design & Contracts

- [data-model.md](data-model.md): canonical typed fields, discriminated unions, lifecycle states, validation và quan hệ source/revision/run.
- [navigation.md](contracts/navigation.md): routes/catalog17, menu popup, header search, click/keyboard, responsive/dirty guards.
- [svg-editor.md](contracts/svg-editor.md): source reader atomic readonly/missing/corrupt, property mutation, CSS cascade/use exclusion, raster generation, save pipeline/dirty handling.
- [content-tools.md](contracts/content-tools.md):9 mẫu từ cùng markup/CSS, text-only entities, copy fallback và4 preset handoff.
- [regex-worker.md](contracts/regex-worker.md): message grammar/runId, timeout main-owned, flags/execution/Unicode empty match, results/captures, cancellation and error classification.
- [testing.md](testing.md), [quickstart.md](quickstart.md): ma trận30 AC, unit/native/manual, cách chạy từ checkout mới và phân biệt script có sẵn/dự kiến.

### Trình tự triển khai để bước tasks phân rã

1. Tests catalog/header/menu trước code; model trạng thái17 và dialog/root search, sửa smoke expectations. Các routes chưa tồn tại phải còn unavailable cho tới khi page thực sự có.
2. Tests nguồn missing/corrupt, immutable SVG/property patch/CSS/use/undo/save trước editor. Hoàn thiện editor + card edit action, lazy route/guard; regression library500 không eager originals.
3. Content schemas + shared copy UI; triển khai9 UI variants và16 entities, preview/export/copy correctness. Có thể độc lập editor sau shared shell.
4. Tests worker engine/protocol/lifecycle trước tester; sau tester hoạt động mới nối4 presets/Thử ngay/draft replace. Atomic sample handoff không gây confirm kép.
5. Đăng ký trạng thái ready đúng các pages có thật; full build/unit/native/manual, cập nhật README và validation theo build cuối. Benchmark lại nếu library/header layout ảnh hưởng viewport/thời gian, không tự đóng gate thiếu máy.

Đây là thứ tự thiết kế, không phải task list đã thực thi. Feature chỉ bàn giao sau đủ các gate thực tế; lỗi/NOT RUN phải được ghi rõ. Kiểm tra before/after plan: không có .specify/extensions.yml, không có hook phải chạy.

## Complexity Tracking

Không có vi phạm cần biện minh. Worker bắt buộc vì regex đồng bộ có thể không trả; editor-only reader và revision/run tokens cần cho source integrity/race. Không thêm API, DB schema, virtual-scroll framework, editor bên thứ ba hoặc dynamic user HTML execution.
