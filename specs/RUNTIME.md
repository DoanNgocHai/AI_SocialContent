> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../docs/P1_LOCAL.md) và [giới hạn](../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

# Runtime và cấu hình dev
## Cấu trúc
```text
apps/web             Next.js/React, UI client + mock adapter
apps/api             NestJS, modules theo domain
apps/worker          BullMQ dispatcher/processor
apps/render-worker   FFmpeg + ffprobe
apps/ai-worker       Python optional từ P4/P5
packages/ui
packages/contracts   schema/DTO + fixtures; không chứa ORM entity
packages/database    Prisma và migration
packages/ai-gateway, model-router, skill-engine, workflow-engine
packages/video-engine, connectors, publishing, analytics, storage, nextai-adapter
tests/ui, tests/backend, tests/integration
```
## Environment template (Dev2 tạo tại P1)
| Biến | Local mặc định/ý nghĩa |
|---|---|
| NODE_ENV | development |
| WEB_PORT / API_PORT | 3000 / 4000 |
| DATABASE_URL | postgres local, giá trị secret từ .env riêng |
| REDIS_URL | redis local |
| APP_BASE_URL / API_BASE_URL | localhost ports |
| SESSION_SECRET / ENCRYPTION_KEY | bắt buộc tạo ngẫu nhiên; không dùng mẫu production |
| STORAGE_DRIVER / STORAGE_PATH | local / volume dev |
| EXTERNAL_MODE | simulation |
| AI_COST_POLICY | FREE_ONLY |
| PUBLISH_LIVE_ENABLED | false |
| DEFAULT_TIMEZONE | Asia/Ho_Chi_Minh |
| FFMPEG_PATH / FFPROBE_PATH | binary trong render image |
| WORKER_CONCURRENCY | 1 ban đầu |
## Compose thiết kế đích
postgres (volume DB, health), redis (volume nếu cấu hình), api (depends health), worker (API/DB/Redis), web (API), render-worker (P4). Không expose DB/Redis ra Internet. API health và readiness tách riêng; liveness không gọi external. Credentials qua env/secret store; .env ignored; .env.example không có secret thật. Dùng Docker networks nội bộ, bridge khi test.
Lệnh mục tiêu P1: pnpm install --frozen-lockfile; pnpm lint; pnpm typecheck; pnpm test; pnpm build; docker compose up -d; pnpm test:e2e. Chưa có manifest ứng dụng, đã có Compose hạ tầng local; Dev2 tạo và ghi cụ thể phiên bản đã kiểm thử. Không dùng latest tag cho production. 

## Bản v3 · Có thể chuẩn bị hạ tầng local

Từ thư mục gốc, sao chép .env.example sang .env nếu chưa có. Tự đặt POSTGRES_PASSWORD riêng cho dev và DATABASE_URL tương ứng với 127.0.0.1, PG_PORT và database đã chọn. Mã hóa URL đúng cho mật khẩu có ký tự đặc biệt. Tạo secret ngẫu nhiên riêng khi triển khai app. Không commit .env.

```bash
docker compose config --quiet
docker compose up -d --wait postgres redis
docker compose ps
docker compose down
```

Compose chỉ cấp PostgreSQL và Redis trên loopback máy phát triển một người. Không dùng cấu hình này cho host dùng chung. Các app web, API và worker chưa có Dockerfile. Khi chạy trong container đổi hostname DB/Redis thành tên service. Không chạy bootstrap.sql trên DB đã có bảng. Không chạy guards.sql hai lần. Đưa các ràng buộc ngoài Prisma vào migration được review trước khi triển khai.
