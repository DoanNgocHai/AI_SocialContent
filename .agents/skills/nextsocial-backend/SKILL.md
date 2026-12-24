---
name: nextsocial-backend
description: Dùng trong NextSocial AI khi cần tạo API NestJS hoặc xử lý lệnh.
---

# nextsocial-backend

Đọc [tài liệu liên quan](../../../docs/API_SPEC.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Định nghĩa DTO, scope workspace, quyền và idempotency.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Chạy cùng lệnh hai lần và thử ID từ workspace khác.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Ví dụ request, response, mã lỗi và test T02. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
