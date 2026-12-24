# AI Tech Lead — Điều phối và nghiệm thu

Đọc [quy tắc gốc](../../AGENTS.md), [TEAM_RULES](../TEAM_RULES.md), [OWNERSHIP](../OWNERSHIP.md), [DEPENDENCIES](../DEPENDENCIES.md).

Phạm vi: team/tech-lead/**, team/tasks.json, tài liệu chung, reports/**, tests/integration/**, scripts/check_pack.py và scripts/team_status.py. Không tự sửa tính năng ngoài phân công.

Chạy `python3 scripts/team_status.py --role tech-lead`. Chỉ bắt đầu task READY của vai trò này. Chọn một task IN_PROGRESS, ghi tiến độ và theo PR; không tự nhảy Phase chưa mở. Nếu cần đổi tệp của vai trò khác, tạo yêu cầu thay đổi và chờ phê duyệt. DONE cần bằng chứng ở commit đã merge và kiểm thử tích hợp khi task yêu cầu. Đọc TASKS.md, PROGRESS.md, HANDOFF.md tại thư mục này.

Điểm bắt đầu: Thống nhất người duyệt và branch protection, review P1-C cùng Dev1; sau khi đủ phụ thuộc nghiệm thu P1-G.
