---
name: nextsocial-architecture
description: Dùng trong NextSocial AI khi cần thiết kế ranh giới module hoặc adapter.
---

# nextsocial-architecture

Đọc [tài liệu liên quan](../../../docs/engineering/ARCHITECTURE.md) và [quy tắc dự án](../../../AGENTS.md). Xác định ID việc trong danh mục TASKS.md của vai trò.

1. Vẽ đường đi của một lệnh từ API đến worker và xác định chủ sở hữu dữ liệu.
2. Triển khai thay đổi nhỏ nhất đáp ứng tiêu chí của việc đang làm. Dùng dữ liệu thử cô lập.
3. Kiểm tra dependency ngược và lỗi khi adapter ngoài bị tắt.
4. Cập nhật PROGRESS.md và HANDOFF.md của vai trò hiện tại trong team/ với lệnh, kết quả và rủi ro chưa kiểm tra.

## Đầu ra

Sơ đồ phụ thuộc, quyết định và test T11. Nếu thiếu điều kiện chạy, ghi rõ phần bị chặn.
