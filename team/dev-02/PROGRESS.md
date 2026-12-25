# DEV 2 — Backend & AI Infrastructure — Tiến độ

| Ngày | Task | Trạng thái | Commit/PR | Lệnh/test và kết quả | Chặn |
|---|---|---|---|---|---|
| 2026-12-25 | P1-C | IN_PROGRESS | `feature/dev-02/P1-C` từ `f8e309e`, phản hồi review `ac6b64d`, runtime ứng viên `f91ba34` | OpenAPI `0.3.1-p1.1`, fixture, DTO và test phiên hết hạn. Xem kết quả bên dưới. | Dev 1 review lại, người phụ trách tích hợp duyệt và PR vào `develop`. |

## Kiểm chứng P1-C

Windows, Python 3.12, Node 24.24.0, pnpm 10.34.10, Docker Engine 29.1.3, Compose 2.40.3. Dữ liệu tổng hợp, `FREE_ONLY`, `simulation`. Build nền từ checkout sạch `f91ba34`, sau đó áp dụng thay đổi P1-C vào checkout kiểm chứng để chạy test và build image. Cụm `ns-p1-c-review` dùng cổng loopback và volume riêng.

| Lệnh hoặc phép thử | Kết quả |
|---|---|
| `python scripts/team_status.py --role dev-02 --all` với `PYTHONUTF8=1` | PASS, 80 task, 0 DONE. P1-01-BE đến P1-04-BE chờ phụ thuộc. |
| `python scripts/check_pack.py`, `python scripts/check_contracts.py` | PASS, OpenAPI 3.1, fixture và 5 graph sai bị từ chối. 25 phản hồi P1 hợp lệ, 8 phản hồi sai bị từ chối. |
| `git clone --no-local`, `pnpm install --frozen-lockfile --offline`, `pnpm build` | PASS trên checkout sạch `f91ba34`, build 6/6, Git sạch sau build. |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | PASS trên ứng viên có thay đổi P1-C, typecheck 8/8, DTO 7/7. |
| `pnpm migrate`, `pnpm --filter @ns/database exec prisma migrate status` | PASS trên PostgreSQL mới, áp dụng `202612240001_foundation`, schema up to date. |
| `docker compose config --quiet`, `docker compose build api`, `docker compose up -d --wait` | PASS với project `ns-p1-c-review` và image riêng có DTO đã sửa. Build Linux 6/6, 5 dịch vụ healthy. |
| `pnpm test:e2e` trước và sau restart | PASS 3/3 mỗi lần. API và worker từ chối workspace khác. Worker từ chối ANALYST và job trễ sau logout. |
| `node --test tests/backend/p1-session-runtime.mjs` | PASS 1/1 trên HTTP cục bộ. Kiểm tên cookie, Path, HttpOnly, SameSite và thời hạn. Đặt hết hạn cho bản ghi tổng hợp rồi xác nhận GET và DELETE trả 401/UNAUTHORIZED. |
| Bản sao của `node scripts/check-restart.mjs` trong checkout kiểm chứng | PASS. Bản sao chỉ đổi tên project được phép. Dừng riêng Redis và PostgreSQL trả 503, liveness giữ 200. Dừng API làm web offline. Dữ liệu còn sau restart. |
| Probe Node với API và web cục bộ | PASS. JSON hỏng trả 400/BAD_REQUEST. Khi giới hạn login, API trả 429/RATE_LIMIT và retryable. Dashboard hiện degraded với 503 hợp lệ, offline với proxy 503 dạng text hoặc timeout. Quét log API/worker/web theo giá trị cấu hình thử và dấu hiệu cookie/mật khẩu, không phát hiện khớp. |
| GitHub Actions | Chưa chạy. Repo nguồn chưa có remote. |
## 25/12/2026 · Kiểm chứng ứng viên tích hợp

`dacb676` được đưa vào ứng viên `aaf4c63` sau khi áp dụng ghi chú review `ac6b64d`, trên baseline `f91ba34`. `python scripts/check_pack.py`, `python scripts/check_contracts.py`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (7/7) và `pnpm build` đều đạt. Compose project `ns-p1-takeover` dựng từ ứng viên có 5/5 dịch vụ healthy. `node --env-file=.local/p1-takeover/.env --test tests/integration/foundation.test.mjs tests/backend/p1-session-runtime.mjs --test-concurrency=1` đạt 4/4. P1-C vẫn IN_PROGRESS, chờ review độc lập và merge. GitHub Actions chưa chạy.
