---
name: speckit-auto
description: Chạy tự động trọn chuỗi Spec Kit (specify → clarify → plan → tasks → implement → converge) cho một yêu cầu, tự rà soát và duyệt từng bước, không dừng hỏi người dùng giữa các bước. Dùng khi người dùng gõ /speckit-auto <mô tả tính năng>.
argument-hint: <mô tả tính năng>
---

# Spec Kit tự động

Yêu cầu tính năng: $ARGUMENTS

Nếu yêu cầu trống, hỏi người dùng mô tả tính năng rồi dừng.

## Chuỗi bước

Chạy lần lượt, mỗi bước đọc `.agents/skills/<tên>/SKILL.md` và làm theo đúng hướng dẫn trong đó:

1. `speckit-specify` với mô tả tính năng ở trên
2. `speckit-clarify`
3. `speckit-plan`
4. `speckit-tasks`
5. `speckit-implement`
6. `speckit-converge`

Không dừng chờ người dùng giữa các bước.

## Rà soát sau mỗi bước

Trước khi sang bước sau, tự rà soát kết quả theo `.specify/memory/constitution.md`, `docs/SRS-Personal-Toolbox.md` (mã FR, ví dụ nghiệm thu), `docs/CODING-PRINCIPLES.md` và `AGENTS.md`. Sai thì sửa ngay rồi rà lại, đạt mới đi tiếp.

## Chỗ skill yêu cầu hỏi người dùng

Tự quyết bằng phương án hợp lý nhất, đúng phạm vi yêu cầu, và ghi giả định vào spec hoặc plan. Với câu hỏi checklist của `speckit-implement`: chỉ tiếp tục khi mục chưa đạt không ảnh hưởng hành vi; nếu có, quay lại sửa spec/plan trước.

## Chỉ dừng lại hỏi người dùng khi

- Yêu cầu xung đột với constitution hoặc SRS.
- Phải chọn email so với username, hoặc thông báo trong web so với FCM (AGENTS.md cấm tự chọn).
- Build hoặc kiểm thử vẫn lỗi sau 2 lần sửa.

## Báo cáo cuối

- Các giả định đã chọn và nằm ở file nào.
- Kết quả build/kiểm thử thật (lệnh và kết quả), những kiểm thử chưa chạy. Không tạo kết quả giả.
- Các kiểm tra thủ công người dùng còn phải làm (bàn phím, trạng thái rỗng/đang tải/lỗi) và ghi vào `validation.md`.
