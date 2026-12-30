# Chạy nền tảng P1 trên máy phát triển

Từ thư mục chứa AGENTS.md dùng Node 24.24.0, pnpm 10.34.10, Docker Compose v2.40.3. Python 3.12 dùng để kiểm tài liệu. Xem [báo cáo](../reports/P1.md) trước khi chia nhánh. Cấu hình dành cho máy cá nhân, các port chỉ bind loopback.

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
node scripts/init-env.mjs
docker compose -p ns-p1-local config --quiet
docker compose -p ns-p1-local build api
docker compose -p ns-p1-local up -d --wait
pnpm test:e2e
docker compose -p ns-p1-local ps
```

Chỉ chạy init-env khi chưa có .env. Script dùng chế độ tạo mới độc quyền và khóa ngẫu nhiên, tách cổng khỏi các dịch vụ mặc định. Không đưa nội dung .env vào PR. Nếu tự cấu hình, giữ DATABASE_URL của host đồng bộ với POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB và PG_PORT. Với Compose hiện tại dùng mật khẩu ngẫu nhiên dạng hex để an toàn khi ghép URL. Thay đổi mật khẩu trong .env không đổi mật khẩu của volume cũ.

| Dịch vụ | Địa chỉ do script tạo |
|---|---|
| Web | http://localhost:33008/dashboard |
| API | http://localhost:44008/api/v1 |
| PostgreSQL | 127.0.0.1 cổng 55438 |
| Redis | 127.0.0.1 cổng 56388 |

Web gọi API từ server qua mạng nội bộ. Container dùng api:4000, postgres:5432, redis:6379. Lệnh build api tạo image dev dùng chung, sau đó API chạy prisma migrate deploy trước khi listen. Chạy lại deploy qua `docker compose -p ns-p1-local exec -T api pnpm migrate`. Thay migrate bằng `--filter @ns/database exec prisma migrate status` để kiểm trạng thái. Chỉ dùng packages/database/prisma/migrations với DB P1. Không nạp specs/bootstrap.sql hay guards.sql.

## Hợp đồng 0.3.1-p1.0 chờ duyệt

Xem [OpenAPI](../specs/openapi.json) và [fixture](../specs/fixtures/p1.json). Chỉ 7 operation dưới đây có server. Dùng cùng hostname localhost ở web và API. Trình duyệt cần credentials include, Origin trùng APP_BASE_URL và header X-NextSocial bằng 1 khi thay đổi session. Dữ liệu login gửi application/json. Chưa có đăng ký, màn hình đăng nhập hay user mặc định. Test tạo user ngẫu nhiên bằng Prisma trên DB dev và thực hiện đăng nhập thật ở local. Xem [luồng chạy được](../tests/integration/foundation.test.mjs).

| Đường dẫn sau /api/v1 | Hành vi |
|---|---|
| GET /health | Liveness của API, không gọi DB |
| GET /ready | Kiểm PostgreSQL và Redis, 503 khi degraded. Kiểm worker riêng qua Compose và job thử |
| POST /session | email, password → userId và workspaceIds, cookie HttpOnly SameSite Strict 8 giờ, Secure khi HTTPS |
| GET /session | Kiểm digest, hạn, thu hồi và đọc membership hiện tại |
| DELETE /session | Thu hồi phiên, xóa cookie, trả 204 |
| GET /workspaces | Chỉ membership của actor, tối đa 20, cursor theo workspaceId tăng dần |
| GET /workspaces/{workspaceId} | Trả id, name, role hoặc 403 |

API tạo requestId, trả X-Request-Id. Lỗi có code, message, requestId, retryable. Chỉ log method, status và requestId ở lớp HTTP. Không đưa mật khẩu, cookie, email hay URL chứa tham số vào log. Phân biệt sessionId nội bộ và cookie bí mật. Chỉ producer nội bộ được ghi queue. Job owner-check chỉ kiểm quyền, không tạo tác dụng bên ngoài.

## Kiểm tra bổ sung

- Python trong venv riêng cài openapi-spec-validator==0.9.0 và jsonschema==4.26.0. Chạy `python scripts/check_pack.py`, `python scripts/check_contracts.py`, `python scripts/team_status.py`.
- Test tích hợp tạo thêm dữ liệu tổng hợp. Dùng DB tạm, tránh chạy nhiều lượt đăng nhập liên tiếp vì giới hạn 10 lần mỗi phút theo IP. Không dùng DB chia sẻ.
- Chỉ trong cụm test cô lập, đặt COMPOSE_PROJECT_NAME bằng ns-p1-local hoặc ns-p1-ci, chạy `node scripts/check-restart.mjs`. Script chủ động ngắt Redis, PostgreSQL, API rồi restart cả cụm. Chạy lại pnpm test:e2e.
- Kiểm Chrome tùy chọn với playwright-core 1.56.1 ở thư mục công cụ ngoài repo, đặt NODE_PATH tới node_modules của công cụ, chạy `node scripts/check-dashboard.mjs`. Không cần tải browser khi máy đã có Chrome.
- Dừng bằng `docker compose -p ns-p1-local stop`. Giữ volume và .env. Không dùng down -v. Phục hồi DB bằng pg_dump -Fc và pg_restore --exit-on-error sang database mới, đối chiếu dữ liệu rồi mới cân nhắc đổi kết nối. Dừng worker trước khi đổi DB. Không tự đảo migration trên dữ liệu đang dùng.
## Kiểm thử Phase 1 sau bàn giao ngày 25/12/2026

Web có trang /dashboard và /workspaces. Trang workspace đăng nhập bằng session API, đọc danh sách phân trang và kiểm quyền khi mở chi tiết. Compose dùng API_BASE_URL của file môi trường làm PUBLIC_API_BASE_URL cho trình duyệt, còn web server gọi API qua tên service. Dùng cùng hostname cho web và API để trình duyệt gửi cookie đúng ngữ cảnh. Chỉ cấu hình origin API tin cậy. Phase 1 chưa có màn hình tự tạo tài khoản hoặc workspace.

`node scripts/check-dashboard.mjs` cần Chrome và playwright-core qua NODE_PATH. Script tạo tài khoản và hai workspace tổng hợp trong DB thử rồi dọn đúng các bản ghi đó. Dùng DB local dành riêng cho kiểm thử. Với cụm riêng, truyền file môi trường qua `node --env-file=<file> scripts/check-dashboard.mjs`. Script ngắt dịch vụ nhận file môi trường ở đối số đầu, ví dụ `node scripts/check-restart.mjs .local/p1-takeover/.env` với COMPOSE_PROJECT_NAME là ns-p1-takeover.
## Tạo tài khoản Owner local

Sau khi đã build contracts và database, chạy lệnh dưới đây từ gốc NextSocial. Mặc định script dùng .env khi không truyền đường dẫn. Dùng file môi trường của đúng cụm web và PostgreSQL.

```sh
node scripts/create-local-owner.mjs .local/p1-takeover/.env
```

Script tạo `owner@nextsocial.test` và workspace `NextSocial Local`, lưu mật khẩu ngẫu nhiên trong `.local/owner-login.txt` và chỉ cho phép kết nối loopback. Git bỏ qua thư mục .local. Script từ chối chạy khi email hoặc file thông tin đăng nhập đã tồn tại để bảo toàn tài khoản và mật khẩu hiện có. Với database mới trong cùng thư mục, giữ thông tin đăng nhập cũ ở nơi riêng trước khi dùng lại script.
