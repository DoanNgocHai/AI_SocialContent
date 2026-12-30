> Historical team process. See [current project workflow](../AGENTS.md) and [handoff](../docs/project/HANDOFF.md).

# Quyền sở hữu
| Phạm vi | Chủ sở hữu | Review |
|---|---|---|
| apps/web, packages/ui, tests/ui | Dev1 | Dev2 |
| apps/api, workers, packages nghiệp vụ, migrations, tests/backend | Dev2 | Dev1 |
| packages/contracts, specs API và schema | Dev2 | Dev1 + Tech Lead |
| root pnpm/Turbo/config/lockfile, compose, CI | Dev2 | Dev1 |
| docs kiến trúc, quyết định, task registry, tests/integration, reports | Tech Lead | 2 Dev |
| reference HTML, 11 coding skills | Tech Lead | 2 Dev |
| team/dev-01/* | Dev1 | Dev2 khi bàn giao |
| team/dev-02/* | Dev2 | Dev1 khi bàn giao |
| team/tech-lead/* | Tech Lead | Người duyệt dự án |

Các đường dẫn chưa tồn tại là kiến trúc đích. Không tạo thư mục giả để báo đã xong. Các ngoại lệ phải có PR được chủ sở hữu duyệt. Dev2 quản lý migration một luồng; Dev1 không chạy sửa migration production. Dev2 chia nhỏ backend thành vertical slice; nếu Dev1 rảnh, Tech Lead có thể chuyển một task backend độc lập bằng PR sửa registry và quyền sở hữu **trước khi** bắt đầu. Không đổi owner task đang chạy mà chưa bàn giao. AI Tech Lead không phải thành viên có quyền độc lập.
