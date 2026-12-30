# Quản lý kênh OAuth · A01–A03

## Dùng trên máy

1. Mở [Workspace](https://localhost:44409/workspaces) bằng Owner hoặc Admin. Trong Kênh đa nền tảng, chọn Quản lý liên kết cạnh kênh OAuth. Sơ đồ và Tổng quan đọc cùng kết quả với bảng.
2. Trong Vận hành, chọn Đồng bộ hồ sơ để đọc thông tin kênh đó từ nền tảng. Đây là thao tác gọi API ngoài. Tên địa phương, nhóm và trạng thái tạm dừng không đổi. Nếu tên trên nền tảng khác, giao diện hiển thị cả hai tên. Ảnh chỉ hiện khi có URL HTTPS thuộc CDN đã cho phép và trình duyệt tải được. URL ký có thể hết hạn, khi đó đồng bộ lại.
3. Nếu cần cấp quyền lại, chọn liên kết thêm ở nền tảng, đăng nhập và chọn đúng tài khoản cũ để cập nhật. Khi cấu hình bị tắt, khôi phục cấu hình đúng trước khi đồng bộ. Dùng cùng khóa mã hóa cũ.
4. Ngắt liên kết cần xác nhận. Thao tác xóa bản ghi OAuth trong workspace và giữ Channel, tên kênh, lịch, video, nội dung và audit. Có thể thu hồi quyền ứng dụng riêng trên nền tảng. Không có API đăng bài trong bước này.

## Dữ liệu và quyền

[Migration](../../packages/database/prisma/migrations/202612250010_link_health/migration.sql) thêm checkedAt, avatarUrl, syncIssue và linkVersion. Giữ khóa ngoại Workspace và khóa ghép FacebookPage(workspaceId, pageId), SocialAccount(workspaceId, provider, externalId). Cả hai khớp Channel(workspaceId, platform, externalId) bằng chỉ mục unique hiện có, không thay đổi Connection mô phỏng. Có thể tạm dừng kênh trong khi giữ OAuth. Phải ngắt trước khi xóa kênh đã liên kết.

PlannerView và OperationsView có channels[].profile. Owner/Admin thấy trạng thái và dữ liệu hồ sơ. Vai trò khác chỉ thấy các kênh được cấp quyền, profile trả null. Các truy vấn danh sách không đọc credential. SAVED là đã lưu, VERIFIED là đọc được hồ sơ đúng ID lần gần nhất, EXPIRED cần đồng bộ để thử gia hạn, RECONNECT cần cấp lại quyền, ERROR là lỗi chưa xác định hiệu lực, DISABLED là cấu hình local đang tắt. Không trạng thái nào xác nhận quyền đăng.

## API

POST /api/v1/workspaces/{workspaceId}/channel-links dùng cookie session, Origin chính xác và X-NextSocial bằng 1. Body theo [ví dụ](../../specs/fixtures/channel-link.json), lấy channelId và profile.version mới nhất. Chấp nhận sync hoặc disconnect. Trả 200 với profile mới hoặc null sau ngắt. Đọc state để xử lý cả lỗi từ nền tảng. Trả 403 nếu thiếu quyền, 404 khi kênh không tồn tại, 409 khi thao tác trùng hoặc dữ liệu cũ, 503 nếu chưa cấu hình. Gặp 409 cần tải lại.

Khóa Redis theo phiên bản liên kết, kiểm tra quyền lại khi ghi và điều kiện phiên bản ngăn ghi đè khi cấp lại OAuth. Google và TikTok tự gia hạn trong lúc đồng bộ nếu còn tối đa 5 phút hoặc hết hạn. Lưu token mới dưới dạng mã hóa trước khi đọc hồ sơ để không mất token xoay vòng nếu đọc lỗi. Facebook dùng Page token đã cấp và yêu cầu kết nối lại khi nền tảng báo thu hồi. Không gọi mạng trong giao dịch DB. Không có tác vụ nền tự gọi nền tảng. Audit ghi sync, sync_failed, refresh, disconnect và channelId.

## Khôi phục

Thử migration trên schema cô lập với dữ liệu cũ và rollback trước khi đưa lên máy. Khi cần quay lui phiên bản ứng dụng, giữ cột bổ sung và dùng lại cặp API/web tương thích. Kiểm tra bản sao bằng pg_restore trên DB tách biệt trước mọi phục hồi. Không tự phục hồi đè lên DB hoạt động vì có thể làm mất cập nhật mới hoặc khôi phục liên kết đã ngắt. Bản sao DB chứa dữ liệu riêng tư, phải hạn chế truy cập. 
