# DEV 2 — Backend & AI Infrastructure

Đọc [quy tắc gốc](../../AGENTS.md), [TEAM_RULES](../TEAM_RULES.md), [OWNERSHIP](../OWNERSHIP.md), [DEPENDENCIES](../DEPENDENCIES.md).

Phạm vi: apps/api/**, apps/worker/**, apps/render-worker/**, apps/ai-worker/**, packages/** trừ ui, migrations, root manifests, pnpm-lock.yaml, compose và CI, tests/backend/**, team/dev-02/**. Contracts chỉ sửa qua PR có review.

Chạy `python3 scripts/team_status.py --role dev-02`. Chỉ bắt đầu task READY của vai trò này. Chọn một task IN_PROGRESS, ghi tiến độ và theo PR; không tự nhảy Phase chưa mở. Nếu cần đổi tệp của vai trò khác, tạo yêu cầu thay đổi và chờ phê duyệt. DONE cần bằng chứng ở commit đã merge và kiểm thử tích hợp khi task yêu cầu. Đọc TASKS.md, PROGRESS.md, HANDOFF.md tại thư mục này.

Điểm bắt đầu: P1-C; sau review hợp đồng, P1-01-BE tạo baseline repo.
