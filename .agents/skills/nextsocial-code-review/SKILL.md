---
name: nextsocial-code-review
description: Dùng trong NextSocial AI khi cần rà soát thay đổi trước nghiệm thu.
---

# nextsocial-code-review

Đọc [tài liệu liên quan](../../../docs/engineering/CODING_STANDARDS.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Đọc diff và truy ngược tác động tới tenant, ngân sách, quyền đăng và dữ liệu.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Kiểm tra khả năng tái hiện mỗi lỗi và các test còn thiếu.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Danh sách phát hiện theo mức độ, tệp, vị trí, tác động và cách xác minh. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
