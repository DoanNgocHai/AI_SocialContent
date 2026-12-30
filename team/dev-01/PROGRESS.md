# DEV 1 — Frontend & Product — Tiến độ

| Ngày | Task | Trạng thái | Commit/PR | Lệnh/test và kết quả | Chặn |
|---|---|---|---|---|---|
| 25/12/2026 | Review chéo P1-C | Yêu cầu sửa contract và fixture | Nhánh review/dev-01/P1-C. Review f8e309e, đối chiếu baseline 896e3a3 và kiểm thử hiện có tại f91ba34 | `.venv/Scripts/python.exe scripts/check_contracts.py` PASS. Node 24.24.0 `--test tests/backend/contracts.test.mjs` 5/5 PASS. Kiểm tra hai Workspace hợp schema và trùng membership IDs. | Dev 2 cập nhật contract/fixture, Tech Lead điều phối review. |
| 25/12/2026 | P1-01-FE | WAITING_DEPENDENCY | develop tại 5760801 | `python scripts/team_status.py --role dev-01 --all` xác nhận; cả hai lệnh `git merge-base --is-ancestor <commit> develop` trả 1 với f8e309e và 896e3a3. | P1-C và P1-01-BE chờ merge và DONE evidence. |

## Phát hiện P1-C

1. **Cần sửa trước khi chốt hợp đồng.** `specs/openapi.json:155` và `:209` dùng `default` cho lỗi của POST/DELETE session. `scripts/check_contracts.py:52` kiểm tra fixture `ApiError` ở GET session 401, trong khi `specs/fixtures/p1.json:31` mang `FORBIDDEN`. Schema cho phép cả hai mã. Dev 2 cần mô tả và kiểm tra từng cặp HTTP status/code. POST 401 là thông tin đăng nhập sai, POST/DELETE 403 là Origin hoặc header mutation không hợp lệ, GET/DELETE 401 là thiếu phiên, hết hạn hoặc đã thu hồi, GET workspace 403 là thiếu quyền. Ghi rõ POST 422 cho dữ liệu sai và 429 khi bị giới hạn. Thêm fixture 401/403 riêng và test phiên hết hạn theo đồng hồ hoặc bản ghi test. Test tích hợp hiện có kiểm tra phiên sau logout.
2. **Cần sửa trước khi chốt hợp đồng.** `specs/openapi.json:175` và `:228` thiếu mô tả cookie phản hồi. Handler tại `apps/api/src/index.ts:117` và `:144` đặt rồi xóa `nextsocial_session` với Path `/api/v1`. Ghi rõ `HttpOnly`, `SameSite=Strict`, thời hạn 8 giờ và `Secure` khi HTTPS. Trình duyệt cùng hostname gọi API với `credentials: "include"`, tự gửi Origin và gửi `X-NextSocial: 1` khi mutation. Cookie Path chỉ khớp đường dẫn API nên luồng đọc session trực tiếp từ request trang Next.js cần một thiết kế đã thống nhất. Logout 204 không có body.
3. **Cần sửa trước khi chốt hợp đồng.** `specs/openapi.json:5157` chấp nhận `services.redis: "false"`, trong khi DTO `Health` tại `packages/contracts/src/index.ts` yêu cầu boolean. `GET /api/v1/ready` trả 200 với `ready`, hoặc 503 với `degraded` và cờ dịch vụ. Bổ sung fixture 503 và tình huống timeout/mất kết nối ở cấp mock transport. Dashboard hiện suy ra `offline` khi probe không có Health hợp lệ. Chốt bảng phân loại và thử cả 503 có JSON Health hợp lệ và 503 từ proxy có payload khác.
4. **Nên bổ sung trước UI workspace.** `specs/openapi.json:246` chưa mô tả cursor không rỗng, tối đa 128 ký tự và từng trang tối đa 20 mục như handler tại `apps/api/src/index.ts:159`. Fixture hiện chỉ có trang cuối. Thêm trang có `nextCursor`, danh sách rỗng và ví dụ detail 200 tại `specs/openapi.json:5047`. Giữ ID và role nhất quán giữa danh sách và chi tiết, đồng thời kiểm tra detail 403 chỉ trả Error.

Đã đối chiếu tĩnh nhánh ứng viên, chạy bộ kiểm tra contract và fixture. Chưa chạy lại Compose/E2E hay kiểm thử UI.
## 25/12/2026 · Tiếp quản và đối chiếu P1-C

Bản sửa Dev 2 `dacb676` đã có trên nhánh kiểm chứng `chore/lead/P1-integration-candidate` tại `aaf4c63`. Đối chiếu bốn nhận xét trong review `ac6b64d`. OpenAPI đã mô tả status/code, cookie và readiness theo từng kết quả. Fixture có dữ liệu phân trang và workspace. Kiểm tra hợp đồng đạt 25 phản hồi hợp lệ và từ chối 8 phản hồi sai. Ca phiên hết hạn đạt trên HTTP local. P1-01-FE tiếp tục WAITING_DEPENDENCY.
## Thực hiện Phase 1 local ngày 25/12/2026

| Ticket | Kết quả local |
|---|---|
| P1-01-FE | Build web, dashboard và điều hướng đến workspace. Tắt API hiển thị offline. |
| P1-02-FE | Ready/degraded/offline theo HTTP và JSON, skeleton và retry qua router.refresh. Kiểm 6 tổ hợp phản hồi, trong đó có 503 từ proxy và payload mâu thuẫn. |
| P1-03-FE | Login/logout, danh sách phân trang, chọn workspace, 401/403 và tải lại chi tiết. Khi chuyển workspace, hủy request và loại state chi tiết cũ. Chrome kiểm API thật, phản hồi cũ đến muộn và 403 mô phỏng. |
| P1-04-FE | Sidebar, design tokens, hộp điều hướng Ctrl+K, Escape trả focus. Chrome đạt 6 tổ hợp 390/768/1440px × sáng/tối. |

Lint, typecheck, test và build đạt. Đây là kết quả thực hiện local theo yêu cầu chủ dự án. Trạng thái chính thức theo merge được giữ riêng.
## P2-01-FE · Kết quả local

Đã có trang Quản lý kênh với danh mục kênh, thương hiệu, nhóm và tài khoản mô phỏng. Form tạo/sửa, xác nhận xóa, tìm trong danh sách đã tải, cursor và phản hồi lỗi API. Chrome tại 390 px đã chạy tạo bốn danh mục, liên kết, lọc, pause và xóa dữ liệu thử. Adapter consent mô phỏng là P2-02-FE.
