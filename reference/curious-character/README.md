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
3. Trong **Nguồn hoạt hình Tép**, chọn cách xử lý trước khi điền khung.
   - **Dựng 2D theo lời · Trên máy** là mặc định. Gắn bản thu trước khi dựng để miệng theo nhịp tiếng. Chọn động tác, dựng và duyệt từng trang. Xem [hướng dẫn TEP-06](../../docs/project/TEP_HANDOFF.md).
   - **Ưu tiên clip Tép dựng sẵn** dùng hoạt hình Canvas có sẵn. Mở Chọn clip 2D cho khung này để xem trước và đổi mẫu. Lô chỉ điền khung trống có gợi ý, lưu sau từng clip. Có thể gửi phần thiếu sang Flow riêng.
   - **Google Flow · Tạo ảnh mới** bỏ qua gợi ý cho tất cả khung trống. Xác nhận tạo ảnh trước, xem và duyệt ảnh từng trang rồi chọn tạo clip với Veo. Mỗi bước cần xác nhận riêng. Nếu cần thay clip thư viện đã lưu, chọn đúng khung và bấm Tạo lại ảnh bằng Flow. Khi lưu ảnh mới, clip cũ của khung đó sẽ bị gỡ.
   - Studio nhận diện clip thư viện bằng mã SHA-256. MP4 nhập tay và kết quả chưa nhận diện không được gắn nhãn Flow. Chỉ dẫn chuyển động tự nhập theo cảnh được ưu tiên, sau đó là động tác của cảnh mẫu nếu lời và mô tả vẫn trùng, cuối cùng là quy tắc chung.
4. Xem clip từng khung, duyệt ảnh từng trang và lưu. Chọn tạo giọng nếu muốn có lời, sau đó xuất MP4. Studio căn theo thời lượng từng khung, cắt clip hoặc giữ khung cuối nếu cần. Clip mẫu không mang âm thanh, hiệu ứng hoặc chữ chạy của bản thử gốc.

Web thử tại cổng 33006 chỉ dùng cho kiểm thử local. [Kết nối Flow thật](../../docs/VIDEO_ENGINE.md) cần Studio HTTPS ở cổng 44409, dịch vụ ở 44410 và hồ sơ riêng. Nếu giá không rõ hoặc vượt 0 credit, dừng trước khi tạo.

Thư viện trong apps/web/public/studio/tep có 18 cặp JPEG và H.264. Tạo lại trong thư mục đích mới bằng node reference/curious-character/library.cjs từ gốc dự án với Chrome, playwright-core, FFmpeg. Không ghi đè tệp đã có. Cảnh 0–9 khớp chủ đề cốc đá, 10–13 là hỏi, quan sát, giải thích, vui mừng. 14–17 là suy nghĩ, bất ngờ, so sánh và chỉ tay. Dùng tùy chọn --new để chỉ dựng 14–17 khi các tệp này chưa tồn tại. --prototype dựng bản thử chỉ tay 3 và 7 giây vào .local/tep-prototype. Các clip dựng sẵn dùng chung rig tep.js. Không gọi AI trong quá trình tạo thư viện.

Gợi ý dựa vào từng cảnh, không phân tích hình ảnh bằng AI. Chỉ hiện cho mẫu Tép đi kèm khi ảnh tham chiếu trùng SHA-256. Không tự đặt Tép vào cảnh không có nhân vật. Người dựng vẫn có thể chọn mẫu thủ công. Clip đã gắn được lưu cùng dự án, không phụ thuộc phiên bản thư viện khi tải lại.
