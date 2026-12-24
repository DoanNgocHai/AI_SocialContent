# NextSocial AI · P1 local · 24/12/2026

Ứng viên nền tảng đã kiểm thử tại a03aae7. Bắt đầu từ [hướng dẫn local](docs/P1_LOCAL.md) và [báo cáo P1](reports/P1.md). Cần reviewer cho P1-C và baseline trước khi chia luồng. Phần starter bên dưới ghi bối cảnh trước triển khai.

# NextSocial AI · Dual Dev Codex Starter Kit v3.0
Xem [bản đồ đặc tả](specs/README.md) và [biên bản kiểm tra](reports/VALIDATION-v3.md). Giữ nguyên 80 ticket và trạng thái v2.0. Không ghi đè workspace đang làm việc.
Bộ tài liệu phát triển cho 2 Dev cùng Monorepo, Codex theo role và một phiên AI Tech Lead điều phối. Đây chưa phải mã nguồn ứng dụng production. Giữ prototype v2.1 nguyên bản trong reference.
## Bắt đầu
1. Đọc [team/START_HERE.md](team/START_HERE.md) và xác định vai trò.
2. Tạo repo chung, develop và clone/worktree riêng; quyền remote do chủ repo cấp.
3. Dev2 làm P1-C → P1-01-BE baseline; Dev1 review C và làm FE sau baseline; Lead theo dõi gate.
4. Chạy `python3 scripts/check_pack.py` kiểm tra bộ tài liệu; `python3 scripts/team_status.py` xem READY và blockers. Các script dùng Python stdlib, không cài dependency.
## Tài liệu
- [Bối cảnh](docs/project/PROJECT_CONTEXT.md), [Quyết định](docs/engineering/DECISIONS.md), [Kiến trúc](docs/engineering/ARCHITECTURE.md).
- [Nghiệp vụ](docs/PRD.md), [API](docs/API_SPEC.md), [Data](docs/DATABASE.md), [UI](docs/UI_UX.md).
- [AI](docs/AI_GATEWAY.md), [Workflow](docs/WORKFLOW_ENGINE.md), [Skill](docs/SKILL_ENGINE.md), [Video](docs/VIDEO_ENGINE.md).
- [Roadmap](docs/project/ROADMAP.md), [Tasks](docs/project/TASKS.md), [Testing](docs/engineering/TESTING.md), [Specs](specs/README.md), [Skills](docs/SKILLS.md).
- [Team rules](team/TEAM_RULES.md), [Ownership](team/OWNERSHIP.md), [Dependencies](team/DEPENDENCIES.md), [Integration](team/INTEGRATION_PLAN.md).
- [DEV 1](team/dev-01/AGENTS.md), [DEV 2](team/dev-02/AGENTS.md), [Tech Lead](team/tech-lead/AGENTS.md).
