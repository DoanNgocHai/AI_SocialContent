# Curious Character · Tép khám phá

Mẫu thử cho series kiến thức. Tép quan sát, đoán, thử và tự điều chỉnh cách hiểu. Giữ trang phục, hình dáng và màu sắc trong series.json. Chưa đặt làm mặc định của kênh.

## Nhịp kể cho tập mới

1. Mở bằng một chi tiết trái dự đoán trong đời sống. Cho Tép đặt câu hỏi cụ thể.
2. Để Tép thử một cách ngộ nghĩnh. Cho thấy kết quả bằng hành động trước khi giải thích. Không để trò đùa trở thành kết luận sai.
3. Chuyển góc nhìn bằng một đồ vật đã xuất hiện trong cảnh. Khi minh họa cơ chế, thu nhỏ Tép và để cơ chế chiếm phần lớn khung hình.
4. Mỗi câu trả lời một ý. Dùng phản ứng của Tép làm nhịp nghỉ. Đối chiếu lập luận khoa học với nguồn của từng tập.
5. Trở lại bố cục ban đầu, cho Tép dùng điều vừa học để giải câu hỏi mở đầu.

## Tập 01 · Vì sao trời xanh?

Tép dùng vợt bắt màu xanh nhưng vợt trống. Kính lúp chuyển sang sơ đồ khí quyển rồi quay về đôi mắt Tép. Các tia là đường đi minh họa của nhiều phần ánh sáng. Tham khảo [NASA Space Place](https://spaceplace.nasa.gov/blue-sky/en/).

Đây là hoạt hình dựng thủ công theo lời có sẵn. Chưa có thoại riêng của Tép. Chuyển động trong tep.js khớp riêng với các cảnh 1, 2, 3, 7, 8, 11, 16, 17 bản 55. Chạy prepare.py với đường dẫn đến thư mục chứa cues.json, audio.raw và shot-N.ass từ lần căn giọng. Chạy node reference/curious-character/render.cjs từ gốc dự án với playwright-core, Chrome và FFmpeg. Đích .local/exports/curious-character/Tep-kham-pha-01.mp4 từ chối ghi đè.

## Kiểm tra nhân vật qua hai tập

Trong Phân cảnh linh hoạt, chọn Hoạt hình 2D · Nhân vật khám phá → Dùng mẫu Tép có sẵn → Lưu hồ sơ cùng phân cảnh. Nút mẫu dùng bản JPEG đi kèm web mà không gọi Google. Để giữ đúng ảnh, chọn series đã lưu ở tập sau. Ảnh được tham chiếu theo cảnh, độc lập với việc tạo nhân vật trong tài khoản Google.

Hai bản nháp 6 cảnh mỗi tập nằm trong episodes.json. Tập 2 dùng hai lọ rỗng đậy kín để tách nguồn nước bên trong khỏi nước đọng ở ngoài. Nên cho thấy giọt nước ở cảnh cận riêng. Thời lượng 10 giây mỗi cảnh chỉ để lên kế hoạch, cần căn theo giọng khi dựng.

Từ thư mục gốc, dùng Node 24 với playwright-core trong NODE_PATH và Chrome. export-portrait.cjs xuất rig Tép ra JPEG mới. Ảnh chuẩn của lần thử ở apps/web/public/studio/tep-portrait.jpg. Dùng đúng bản đó làm tep-portrait.jpg nếu cần lặp lại ở môi trường khác. pilot.mjs dựng storyboard và prompt khung đầu từ series.json và episodes.json. Thư mục đầu ra là .local/exports/curious-character. Hai thư mục pilot-01 và pilot-02 cần có frame.jpg trùng ảnh chuẩn cùng image.png tải về từ Flow. review.mjs kiểm tra tham chiếu, đọc hai kết quả và tạo review.html. Các script trên không gọi Flow và từ chối ghi đè đầu ra.

## Dựng kết hợp trong Studio

1. Từ dự án mới, chọn Phân cảnh linh hoạt → Hoạt hình 2D · Nhân vật khám phá → Dùng mẫu Tép có sẵn.
2. Để chạy ví dụ, chọn Thử 10 cảnh 2D · Cốc nước đá. Với chủ đề riêng, viết kịch bản và chia cảnh, rồi mở Ảnh phân cảnh.
3. Xem hình thu nhỏ có nhãn Gợi ý 2D. Có thể mở Chọn clip 2D cho khung này để xem trước và tự chọn. Dùng clip theo lô chỉ điền khung còn trống có gợi ý, lưu sau từng clip. Chỉ chọn tạo bằng Flow sau bước này nếu cần tạo ảnh cho các khung còn trống. Lượt gửi Flow có xác nhận riêng.
4. Xem clip từng khung, duyệt ảnh từng trang và lưu. Chọn tạo giọng nếu muốn có lời, sau đó xuất MP4. Studio căn theo thời lượng từng khung, cắt clip hoặc giữ khung cuối nếu cần. Clip mẫu không mang âm thanh, hiệu ứng hoặc chữ chạy của bản thử gốc.

Thư viện trong apps/web/public/studio/tep có 14 cặp JPEG và H.264. Tạo lại trong thư mục đích mới bằng node reference/curious-character/library.cjs từ gốc dự án với Chrome, playwright-core, FFmpeg. Không ghi đè tệp đã có. Cảnh 0–9 khớp chủ đề cốc đá, 10–13 là hỏi, quan sát, giải thích, vui mừng. Các clip dựng sẵn dùng chung rig tep.js. Không gọi AI trong quá trình tạo thư viện.

Gợi ý dựa vào từng cảnh, không phân tích hình ảnh bằng AI. Chỉ hiện cho mẫu Tép đi kèm khi ảnh tham chiếu trùng SHA-256. Không tự đặt Tép vào cảnh không có nhân vật. Người dựng vẫn có thể chọn mẫu thủ công. Clip đã gắn được lưu cùng dự án, không phụ thuộc phiên bản thư viện khi tải lại.
