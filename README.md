# NextSocial AI

Quản lý kênh, liên kết OAuth, lập chiến dịch, duyệt nội dung, đặt lịch và xuất MP4 kèm caption để đăng thủ công. Bản local giữ simulation và FREE_ONLY, chưa bật đăng thật.

**Tiếp tục dự án** · [Trạng thái và việc tiếp theo](docs/project/CURRENT.md) · [Hướng dẫn kiểm thử](docs/engineering/TESTING.md) · [Danh mục công việc](docs/project/TASKS.md)

Video Studio có hai luồng. Bản 60 giây đi tới MP4. Phân cảnh linh hoạt đi tới duyệt ảnh và xuất timeline JSON. Xem [kiến trúc](docs/engineering/ARCHITECTURE.md) trước khi nối hai luồng.

## Mã nguồn

| Đường dẫn | Nội dung |
|---|---|
| `apps/web/app` | Route và layout Next.js |
| `apps/web/features` | Màn hình và luồng workspace, danh mục, trạng thái hệ thống |
| `apps/web/features/studio` | Soạn kịch bản, phân cảnh linh hoạt, Google Flow, xử lý media |
| `apps/web/features/ai` | Nhà cung cấp AI và Playground |
| `apps/api/src/modules` | NestJS theo module, gồm AI, kênh, OAuth, kế hoạch và video |
| `apps/worker/src/jobs` | Xử lý job BullMQ |
| `packages/contracts` và `packages/database` | DTO dùng chung và Prisma/migrations |
| `tests` và `specs` | Kiểm thử và hợp đồng OpenAPI |

## Bắt đầu

- Xem [cách chạy và cấp tài khoản local](docs/P1_LOCAL.md).
- Đăng nhập tại [Workspace](https://localhost:44409/workspaces) nếu đang dùng cụm `ns-p1-takeover`.
- Đọc [kiến trúc](docs/engineering/ARCHITECTURE.md), [tiến độ](docs/project/PROGRESS.md) và [bàn giao](docs/project/HANDOFF.md) trước khi mở task mới.
- Tham chiếu [nghiệp vụ](docs/PRD.md), [đặc tả danh mục](specs/P2_CATALOG.md), [OpenAPI](specs/openapi.json) và [lộ trình](docs/project/ROADMAP.md).

Codex phụ trách toàn bộ dự án. [Tài liệu team](team/START_HERE.md) lưu bối cảnh và lịch sử quy trình hai Dev.
