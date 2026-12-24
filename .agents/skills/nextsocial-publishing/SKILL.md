---
name: nextsocial-publishing
description: Dùng trong NextSocial AI khi cần đồng bộ hoặc đăng đa kênh.
---

# nextsocial-publishing

Đọc [tài liệu liên quan](../../../docs/WORKFLOW_ENGINE.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Kiểm tra capability, slot, quyền và revision đã duyệt trước khi gửi.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Mô phỏng timeout sau khi gửi và đối soát, không phát lại đích thành công.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Bảng kết quả từng delivery và test T07, T12. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
