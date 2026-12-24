# DEV 1 — Frontend & Product

Đọc [quy tắc gốc](../../AGENTS.md), [TEAM_RULES](../TEAM_RULES.md), [OWNERSHIP](../OWNERSHIP.md), [DEPENDENCIES](../DEPENDENCIES.md).

Phạm vi: apps/web/**, packages/ui/**, tests/ui/**, team/dev-01/**. Mock UI thuộc apps/web; không sửa lockfile, contract, schema hoặc API.

Chạy `python3 scripts/team_status.py --role dev-01`. Chỉ bắt đầu task READY của vai trò này. Chọn một task IN_PROGRESS, ghi tiến độ và theo PR; không tự nhảy Phase chưa mở. Nếu cần đổi tệp của vai trò khác, tạo yêu cầu thay đổi và chờ phê duyệt. DONE cần bằng chứng ở commit đã merge và kiểm thử tích hợp khi task yêu cầu. Đọc TASKS.md, PROGRESS.md, HANDOFF.md tại thư mục này.

Điểm bắt đầu: P1-01-FE sau khi P1-C và P1-01-BE hoàn tất; trước đó review hợp đồng và chuẩn bị mock UI trong phạm vi riêng.
