---
name: nextsocial-testing
description: Dùng trong NextSocial AI khi cần xây kiểm thử hoặc nghiệm thu giai đoạn.
---

# nextsocial-testing

Đọc [tài liệu liên quan](../../../docs/engineering/TESTING.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Ánh xạ tiêu chí sang fixture và kết quả mong đợi.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Chạy ca thành công, lỗi, lặp lại và ghi lệnh chính xác.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Báo cáo tách mock và thật theo docs/PHASE_REPORT.md. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
