> Cập nhật P1 ngày 24/12/2026. Xem [runtime đã kiểm tra](../docs/P1_LOCAL.md) và [giới hạn](../reports/P1.md). Các mô tả chưa có ứng dụng bên dưới thuộc thời điểm phát hành starter v3.

# Hợp đồng API dự thảo

Gốc /api/v1/workspaces/{workspaceId}. Xác thực người dùng, xác minh membership và quyền trên tài nguyên. Lệnh tạo nhận Idempotency-Key. Nếu cùng khóa và payload, trả lại kết quả cũ. Payload khác trả 409. Lệnh nền trả 202 kèm runId. Phân trang bằng cursor.

| Phương thức và đường dẫn | Dữ liệu / kết quả |
|---|---|
| GET /channels | items gồm platform, status, capabilities, nextCursor |
| POST /campaigns | Tạo cấu hình, trả 201 và campaignId |
| POST /campaigns/{id}/plan | Tạo slot, trả runId |
| GET /runs/{id} | state, progress, errors, updatedAt |
| PATCH /revisions/{id}/scenes/{sceneId} | text, prompt, durationMs, If-Match, trả revisionId mới |
| POST /revisions/{id}/render | Dựng từ phiên bản bất biến |
| POST /revisions/{id}/approval | decision, reason, expectedVersion |
| POST /revisions/{id}/deliveries | targets gồm channelId, slotId, scheduledAt. Trả trạng thái từng đích |
| POST /deliveries/{id}/reconcile | Đối soát kết quả chưa rõ trước khi thử lại |
| GET /analytics | channelId, from, to, metrics và nguồn |

Ví dụ thân yêu cầu tạo chiến dịch với ID minh họa

```json
{"topic":"Nấu ăn gia đình","startDate":"2027-01-01","timezone":"Asia/Ho_Chi_Minh","localTimes":["18:30"],"days":30,"durationMs":60000,"channelIds":["fb1","tt1","yt1"],"strategy":"shared","costPolicy":"FREE_ONLY","mode":"simulation"}
```

Kết quả kỳ vọng sau khi tạo kế hoạch là 30 content và 90 đích dự kiến. Chưa có lệnh đăng thật. Lỗi trả code, message, requestId và retryable. Dùng 403 khi thiếu quyền, 409 khi phiên bản cũ hoặc trùng lịch, 422 khi dữ liệu sai, 429 khi hết quota. Không ghi secret vào thông báo.

V2: xem OpenAPI draft tại [specs/openapi.json](../specs/openapi.json) và fixture [campaign](../specs/fixtures/campaign.json). Dev2 bổ sung endpoint thiếu theo Phase, Dev1 review DTO + mock. Tất cả đường dẫn trong bảng là tương đối với workspace; health/session/workspaces là ngoại lệ global.

## Bổ sung v3

Nguồn hợp đồng dự thảo là specs/openapi.json. Đăng nhập tạo session cookie và trả metadata, không trả mật khẩu. Đăng xuất thu hồi digest. Bảo vệ request thay đổi trạng thái bằng kiểm tra nguồn và CSRF. OAuth start lưu state một lần, ràng buộc actor, provider, workspace, thời hạn và đường về nội bộ. Callback kiểm tra session và state, đổi code phía máy chủ, chỉ trả receipt. Không ghi query chứa code vào log.

Upload hai bước. Server xác định quyền và kích thước trước khi cấp ticket ngắn hạn. Complete kiểm tra tệp và quyền sử dụng trước khi sẵn sàng. Không nhận đường dẫn hệ thống tệp của người dùng. Router preview chỉ trả ứng viên và lý do, không gọi model. Giá trị tiền dạng chuỗi thập phân theo đơn vị nhỏ nhất. Khóa các hàng ngân sách từ workspace tới phạm vi con theo thứ tự cố định trong cùng giao dịch. Không tự quy đổi tiền tệ khi thiếu tỷ giá.

OpenAPI là thiết kế, chưa có server. Cần khóa schema chi tiết cho editor nâng cao, analytics thử nghiệm, marketplace và thanh toán thật ở phase tương ứng. Không dùng hợp đồng preview billing làm lệnh thu tiền.
