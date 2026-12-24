# Kiến trúc đích

Một backend NestJS theo module. Dùng pnpm + Turborepo. Next.js + Tailwind + shadcn/ui tại apps/web. apps/api xử lý xác thực, phân quyền, lệnh và truy vấn. apps/worker xử lý BullMQ. apps/render-worker chạy FFmpeg. Thêm Python/FastAPI khi tác vụ AI thực sự cần. Docker Compose cho máy đầu tiên.

| Package | Sở hữu |
|---|---|
| contracts, database | Schema dữ liệu trao đổi, Prisma, migration PostgreSQL |
| ai-gateway, model-router | Định tuyến, giới hạn và nhật ký chi phí |
| workflow-engine, skill-engine | DAG, phiên bản, schema, checkpoint |
| video-engine, storage | Timeline, ffprobe, FFmpeg, object key, checksum |
| connectors, publishing | Quyền theo kênh, hàng chờ, đối soát |
| analytics, nextai-adapter | Thống kê theo nguồn, tích hợp NextAI tùy chọn |

## Luồng ghi

API kiểm tra membership rồi ghi thay đổi và outbox trong một giao dịch PostgreSQL. Dispatcher chuyển ID sang BullMQ. Worker đọc lại dữ liệu đúng tenant, giành lease, kiểm tra trạng thái và ghi kết quả trước khi xác nhận. Redis phục vụ hàng đợi, PostgreSQL lưu trạng thái bền vững. Phát tiến độ qua SSE hoặc WebSocket. Khi kết nối lại, tải ảnh chụp trạng thái từ API.

## Triển khai tăng dần

Bắt đầu bằng Compose với web, API, worker, PostgreSQL, Redis và volume phát triển. Lưu artifact qua StorageAdapter. Khi mở rộng, chuyển sang S3 tương thích và tách nhóm worker CPU/GPU theo loại job. Dùng URL tạm cho tệp riêng. Không đặt khóa nhà cung cấp trên máy khách. Tách lớp NextAIAdapter để mất kết nối NextAI vẫn chạy ở chế độ standalone.

## Ranh giới 2 Dev
Dev1 sở hữu web/UI và mock client. Dev2 sở hữu API, worker, database, packages/contracts và lockfile. Tech Lead quản lý gate, không phải process trong runtime. [Ownership](../../team/OWNERSHIP.md), [Integration](../../team/INTEGRATION_PLAN.md). Schema và API v2 là draft cần khóa qua contract gate.
