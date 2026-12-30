# P2-C · Hợp đồng quản lý đa kênh

Phiên bản ứng viên `0.3.2-p2.0`. [OpenAPI](openapi.json), [fixture](fixtures/p2-catalog.json) và [DTO](../packages/contracts/src/channels.ts) dùng chung cho FE và BE. P2 tiếp tục Standalone First, FREE_ONLY và chỉ chạy simulation. Tài liệu mô tả hợp đồng để tích hợp, các route P2 chưa được phục vụ bởi API P1.

## Danh mục

Mọi route bắt đầu bằng `/api/v1/workspaces/{workspaceId}`. Danh sách trả tối đa 20 dòng theo ID tăng dần, cursor loại trừ. POST tạo bản ghi trả 201, PATCH và DELETE trả 200, DELETE trả `{"deleted":true}`. PATCH từ chối payload rỗng. Tên hiển thị soạn trong giới hạn 120 ký tự. Các trường ngoài whitelist như workspaceId, credentials, scopes và capabilities do client tự gửi bị từ chối.

| Route | Định danh và liên kết |
|---|---|
| /brands | Tên hiển thị. Không xóa khi còn kênh tham chiếu |
| /groups | Một nhóm có từ 0 đến 100 kênh. Cập nhật channelIds thay cả tập trong giao dịch. Không nhận ID trùng hoặc khác tenant |
| /connections | Tên hiển thị và provider. Provider cố định từ lúc tạo. Scope, trạng thái và khả năng do adapter mô phỏng quyết định. Không có secret hoặc URL consent thật trong DTO |
| /channels | Platform và externalId cố định, duy nhất theo workspace. Brand, connection tùy chọn. Connection cùng tenant và cùng provider. ACTIVE và PAUSED thể hiện trạng thái kênh |

## Quyền, lỗi và chạy lại

- Dùng session và membership từ Phase 1. Owner và Admin quản trị danh mục. Quyền của vai trò còn lại trên kênh cần ChannelGrant còn hiệu lực. List chỉ trả tài nguyên người gọi được phép thấy. Với quyền chưa có hành vi cụ thể, mặc định từ chối theo [RBAC](RBAC.md).
- Mọi mutation danh mục yêu cầu Origin, X-NextSocial bằng 1 và Idempotency-Key. Scope lưu khóa theo workspace, actor, method và route đích. Khóa trùng cùng payload đã chuẩn hóa trả nguyên status và body đã ghi. Khóa trùng với nội dung khác trả 409. Kiểm lại quyền trước khi trả kết quả đã ghi. Ghi thay đổi và kết quả idempotency trong cùng giao dịch.
- Dùng 401 khi không có phiên, 403 khi không có quyền workspace hoặc mutation không hợp lệ, 404 khi resource đích nằm ngoài phạm vi tìm kiếm đã được cấp quyền, 409 khi trùng định danh hoặc xóa đối tượng đang được tham chiếu, 422 khi payload hoặc liên kết đầu vào không hợp lệ. Body lỗi theo Error P1 và không phản hồi chi tiết tenant khác.
- Dùng khóa ngoại ghép workspaceId với ID của Brand, Channel, Connection, ChannelGroup và Membership. Quan hệ Channel và Connection cần khớp provider. Audit ghi actor, resource, action và thời gian. Queue không mang bí mật và worker kiểm lại trạng thái kênh, tenant, quyền cùng capability khi xử lý.

## Connector, đồng bộ và lịch

- P2-02 dùng adapter giả Facebook, TikTok, YouTube. Các tình huống consent thành công, hết hạn và từ chối chỉ chạy trên dữ liệu mô phỏng. Route OAuth thật vẫn dành cho giai đoạn có quyền tương ứng.
- P2-03 đồng bộ giả trả 202 và runId. Kênh PAUSED chặn chạy mới. Cùng định danh phía nền tảng được cập nhật theo quy tắc idempotent trong workspace.
- P2-04 chạy delivery và outbox với revision đã duyệt từ fixture. P4 cung cấp luồng tạo revision thật. UNIQUE theo workspace, channel và slot. UNKNOWN cần đối soát riêng và không tự gửi lại. Fixture delivery luôn có mode simulation.

## Thứ tự thực hiện local

1. Chốt wire shape và fixtures P2-C. Đối chiếu [quyền](RBAC.md) và [tiêu chí](ACCEPTANCE.md).
2. P2-01-BE bổ sung migration danh mục và CRUD tenant-safe. P2-01-FE dùng fixture để dựng danh sách và form, sau đó đối chiếu API.
3. P2-02 đến P2-04 bổ sung connector giả, đồng bộ, rồi scheduler. Mỗi bước có test riêng.
## Phần đã chạy local ngày 25/12/2026

CRUD bốn danh mục đã chạy trên API và giao diện. Đăng nhập, chọn workspace rồi mở Quản lý kênh. [Migration danh mục](../packages/database/prisma/migrations/202612250001_catalog/migration.sql) đã chạy cả trên DB P1 đang dùng và DB trống riêng. [Kiểm thử HTTP](../tests/integration/catalog.test.mjs) bao phủ replay đồng thời, audit, quyền, liên kết và các thao tác tạo, sửa, xóa.

P2-01 chỉ tạo metadata tài khoản mô phỏng ở trạng thái PENDING. P2-02 sẽ cung cấp consent, scope và capability từ adapter giả. Đồng bộ và publish vẫn thuộc các ticket sau.

## P2-02 · Mô phỏng cấp quyền

POST /api/v1/workspaces/{workspaceId}/connections/{id}/simulate-consent nhận một trường outcome. Quyền Owner/Admin và yêu cầu replay như mutation danh mục. Kết quả HTTP 200 theo DTO SimulatedConnection. Ba provider mô phỏng dùng cùng ma trận quyền.

| outcome | status | scopes |
|---|---|---|
| success | CONNECTED | channels:read, videos:publish |
| expired | EXPIRED | rỗng |
| denied | DISCONNECTED | rỗng |

Có thể cấp lại quyền từ EXPIRED hoặc DISCONNECTED. Capability của kênh liên kết được tính lại khi đọc.
