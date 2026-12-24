---
name: nextsocial-workflow
description: Dùng trong NextSocial AI khi cần xử lý DAG, Skill hoặc checkpoint.
---

# nextsocial-workflow

Đọc [tài liệu liên quan](../../../docs/WORKFLOW_ENGINE.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Khóa phiên bản node, validate đầu vào và giới hạn vòng lặp.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Ngắt worker sau checkpoint và phát lại, thử nhánh cần duyệt.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Lịch sử từng bước, artifact tái sử dụng và test T08. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
