# Điểm tiếp tục NextSocial AI · 29/12/2026

## 30/12/2026 · S14 · Khóa API VieNeu

Có thể nhập, kiểm tra số dư và gỡ khóa riêng trong Cài đặt AI → Giọng đọc → VieNeu. Nghe mẫu vẫn miễn phí. Có khóa thì Studio yêu cầu xác nhận dùng token trước khi gửi lời. [Cách kết nối](../UI_UX.md).

## 30/12/2026 · Chọn và nghe giọng

[Giọng đọc trong Cài đặt AI](../UI_UX.md) hỗ trợ ElevenLabs và VieNeu. VieNeu có bản nghe thu sẵn không cần khóa. Tổng hợp lời mới phụ thuộc quỹ miễn phí. [Kết quả kiểm thử](PROGRESS.md).

## 30/12/2026 · Studio V04–V07

Local đã có hướng dẫn kể chuyện theo chủ đề, tham chiếu cùng nhóm nhân vật trên Flow và tạo giọng cho các khung còn thiếu sau khi xác nhận. Ba kịch bản thử cần biên tập thêm. Xem [kết quả](EDITORIAL_WORKFLOW.md) và [điểm tiếp tục](HANDOFF.md).

## 30/12/2026 · Studio A01–A06

Chủ workspace dùng Video Studio → Từ chủ đề → Viết kịch bản và chia cảnh. [Hướng dẫn mở host và xử lý lỗi](EDITORIAL_WORKFLOW.md). [Kết quả đã thử và giới hạn](HANDOFF.md). Đã nối [V01–V03](VIDEO_STUDIO_V3.md) cho kết quả đã duyệt hoặc bản nháp có ghi chú cần kiểm tra. Cần kiểm chứng đầu ra thật. Các mục bên dưới ghi lại các mốc trước đó.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

Studio hỗ trợ hồ sơ tối đa ba nhân vật và bối cảnh theo shot. Xem [hướng dẫn](VIDEO_STUDIO_V3.md). Chưa đánh giá độ giống nhau trên ảnh Flow thật.

## 29/12/2026 · S13 · Clip từ ảnh đã duyệt

Timeline linh hoạt đã nối gflow-cli qua cầu nối local. Duyệt ảnh rồi tạo từng clip có xác nhận hoặc tạo các clip thiếu với trần 0 credit. Cho phép dừng sau clip hiện tại. Kiểm thử dùng phản hồi Flow giả lập và tệp có sẵn. Chưa tạo clip mới trên Google hoặc thử khóa ElevenLabs thật.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Mở /workspaces/{workspaceId}/ai?tab=speech bằng Owner hoặc Admin. Dán khóa ElevenLabs, kết nối, chọn giọng, lưu rồi nghe thử. Trong phân cảnh linh hoạt dùng Tạo giọng AI từng shot hoặc tạo cho các shot còn thiếu. Xác nhận trước khi gửi lời đọc, giữ tab mở. Mỗi kết quả cập nhật thời lượng và lưu một revision. Không tự đăng. Chưa kiểm chứng bằng khóa ElevenLabs thật. Cần nghe thử chất lượng tiếng Việt trước khi tạo hàng loạt.

## 29/12/2026 · S11–S12 · Xuất MP4 linh hoạt local

Mở Ảnh phân cảnh, chọn shot đã có ảnh để thêm clip MP4 tùy chọn. Duyệt hết ảnh, lưu rồi xác nhận Xuất MP4. Có thể quay lại bản đã lưu để tải. Clip 3–10 giây, bỏ tiếng gốc. Shot thiếu clip dùng ảnh tĩnh sau xác nhận. Bản dựng tối đa 10 phút, có phụ đề mềm và giọng tải lên. Chưa tạo clip Flow tự động cho timeline linh hoạt hay đưa MP4 dài vào lịch đăng.

Dùng trang này để chọn việc đang mở. [Tiến độ](PROGRESS.md) ghi kết quả theo từng lần triển khai. [Danh mục](TASKS.md) và team/tasks.json lưu phạm vi ban đầu, gồm cả việc đã đổi hướng.

## Giao diện Video Studio V3

Mở Video Studio từ workspace để tạo bản nháp hoặc tìm dự án theo tên và kênh. Ý tưởng mở Đạo diễn AI. Lời kể có sẵn hoặc tệp TXT/MD mở phân cảnh linh hoạt. Xem [phạm vi V3](VIDEO_STUDIO_V3.md). Xem trước ảnh, clip và bản thu trước khi xuất.

## Trạng thái theo luồng

| Luồng | Đã có | Giới hạn |
|---|---|---|
| Workspace, kênh và OAuth | Xác thực, phân quyền, danh mục, kết nối | Chưa kiểm tra lại tài khoản thật trong đợt rà soát này. Kết nối không chứng minh quyền đăng. |
| Nội dung và lịch | Soạn, duyệt, đặt lịch, xử lý job | Đăng mạng xã hội thật chưa bật. |
| AI và Studio | Định tuyến model, kịch bản, hồ sơ series, timeline và duyệt ảnh | Cần kiểm chứng chất lượng ảnh thật giữa các tập. Giữ FREE_ONLY. |
| MP4 bản ngắn | Quy trình sáu cảnh và worker FFmpeg | Bản linh hoạt xuất riêng, tối đa 10 phút. |

## Việc tiếp theo theo thứ tự phụ thuộc

1. **P0**. Đo tải với nhiều clip chuyển động và theo dõi dung lượng tệp tích lũy.
2. **P1**. Thử giọng ElevenLabs khi có khóa và thử Flow thật khi có xác nhận chi phí.
3. **P1**. Gắn bản MP4 dài đã duyệt vào luồng nội dung, kiểm tra đúng revision trước khi lên lịch.
4. **P2**. A05 và A09, mở rộng kiểm thử tích hợp và chuẩn bị tài nguyên theo lịch. **P3**. Đánh giá mở rộng kênh, phân tích và vận hành sau khi ổn định luồng chính.

Có thể đánh giá ảnh thật riêng khi được phép. A06 đăng thật tiếp tục chờ quyền của chủ dự án. Không dùng credit thử cũ cho đợt mới.

## Môi trường

- Cụm local đang sử dụng là ns-p1-takeover qua [Workspace HTTPS](https://localhost:44409/workspaces). Cụm Docker thử ns-video-test dùng DB ns_video_test riêng.
- Cụm cũ ns-p1-local có PostgreSQL và Redis đã dừng, API gặp P1001 và worker unhealthy khi rà soát. Không chạy migration, khởi động hay xóa volume của cụm cũ trong đợt này.
- Xem [kiến trúc và chủ sở hữu dữ liệu](../engineering/ARCHITECTURE.md), [cách kiểm thử](../engineering/TESTING.md) và [hướng dẫn local](../P1_LOCAL.md).
