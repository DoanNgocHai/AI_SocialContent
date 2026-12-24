# Ma trận quyền MVP
| Hành động | Owner | Admin | Manager | Creator | Reviewer | Analyst |
|---|---|---|---|---|---|---|
| Quản lý workspace, vai trò, xóa dữ liệu | Có | Hạn chế | Không | Không | Không | Không |
| Quản lý provider/key/budget | Có | Có trong ngân sách | Đọc giới hạn | Không | Không | Không |
| Kết nối account/channel | Có | Có | Theo kênh được giao | Không | Không | Không |
| Tạo campaign, plan, workflow | Có | Có | Theo kênh | Theo kênh | Không | Không |
| Viết script, sửa cảnh, render | Có | Có | Theo kênh | Theo kênh | Không | Không |
| Duyệt revision | Có | Có | Theo kênh | Không | Theo kênh | Không |
| Schedule/publish | Có | Có | Theo kênh | Không | Không | Không |
| Đọc analytics | Có | Có | Theo kênh | Theo kênh | Theo kênh | Theo kênh |
| Dừng khẩn cấp | Có | Có | Kênh được giao | Không | Không | Không |
Owner là người được phép explicit live enable và giới hạn chi phí. Mặc định Owner trong single-user. Chuyển ownership, revoke key, billing live cần quyền riêng và audit. Role không thay thế membership, channel grants, quyền API nền tảng, approval revision. Mọi API và worker truy vấn workspaceId; không tin client role. 401 chưa đăng nhập, 403 thiếu quyền (hoặc 404 nếu cần ẩn tài nguyên), 409 version conflict. Test cross-workspace trên request và queue payload.

## Trình tự bắt buộc

1. Session chưa thu hồi và chưa hết hạn. Đối chiếu workspace cùng Membership. ReviewerId tham chiếu Membership.id.
2. Owner và Admin được xem các kênh trong workspace. Manager, Creator, Reviewer và Analyst cần ChannelGrant chưa thu hồi với từng đích. Khi thao tác lô, trả chi tiết từng đích bị chặn và không xuất bản ngầm phần còn lại.
3. Kiểm tra quyền nghiệp vụ, chi phí, revision, scope provider và cờ dừng tại thời điểm thực thi. Thu hồi quyền sau khi xếp hàng cũng phải chặn.
4. Không gán Owner qua cập nhật thành viên thông thường. Cấm tự nâng vai trò. Chỉ Owner bật live. Mặc định từ chối mọi hành động chưa quy định.
