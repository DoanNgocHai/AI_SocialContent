# Video Engine — MVP và nâng cao
MVP nhận revision bất biến, scenes theo ordinal, durationMs tổng 60000, asset có quyền, subtitle cues và giọng đọc được phép. Ưu tiên image + movement nhẹ + giọng có sẵn (không gọi AI thật khi chưa cấp phép). Render task chứa workspaceId, revisionId, inputHash, storage refs; không chứa secret. Worker resolve đúng tenant, checksum; giữ artifact bản cuối và intermediate cache theo config.
- 9:16, target 1080x1920 hoặc 720x1280 cấu hình, MP4 H.264/AAC, 30fps đề xuất; kiểm tra media requirements của connector từng đích, không giả tất cả cùng chuẩn.
- FFmpeg spawn args array, không shell interpolation. Giới hạn CPU/RAM/time/files; ffprobe kiểm duration, resolution, audio/video track. Subtitle timing <= duration; bản audio vượt cảnh yêu cầu điều chỉnh/chờ duyệt.
- Chỉ rerender scene thay đổi và composite phụ thuộc nếu hash khác. Artifact immutability: key tenant/revision/hash; log version FFmpeg. Render fail ghi retryable/nonretryable.
- Hybrid adapter P4+ cho text-to-video, image-to-video, stock, template, avatar; chọn theo capability và cost policy tới từng cảnh, không tự chuyển paid.
- Tài nguyên người dùng phải được cấp quyền. Lưu rights/source/retention; không tái tạo âm nhạc hoặc video protected thiếu quyền. Không sao chép giọng người thật khi thiếu quyền.
- P7 timeline version schema và AI edit preview; batch edits tạo revision mới; reapproval trước publish.
