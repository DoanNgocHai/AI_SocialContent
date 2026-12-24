# Định tuyến và hạn mức

Tách provider, model ID, nhiệm vụ và cấu hình. Không coi tên ứng dụng chat là model ID. Chỉ kích hoạt sau khi xác minh kết nối, loại đầu vào/ra, quyền, hạn mức, giá, ngày cập nhật và phiên bản adapter.

1. Áp dụng cấu hình từ node → workflow → chiến dịch → kênh → nhóm → workspace. Chính sách chi tiêu cấp trên là giới hạn cứng. Nếu nhiều nhóm cùng cấp xung đột, báo yêu cầu chọn cấu hình rõ ràng.
2. Lọc model theo loại tác vụ, khả năng xử lý ngôn ngữ, độ dài ngữ cảnh, cấu trúc đầu ra, trạng thái kết nối và quyền xử lý dữ liệu. Claude có thể làm provider, điều phối hoặc chuyên gia cho kịch bản, cảnh, prompt và phân tích. Dùng adapter chuyên dụng cho ảnh, giọng, video và FFmpeg cho dựng.
3. Free Only chỉ chọn tuyến có chi phí API xác định bằng 0 và quota còn đủ. Giá hoặc quota chưa biết thì không sử dụng tuyến đó. Free First chỉ chuyển trả phí nếu đã được bật và giữ chỗ ngân sách thành công. Tính cả chi phí lần thử lại và lần điều phối.
4. Giữ chỗ nguyên tử trước mỗi request. Đối soát usage thực tế một lần theo event ID. Timeout chưa rõ chi phí thì giữ trạng thái chờ đối soát. Nếu hết lựa chọn, trả WAITING_QUOTA hoặc NEEDS_CONFIGURATION. Tránh lặp vô hạn.
5. Ghi lý do chọn hoặc loại, model ID, phiên bản Skill, số token, thời gian và chi phí. Không lưu khóa API. Gắn nhãn estimated cho số ước tính.

Thử nghiệm bắt buộc gồm cấu hình Claude ưu tiên nhưng chưa rõ phí, tuyến miễn phí hết quota, lỗi 429, hai worker tranh ngân sách và phản hồi JSON sai schema. AI nội bộ có thể có chi phí hạ tầng dù phí API bằng 0.
