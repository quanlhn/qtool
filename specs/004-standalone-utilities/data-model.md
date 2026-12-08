# Data Model: Các tiện ích độc lập

Thực thể và quy tắc hợp lệ theo [spec.md](spec.md) (Key Entities, FR-xx-…). Tất cả chỉ nằm trong RAM của trang; không có lưu trữ hay API. Enum dùng giá trị chuỗi tường minh.

| Thực thể | Trường chính | Trạng thái / chuyển trạng thái | Nguồn quy tắc |
|---|---|---|---|
| `StopwatchState` | `status`, `accumulatedMs`, `segmentStart?` (mốc đơn điệu) | `idle` →Bắt đầu→ `running` ⇄ (Tạm dừng/Tiếp tục) `paused`; Đặt lại → `idle` | FR-04-W01 |
| `AlarmState` | `hour`, `minute`, `triggerAt` (epoch ms), `status`, `audio: 'unknown'\|'ready'\|'blocked'` | `off` →Bật→ `armed` →đến giờ→ `ringing` →Dừng chuông→ `off`; `armed` →trễ >60 s→ `missed` →Đóng→ `off`; `armed` →Tắt→ `off` | FR-04-W02–W05 |
| `BmiInput` | `weight`, `height` (chuỗi nhập) → `FieldResult<number>` | Có kết quả khi cả hai ô hợp lệ; lỗi theo từng ô | FR-05-B01–B03 |
| `EpochQuery` | `raw`, `mode: 'auto'\|'seconds'\|'milliseconds'`, `interpretations[]` (đơn vị, ISO, giờ địa phương, múi giờ) | Chọn đơn vị ghi đè suy đoán | FR-12-P01–P05 |
| `ImageEncoding` | `fileName`, `mime`, `size`, `base64`, `dataUrl` | `empty` → `reading` → `ready` / `rejected(reason)`; bị từ chối thì giữ kết quả `ready` trước đó | FR-13-I01–I05 |
| `AddressBatch` | `kind: 'mac'\|'ipv6'`, `count`, `addresses[]` | Số lượng sai thì không thay lô cũ | FR-14-G01–G04 |
| `CalcExpression` | `text`, `result?`, `error?: 'divide-by-zero'\|'missing-paren'\|'extra-paren'\|'incomplete'\|'invalid-token'` | Sửa văn bản thì xóa kết quả/lỗi cũ | FR-15-K01–K05 |
| `DateCalc` | `mode: 'difference'\|'shift'`, `start`, `end` / `base`, `offset`, `inclusive`, kết quả hoặc lỗi theo trường | — | FR-16-D01–D05 |

`FieldResult<T> = {ok:true; value:T} | {ok:false; error:string}`: kiểu chung để page gắn lỗi vào đúng trường.
