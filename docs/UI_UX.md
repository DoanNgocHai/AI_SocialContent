# Giao diện

## 30/12/2026 · TEP-10 · Dùng lại nhân vật theo kênh

Chọn Hoạt hình 2D · Tự thiết kế nhân vật, chọn kênh và bấm một mẫu trong Nhân vật đã lưu trên kênh. Studio dùng lại toàn bộ hồ sơ series, kể cả bối cảnh và ảnh. Mẫu mới được lưu cùng bản nháp đầu tiên khi tạo phân cảnh. Thư viện dựa trên tối đa 50 hồ sơ series gần nhất của các dự án còn hoạt động trong kênh. Chưa có kho độc lập hay chuyển động tự động cho nhân vật mới.

## 30/12/2026 · TEP-08 · Thiết kế nhân vật 2D

Trong Phong cách, chọn “Hoạt hình 2D · Tự thiết kế nhân vật”. Nhập tên và mô tả. Chọn tạo một ảnh bằng AI, tải JPG/PNG/WebP tối đa 8 MB hoặc chỉ dùng mô tả. Chọn mẫu trước khi nhập chủ đề. Bốn bản xem trước gần nhất chỉ ở trong bộ nhớ khi mở trình thiết kế. Bản đã chọn lưu với dự án khi tạo phân cảnh. Trong dự án 2D, mở Hồ sơ series → Đổi nhân vật, xác nhận rồi bấm “Lưu hồ sơ cùng phân cảnh”. Kiểm tra lại lời kể và mô tả cảnh cũ sau khi đổi.

## 30/12/2026 · TEP-07 · Chọn phong cách trước chủ đề

Chọn phong cách và kênh, nhập ý tưởng hoặc lời kể, rồi chọn “Tạo phân cảnh →”. Đổi phong cách giữ nguyên nội dung. “Hoạt hình 2D · Tép khám phá” lưu hồ sơ Tép, chân dung và bộ Giải thích hiện tượng (explain@1) vào bản nháp. Khi dùng chủ đề, xem dữ liệu và xác nhận ở bước “Viết kịch bản và chia cảnh”. Chân dung không nằm trong yêu cầu viết kịch bản.

## 30/12/2026 · Kết nối VieNeu

Cài đặt AI → Giọng đọc → VieNeu → Kết nối API VieNeu. Dán khóa lấy từ [Developer](https://www.vieneu.io/#/developer), nhấn Kết nối VieNeu. Kiểm tra số dư, nghe thử, chọn Lưu giọng đọc để đổi mặc định. Mẫu có giọng riêng vẫn ưu tiên giọng của mẫu. Chỉ xác nhận tạo lời khi đồng ý dùng token cho số khung hiển thị. Gỡ khóa để trở về hạn mức chung.

## 30/12/2026 · Chọn giọng

Mở Cài đặt AI → Giọng đọc. Chọn VieNeu hoặc ElevenLabs. VieNeu có tìm không dấu theo tên hoặc phong cách, lọc vùng miền và giới tính. Nhấn Nghe thử tiếng Việt để phát mẫu. Khi đổi giọng, bản nghe cũ đóng. Chỉ Lưu giọng đọc mới thay đổi mặc định. Video Skills có thể gán giọng riêng theo nhà cung cấp. Các cảnh đã thu giữ nguyên bản thu.

## 29/12/2026 · Video Studio V3

[Thiết kế và phạm vi tích hợp](project/VIDEO_STUDIO_V3.md). Chọn Ý tưởng để mở Đạo diễn AI, chọn Lời kể có sẵn để vào phân cảnh linh hoạt. Bấm biểu tượng NextSocial để về tổng quan. Lưu bản phân cảnh trước khi chuyển dự án.

## 29/12/2026 · S07–S08 · Tạo và duyệt ảnh phân cảnh

Trong Phân cảnh linh hoạt có hai chế độ Kịch bản chi tiết và Ảnh phân cảnh. Mỗi trang hiển thị tối đa tám ảnh, bốn cột ở khung hẹp. Chọn một ảnh để xem lớn, chỉnh và duyệt. Tự chuyển sang ảnh chưa duyệt tiếp theo nếu có. Mục Ảnh và Flow ở thanh bước trên cùng vẫn dành cho bản 60 giây.

## 29/12/2026 · AI-06 · Video Studio

Kịch bản mới cho nhập ý tưởng ngay trên màn hình chính. Đổi chủ đề sẽ bỏ chọn gửi kèm bài gốc. Khi đã có lời đọc, sửa chủ đề trong Chỉnh chi tiết. Bước Ảnh và Flow đặt 6 ảnh cạnh bảng chỉnh cảnh trên desktop, xếp dọc ở màn hình hẹp. Mở Phong cách và góc máy hoặc Chuyển động khi cần. Duyệt ảnh để xem chỉ dẫn chuyển động ngay trước khi gửi video. Xuất theo lịch được thu gọn. Không thay đổi API hoặc quyền chi credit.

Kiểm thử local với DB riêng, Docker build, typecheck web và Biome đạt. Chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs` lần lượt với `--board --example --prompt`, `--flow-image` và `--flow-cli --flow-files --studio-layout`. Cờ prompt dùng dữ liệu từ example. Kiểm tra bàn phím, chuyển qua lại, giữ ý tưởng, duyệt, chỉnh, hoàn tác và hủy gửi. Ảnh kiểm tra 390, 820, 1440 px sáng/tối ở `.local/studio-ui/`. Dùng phản hồi thử cùng PNG và MP4 có sẵn, chưa kiểm chứng phiên Google thật xuyên suốt. Lưu bản nháp trước khi tải lại.

Bám nguyên mẫu reference/NextSocial-AI-v2.1.html cho hành trình và từ vựng. Dùng nền sáng hoặc tối, màu indigo #6366F1, accent tím #8B5CF6, font hỗ trợ tiếng Việt. Trạng thái luôn có nhãn chữ. Có focus bàn phím, đóng modal bằng Escape, trả focus về nút mở.

| Khu vực | Thao tác cần thấy |
|---|---|
| Tổng quan | Lịch hôm nay, chờ duyệt, tăng trưởng, tình trạng kết nối và chi phí |
| Kênh | Chuyển sơ đồ / bảng, lọc nhóm, đổi cấu hình, xem quyền thiếu |
| Chiến dịch | Wizard từng câu, xem số video gốc và số đích, dự toán trước khi chạy |
| Studio | Storyboard, prompt và lời thoại từng cảnh, lịch sử phiên bản, xem trước |
| Xuất bản | Lọc theo trạng thái, múi giờ, duyệt lô, cảnh báo trùng, xử lý từng đích |
| Quy trình và AI | Chọn model, Skill, giải thích fallback, xem lần chạy và checkpoint |
| Phân tích | So sánh cùng cửa sổ thời gian, ghi rõ nguồn, xuất báo cáo |

Người mới dùng luồng hướng dẫn, chuyên nghiệp thêm lô và chiến dịch, chuyên gia thêm node và log. Quyền máy chủ độc lập với mức hiển thị. Trên điện thoại dùng ngăn điều hướng và danh sách thay bảng rộng. Kiểm tra 390, 768 và 1440 px ở hai giao diện. Phân biệt chưa có dữ liệu với giá trị 0. Mọi thao tác bên ngoài có nhãn thử nghiệm hoặc thật.

V2: xem [screen contracts](../specs/SCREENS.md) để Dev1 và Dev2 thống nhất route, mock và trạng thái lỗi. Giao diện điều hướng độc lập với API thực; không sửa contract để khớp dữ liệu giả tùy ý.
