# Kiến trúc NextSocial AI

## 30/12/2026 · Biên tập bằng hai CLI

SequenceEditor → Gateway.editorial → StudioRun và Redis → host Windows → CLI → EditorialStatus → BoardRevision. PostgreSQL quản lý quyền, phiên bản và trạng thái. Redis giữ dữ liệu tạm 24 giờ. Host local kiểm tra quyền và phiên bản trước, sau từng bước. Web ghi kết quả bằng API lưu bản phân cảnh hiện có. CLI chạy ngoài container theo phiên tài khoản trên máy. Không đưa thông tin đăng nhập CLI vào Docker. [Chi tiết](../project/EDITORIAL_WORKFLOW.md).

NextSocial dùng pnpm + Turborepo, Next.js, một API NestJS theo module và một tiến trình BullMQ worker. PostgreSQL lưu dữ liệu nghiệp vụ. Redis phục vụ hàng đợi. Docker Compose nối các dịch vụ trong môi trường local.

## Video Studio và quản lý AI · 29/12/2026

| Thư mục trong apps/web/features | Trách nhiệm |
|---|---|
| management | Điều hướng workspace, vận hành, chiến dịch, liên kết, phân phối |
| ai | Cấu hình nhà cung cấp và Playground |
| studio | FilmEditor, StudioAI, thư viện video và CSS của Studio |
| studio/board | Bảng kịch bản, trợ lý, kiểm tra nội dung và lưu revision |
| studio/sequence | Trình biên tập dài, duyệt ảnh và điều phối hàng đợi ảnh |
| studio/flow | Giao tiếp dịch vụ Google Flow local và quy trình bản 60 giây |
| studio/media | Chuẩn hóa tài nguyên trên trình duyệt và dữ liệu mẫu |

### Các đường xử lý hiện tại

- Định tuyến nội dung qua management → studio. Phần studio không nhập ngược management. AI và studio dùng chung contracts và HTTP client. Web không đọc trực tiếp database.
- Bản linh hoạt đi từ [trình biên tập](../../apps/web/features/studio/sequence/sequence-editor.tsx) đến [thư viện duyệt](../../apps/web/features/studio/sequence/sequence-gallery.tsx). [Hàng đợi ảnh](../../apps/web/features/studio/sequence/image-queue.ts) kiểm tra dịch vụ local, gọi adapter, chuẩn hóa JPEG rồi lưu ảnh và revision qua API. [Boards](../../apps/api/src/modules/ai/boards.ts) kiểm tra ảnh theo workspace và bài. PostgreSQL giữ BoardImage và BoardRevision. Trình duyệt điều phối từng lượt, đóng tab sẽ ngắt hàng đợi.
- Bản 60 giây đi từ FilmEditor → Planner → PostgreSQL → API video hoặc scheduler → BullMQ → renderFilm. Worker đọc bản đã duyệt và kiểm quyền. Phải bổ sung hợp đồng riêng cho timeline dài trước khi đi vào luồng này.
- Tắt dịch vụ Flow vẫn có thể soạn và chia nhanh, dùng lại ảnh đã lưu hoặc xuất JSON. Không tự đổi sang nhà cung cấp tính phí.

## Source đang chạy

| Vị trí | Trách nhiệm |
|---|---|
| `apps/api/src/index.ts` và `app.module.ts` | Khởi động server, nối các module, CORS và throttling |
| `apps/api/src/infrastructure` | Cấu hình runtime, Prisma, Redis và đóng kết nối |
| `apps/api/src/http` | Request ID, log HTTP và chuẩn lỗi |
| `apps/api/src/modules/auth` | Đăng nhập, cookie, session và kiểm tra Origin cho mutation |
| `apps/api/src/modules/workspaces` | Danh sách workspace và quyền membership |
| `apps/api/src/modules/catalog` | CRUD thương hiệu, nhóm, tài khoản mô phỏng và kênh |
| `apps/api/src/modules/planner` | Bản sửa, duyệt và lịch đa kênh |
| `apps/api/src/modules/video` | Xếp hàng dựng video và kiểm quyền tải MP4, caption |
| `apps/worker/src/jobs/render-video.ts` | FFmpeg dựng thẻ chữ theo revision, ffprobe xác minh tệp |
| `apps/api/src/modules/health` | Liveness và readiness |
| `apps/web/app` | Route, layout và liên kết điều hướng |
| `apps/web/features` | Thành phần nghiệp vụ workspace, catalog và readiness |
| `apps/web/lib` | HTTP client và cấu hình địa chỉ API |
| `apps/worker/src/jobs` | Kiểm dữ liệu job và quyền ở thời điểm xử lý |
| `packages/contracts` | DTO, schema và kiểu dữ liệu trao đổi |
| `packages/database` | Prisma, migration, kết nối và truy vấn membership dùng chung |

## Luồng đang chạy

```mermaid
flowchart LR
  Web["Next.js"] --> API["NestJS"]
  API --> Auth["Session và membership"]
  API --> Catalog["Catalog service"]
  Auth --> DB["PostgreSQL"]
  Catalog --> Repo["Catalog repository"]
  Repo --> DB
  Worker["BullMQ worker"] --> Redis
  Worker --> AuthDB["Truy vấn quyền qua database"]
  AuthDB --> DB
```

Controller đọc HTTP và chuyển dữ liệu đã xác thực cho service. Catalog service kiểm quyền workspace, điều phối retry, giao dịch idempotency và audit. Repository thực hiện truy vấn và ghi dữ liệu theo workspace. PostgreSQL dùng khóa ngoại ghép để chặn liên kết chéo tenant và gắn kênh với provider khác.

Web gọi API qua các DTO dùng chung. Điều hướng và lựa chọn UI không cấp quyền. Worker xử lý job kiểm quyền và dựng video. [Scheduler](../../apps/worker/src/jobs/scheduler.ts) nhận lịch đến hạn từ PostgreSQL, kiểm tra quyền và giữ tác vụ trong lúc chuẩn bị tệp. Người dùng tải và xác nhận đăng thủ công.

[Facebook](../../apps/api/src/modules/facebook/facebook.module.ts) lưu FacebookPage, [YouTube và TikTok](../../apps/api/src/modules/social/social.module.ts) lưu SocialAccount. Khi liên kết, hệ thống tạo hoặc tìm Channel theo workspace, nền tảng và ID ngoài. Connection thuộc danh mục mô phỏng. Module social đọc chung [trạng thái liên kết](CHANNEL_LINKS.md) cho Planner và Vận hành, đồng bộ hồ sơ và ngắt theo phiên bản.

[Video Studio](../../apps/web/features/studio/film-editor.tsx) chuẩn hóa ảnh và giọng trong trình duyệt. [Planner](../../apps/api/src/modules/planner/story.repository.ts) lưu nguồn và khóa cảnh theo phiên bản trong một giao dịch. API xuất tay qua BullMQ và scheduler đến hạn dùng chung [renderFilm](../../apps/worker/src/jobs/render-film.ts). Job chỉ tham chiếu bản đã duyệt. Worker đọc nguồn từ PostgreSQL, kiểm tra quyền, lưu từng clip và ghép tệp. Xem [quy trình và thời hạn lưu](../VIDEO_ENGINE.md).

[AI Gateway](../../apps/api/src/modules/ai/ai.module.ts) là module trong API NestJS. Redis giới hạn lượt và chống gửi lặp. Hai runtime suy luận CPU riêng trên mạng nội bộ chỉ nạp trọng số và tạo đầu ra. Không có quyền truy cập PostgreSQL, token OAuth hoặc thông tin đăng nhập workspace. Web nhận nháp, người dùng sửa và lưu qua Planner. Worker FFmpeg tiếp tục chỉ dựng phiên bản đã duyệt. Xem [cấu hình](../AI_GATEWAY.md).

## Định hướng ban đầu để tham chiếu

- **P2-02:** Đặt adapter giả Facebook, TikTok và YouTube sau interface của module kết nối. Module giữ quyền, capability, kết quả consent và trạng thái kết nối. API dùng simulation.
- **P2-03 và P2-04:** Tách đồng bộ và lịch đăng khi có mã thực thi. Ghi outbox cùng dữ liệu nghiệp vụ trong một giao dịch. Worker nhận ID, kiểm tenant, quyền, trạng thái và lease. Delivery UNKNOWN cần đối soát.
- **P3 và P4:** Thêm gateway AI và xử lý video khi use case tương ứng sẵn sàng. Tách FFmpeg worker khi cần quản lý tài nguyên độc lập. Giữ adapter NextAI tùy chọn.
- Tạo package dùng chung khi có nhiều tiến trình cần cùng hợp đồng hoặc logic. Mỗi nghiệp vụ mới bắt đầu trong module sở hữu luồng đó.

Xem [quyết định kiến trúc](DECISIONS.md), [quy chuẩn](CODING_STANDARDS.md), [tiến độ](../project/PROGRESS.md) và [hợp đồng danh mục](../../specs/P2_CATALOG.md).
