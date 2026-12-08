# Quickstart & kiểm tra: Các tiện ích độc lập

Không cần backend hay CSDL. Chạy từ `frontend/`.

```powershell
npm ci
npm start                                   # http://localhost:4200/tools/<id>
npm run build
npm test -- --watch=false                   # toàn bộ unit
npm test -- --watch=false --include "src/app/features/calculator/**/*.spec.ts"   # một công cụ
```

Browser suite (Chrome cài sẵn, chạy trên bản production):

```powershell
npm run build; npm run serve:dist          # terminal 1, :14200
npm run test:utilities:browser             # terminal 2 — MỚI, output .cache/standalone-utilities/
npm run test:tools:browser                 # hồi quy feature003 với kỳ vọng 14/3
```

## Ma trận kiểm tra

Kỳ vọng cụ thể của từng dòng nằm ở AC/SC tương ứng trong [spec.md](spec.md).

| Phạm vi | Unit (engine) | Browser script | Thủ công |
|---|---|---|---|
| US1 FR-04 | elapsed 10/5/3 s với đồng hồ giả, nextTrigger qua ngày/trùng phút/DST, alarmCheck 60 s | reo + Dừng chuông, âm thanh bị chặn (autoplay policy), cảnh báo rời trang, popup không mất trạng thái | tab nền 30 s; máy ngủ qua giờ reo (AC6, 3 lần) |
| US2 FR-15 | 4 biểu thức SC-002, mọi loại lỗi, không có `eval` (grep) | nhập bằng bàn phím và nút | — |
| US3 FR-12 | 1700000000 / 1700000000000 / 0 / -1 / biên ±8.64e15 / chuỗi sai | — | tên múi giờ hiển thị |
| US4 FR-16 | 3 ví dụ SRS, đảo chiều, 29/02, năm 1900/2000, biên 0001/9999 | — | — |
| US5 FR-13 | chữ ký PNG/JPEG/WebP, đổi đuôi, quá 5 MB, nhiều tệp | chọn PNG → giải mã Data URL so SHA-256 với tệp gốc; copy | kéo thả; clipboard bị chặn |
| US6 FR-14 | 100 MAC/IPv6 với random giả: không trùng, bit LAA/unicast, trong 2001:db8::/32, RFC 5952 | sao chép toàn bộ | — |
| US7 FR-05 | 65/170 → 22,5; 0/âm/chữ; dấu phẩy | — | — |
| FR-COM-04 | — | theo dõi network khi nhập giá trị sentinel ở 7 trang: không có request chứa sentinel | console/log |
| FR-COM-06/07 | catalog: 14 ready, 3 unavailable, route khớp | 17 mục, 14 link, 3 popup; mở từng route bằng click và Tab/Enter, reload; header search ra 14 | Tab qua từng trang, 360px không tràn ngang |

Sau khi chạy, ghi kết quả thật (PASS/FAIL/NOT RUN, phiên bản Chrome, máy) vào `validation.md`.
