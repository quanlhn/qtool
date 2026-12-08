# Contract: Route, catalog và engine của các tiện ích

Hành vi và giá trị biên theo [spec.md](../spec.md). Contract này chỉ chốt điểm nối giữa các phần.

## Route và catalog (FR-COM-07)

| Catalog id | FR | Route | Title | Guard |
|---|---|---|---|---|
| stopwatch-alarm | FR-04 | `/tools/stopwatch-alarm` | `Bấm giờ và báo thức \| Personal Toolbox` | `canDeactivate` → `canLeave()` |
| bmi | FR-05 | `/tools/bmi` | `BMI \| Personal Toolbox` | — |
| epoch | FR-12 | `/tools/epoch` | `Tra epoch \| Personal Toolbox` | — |
| image-base64 | FR-13 | `/tools/image-base64` | `Ảnh sang Base64 \| Personal Toolbox` | — |
| address-generator | FR-14 | `/tools/address-generator` | `Sinh địa chỉ mẫu \| Personal Toolbox` | — |
| calculator | FR-15 | `/tools/calculator` | `Máy tính \| Personal Toolbox` | — |
| date-calculator | FR-16 | `/tools/date-calculator` | `Tính ngày \| Personal Toolbox` | — |

- Id, tên, nhóm và thứ tự giữ nguyên như trong `tool-catalog.ts`; chỉ thêm `route`, mô tả một dòng và từ khóa.
- `reminders`, `notes`, `telegram-daily` vẫn `Unavailable`. Kết quả: 14 ready, 3 unavailable.
- Trang dùng `<app-tool-page [title]>` với tên giống catalog.

## Engine thuần (`features/<tool>/services/*.ts`)

Mọi hàm đều đồng bộ (trừ ảnh), không đụng DOM/network và trả lỗi dạng giá trị, không ném lỗi.

```ts
// FR-04
elapsedMs(state: StopwatchState, nowMono: number): number
nextTrigger(hour: number, minute: number, now: Date): Date          // giờ đã qua/trùng phút → ngày kế tiếp
alarmCheck(triggerAt: number, nowMs: number): 'wait' | 'ring' | 'missed'   // missed khi trễ > 60_000
// FR-05
bmi(weight: string, height: string): {weight?: string; height?: string; value?: string}  // value đã định dạng vi-VN
// FR-12
interpretEpoch(raw: string, mode: EpochMode, timeZone: string): {error?: string; options: EpochInterpretation[]}
// FR-13
encodeImage(file: File, maxBytes = 5 * 1024 * 1024): Promise<ImageEncoding | {rejected: string}>
// FR-14
generateAddresses(kind: 'mac' | 'ipv6', count: string, random?: (n: number) => Uint8Array): {error?: string; addresses?: string[]}
// FR-15
evaluate(text: string): {result: string} | {error: CalcError}
// FR-16
parseDmy(text: string): FieldResult<CivilDate>
daysBetween(start: CivilDate, end: CivilDate, inclusive: boolean): number
shiftDays(base: CivilDate, offset: string): FieldResult<CivilDate>
```

`random` và `now` được truyền vào để test có kết quả xác định.

## Giao diện chung

- Lỗi trường: `aria-invalid` + `aria-describedby` trỏ tới `<p role="alert">` ngay dưới ô (theo regex tester).
- Sao chép: `<app-copy-code [value] [label]>` (FR-COM-05).
- Chọn ảnh: `<app-file-drop-zone accept="image/png,image/jpeg,image/webp" [multiple]="false">` (dùng chung với SVG library).
- Rời trang: `ConfirmationService.ask(...)` + `beforeunload` khi đồng hồ chạy hoặc báo thức bật (như svg-editor).
