# 42 màn hình theo thứ tự nguyên mẫu

Đường dẫn UI tương đối theo workspace. :id là tài nguyên đang chọn. Các màn hình ngoài MVP dùng mock có nhãn cho tới khi hợp đồng được chốt. Xem SCREENS.md cho trạng thái dùng chung.

|ID|Tên|Route|Component|Tiêu chí chấp nhận|
|---|---|---|---|---|
|U01|Tổng quan|/dashboard|`DashboardGrid`|Tải chỉ số theo cửa sổ, thiếu số liệu ghi N/A|
|U02|Danh sách kênh|/channels|`ChannelTable`|Lọc nhóm và giữ lựa chọn theo ID sau phân trang|
|U03|Sơ đồ kênh|/channels/map|`ChannelMap`|Chọn node rồi mở cùng kênh như bảng|
|U04|Lịch đăng|/publishing/calendar|`SlotCalendar`|Hiện giờ địa phương và báo xung đột|
|U05|Chờ duyệt|/approvals|`ApprovalQueue`|Từ chối bản cũ khi revision thay đổi|
|U06|Tăng trưởng|/analytics|`GrowthChart`|Tách dữ liệu theo nguồn và khoảng quan sát|
|U07|Chiến dịch|/campaigns|`CampaignCards`|Đếm riêng nội dung và lượt phân phối|
|U08|Kế hoạch nội dung|/campaigns/:id|`PlannerTable`|Mở đúng nội dung từ slot|
|U09|Video Studio|/studio/:id|`StoryboardEditor`|Sửa cảnh tạo revision mới, giữ lịch sử|
|U10|Quy trình|/workflows|`GraphCanvas`|Báo cạnh sai kiểu trước khi lưu|
|U11|Autopilot|/autopilot|`BufferPanel`|Hiển thị ngày dự trữ và nút dừng|
|U12|Thư viện|/assets|`AssetGrid`|Chặn tái sử dụng khi quyền hết hạn|
|U13|AI & Skill|/ai|`ProviderSummary`|Nêu cấu hình mặc định và nguồn dự phòng|
|U14|Cài đặt|/settings|`WorkspaceSettings`|Đổi chế độ UI không làm tăng quyền|
|U15|Trung tâm đăng bài|/publishing|`TargetMatrix`|Chọn kênh đủ quyền và xác nhận số đích|
|U16|Trợ lý tạo kênh|/channels/new|`ChannelWizard`|Từng câu một, có khuyến nghị và sửa trước lưu|
|U17|Hàng đợi|/jobs|`JobMonitor`|Phân biệt chờ quota và chờ duyệt|
|U18|Tài khoản|/accounts|`ConnectionList`|Hiển thị phạm vi quyền, cho kết nối lại|
|U19|Xu hướng|/trends|`TopicRadar`|Ghi nguồn và ngày, không tự đổi kế hoạch|
|U20|Nguồn lực|/resources|`ResourcePanel`|Hiện năng lực và thời điểm heartbeat cuối|
|U21|Thử nghiệm|/experiments|`VariantCompare`|So sánh cùng thời lượng quan sát|
|U22|Báo cáo|/reports|`ExportDialog`|Xuất đúng bộ lọc và chỉ kênh được cấp|
|U23|Nhóm kênh|/groups|`GroupEditor`|Gán và bỏ kênh, loại trùng|
|U24|Thương hiệu|/brands|`BrandKit`|Xem trước cấu hình kế thừa trước khi áp dụng|
|U25|Ý tưởng|/ideas|`IdeaInbox`|Chuyển một ý tưởng thành nội dung một lần|
|U26|Kịch bản|/studio/:id/script|`ScriptEditor`|Cập nhật lời theo cảnh và kiểm tra thời lượng|
|U27|Hình ảnh|/studio/:id/image|`PromptPanel`|Tạo lại một cảnh, không thay cảnh khác|
|U28|Giọng đọc|/studio/:id/voice|`VoiceSelector`|Kiểm quyền giọng và độ dài đầu ra|
|U29|Sản xuất hàng loạt|/batch|`BatchReview`|Hiện số video, phí dự kiến, đích bị loại|
|U30|Mẫu quy trình|/templates|`TemplatePicker`|Nhân bản phiên bản cố định, không ghi đè mẫu|
|U31|Lịch sử đăng|/publishing/history|`DeliveryLog`|Đối soát UNKNOWN trước khi cho gửi lại|
|U32|Nhân vật|/characters|`CharacterGrid`|Gắn tham chiếu hợp lệ, kiểm tra quyền|
|U33|Prompt|/prompts|`PromptLibrary`|So sánh phiên bản và xem biến thiếu|
|U34|Mô hình AI|/ai/providers|`ModelRegistry`|Chặn model chưa biết giá ở Free Only|
|U35|Điều phối AI|/ai/router|`RoutePreview`|Giải thích từng ứng viên bị loại|
|U36|Kho lưu trữ|/settings/storage|`StorageUsage`|Hiện file còn được tham chiếu trước dọn|
|U37|Worker|/settings/workers|`WorkerList`|Dừng nhận việc mà giữ job đang chạy|
|U38|Tích hợp|/settings/integrations|`ConnectorList`|Hiển thị quyền từng connector|
|U39|Chi phí|/costs|`CostLedger`|Tách chi phí ước tính, giữ chỗ và thực|
|U40|Skill Studio|/skills|`SkillEditor`|Kiểm tra manifest và test trước khi kích hoạt|
|U41|Thông báo|/notifications|`AlertInbox`|Mở lỗi tới run tương ứng|
|U42|Bản địa hóa|/studio/:id/localize|`LocaleEditor`|Giữ liên kết bản gốc, tạo bản dịch chờ duyệt|
