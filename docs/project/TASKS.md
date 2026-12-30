# NextSocial AI · Bảng công việc chung

## 31/12/2026 · TEP-14 đến TEP-16 · Cảnh nói 10 giây

TEP-14 đã thử khớp nhịp đọc và khoảng nghỉ, chỉnh độ trễ, độ mở rồi duyệt. TEP-15 có sáu lựa chọn giới hạn trong motion, có thể đổi theo khung. Đã kiểm tra bằng dữ liệu mô phỏng, chưa gọi AI thật. TEP-16 đã tải MP4 Mướp có giọng từ web 33006. Chưa ghép nhiều cảnh tùy chỉnh hoặc nghiệm thu cảm quan với chủ dự án.

## 30/12/2026 · TEP-12 và TEP-13 · Thử chuyển động hai chân

TEP-12 có tách lớp và đề xuất khớp theo hình dạng ở ô chính diện, hiệu chỉnh, lưu và xem lại. TEP-13 có chớp mắt, nghiêng đầu, giơ tay, vẫy và chỉ hướng. Đã kiểm chứng Mướp và robot thử. Còn đối chiếu với nhân vật mới có bảng thật, nhất là tay sát thân và phụ kiện.

## 30/12/2026 · TEP-12 · Dùng lại quy tắc tạo nhân vật 2D

Đã tích hợp local hướng dẫn tạo hình, kiểm tra bảng mẫu, chuyển động hai chân và kiểm thử hồi quy vào pnpm test:tep. Phần thử với nhân vật khác mới kiểm tra bộ khớp giả lập. Chưa duyệt chất lượng tạo hình mới hoặc chuyển động của nhân vật thứ hai.

## 30/12/2026 · TEP-12 · Ưu tiên sửa chuyển động Mướp

Giữ phạm vi ở Mướp chính diện đến khi chủ dự án đánh giá lại. Bản 2 vẽ cánh tay bằng nét liền, phối hợp vai và cổ tay, dùng mí mắt che đồng tử, giữ chân tại chỗ và cho tai, đuôi, khăn chuyển động lệch nhịp. Khi vào trình thử, mặc định ẩn điểm khớp. Bản cũ và clip mới nằm trong .local/tep-test/muop-rig. Xem muop-compare.mp4, muop-v2.mp4 hoặc muop-v2.html. Đây là vòng thử im lặng, chưa có khớp lời thoại hoặc góc xoay mới.

## 30/12/2026 · TEP-12 · Bộ khớp thử nghiệm của Mướp

Chủ dự án đã duyệt bảng Mướp gồm góc nghiêng phải. Studio đã lưu và đọc lại trạng thái duyệt. Góc chính diện được vẽ lại thủ công bằng các lớp Canvas, có chín điểm điều khiển và vòng thử 6 giây. Trong Studio 33006, tải lại đúng .local/tep-test/muop-flow.png, chọn mẫu và mở Góc nhìn và biểu cảm. Trình chỉnh khớp chỉ xuất hiện với bảng Mướp đã duyệt. Giữ 10 phiên bản gần nhất trên trình duyệt, theo workspace, ảnh và phiên bản bộ khớp.

TEP-12 mới đạt mẫu chính diện của Mướp. Chưa tự động tách lớp hoặc suy ra khớp từ ảnh tùy ý. Cần kiểm chứng nhân vật thứ hai và các góc khác trước khi coi chuyển động dùng chung đã hoàn thành. Chưa ghép lời và chưa đưa hiệu chỉnh vào luồng dựng tập.

## 30/12/2026 · TEP-11 · Bảng góc nhìn và biểu cảm

Đã tạo đúng một bảng thật cho Mướp với Flow báo 0 credit. Ảnh gốc .local/tep-test/muop-flow.png và kết quả .local/tep-test/muop-sheet.png (1530×2720). Có 3 góc toàn thân, cười, ngạc nhiên và suy nghĩ. Hình nghiêng quay phải dù prompt yêu cầu trái. Bảng đã được duyệt ở bước TEP-12.

## 30/12/2026 · TEP-10 · Dùng lại nhân vật theo kênh

Chọn Hoạt hình 2D · Tự thiết kế nhân vật, chọn kênh và bấm một mẫu trong Nhân vật đã lưu trên kênh. Studio dùng lại toàn bộ hồ sơ series, kể cả bối cảnh và ảnh. Mẫu mới được lưu cùng bản nháp đầu tiên khi tạo phân cảnh. Thư viện dựa trên tối đa 50 hồ sơ series gần nhất của các dự án còn hoạt động trong kênh. Chưa có kho độc lập hay chuyển động tự động cho nhân vật mới.

Bước tiếp theo là TEP-11 chuẩn bị góc nhìn và biểu cảm của Mướp. Xem [lộ trình](ROADMAP.md).

## 30/12/2026 · TEP-09 · Ảnh nhân vật Google Flow

Studio 127.0.0.1:33006 → Hoạt hình 2D · Tự thiết kế nhân vật → đặt tên, mô tả → Tạo 1 mẫu bằng Google Flow · 0 credit. Xem prompt rồi xác nhận. Mỗi lần chỉ tạo một ảnh. Dùng mẫu để gắn vào nháp, tạo phân cảnh để lưu. Chỉ gửi mô tả và chỉ dẫn 2D. Chưa gửi chân dung để chỉnh sửa và chưa dùng Flow cho chuyển động.

## 30/12/2026 · Kết nối CLI trên Studio Tép local

Đã thêm trang tài khoản CLI cho cổng 33006 và script khởi động lại. Từ chủ đề → Viết kịch bản và chia cảnh → xác nhận dùng Codex viết, Antigravity phản biện. Nếu một bên chưa đăng nhập hoặc hết hạn mức, dừng và kiểm tra tài khoản. Không tự chuyển sang API trả phí. Gemini CLI và Claude Code không tham gia tuyến này. Tạo ảnh nhân vật vẫn cần model ảnh riêng.

## 30/12/2026 · TEP-08 · Thiết kế nhân vật 2D

Đã tích hợp chọn và đổi nhân vật 2D. Nhân vật mới dùng làm tham chiếu và định hướng kịch bản. Bộ chuyển động local dựng sẵn vẫn dành riêng cho Tép. Cần kiểm tra chất lượng ảnh với model ảnh được cấu hình và được phép sử dụng. Chưa có bộ chuyển động tự tạo cho nhân vật mới.

## 30/12/2026 · TEP-07 · Chọn phong cách trước chủ đề

Đã hoàn thành bước chọn và lưu phong cách. Web local 33006 đã cập nhật. Khi kiểm tra, API Studio bật nhưng danh sách model cloud trống. Muốn viết tự động cần model văn bản khả dụng trong Cài đặt AI. Có thể dùng lời kể có sẵn. Phần gợi ý chủ đề theo phong cách còn mở.

## 30/12/2026 · Nghiệm thu TEP-01 đến TEP-06

TEP-01 đến TEP-06 đã đạt phạm vi nghiệm thu local. Xem [bàn giao Tép](TEP_HANDOFF.md) để tái lập bằng --clean. Chưa phát hành, chưa chạy CI. Công việc mở rộng biên kịch và đạo diễn tự động nằm ngoài sáu mục gốc.

## 30/12/2026 · Tép · Nhật Phong

Studio local đã lưu 10 bản thu VieNeu V4 theo quyền chủ dự án. Tập Cốc nước đá ở kênh mô phỏng Tép khám phá · Local. Xem .local/tep-test/nhat-phong/tep-nhat-phong.mp4 và timing.html cùng thư mục. Không tạo lại giọng khi chỉnh hình. Đã dựng lại các cảnh 1, 2, 3, 6 và 9 theo khoảng nghỉ sau dấu câu. Ưu tiên nghe lại cảnh 6 ở chữ “mà”. Chưa đăng bài.

## 30/12/2026 · Khoảng lặng đầu cảnh Tép

Đã sửa scripts/word-subtitles.py và xuất lại tep-karaoke.mp4 bằng Piper. Ở cảnh 3, chữ Tép sáng sau 190 ms, chênh với Studio giảm từ 200 xuống 10 ms. 131 mốc còn lại giữ nguyên. Báo cáo timing.html tách cảnh 7 và 8 chỉ có lời dẫn. Còn 17/107 mốc chênh trên 100 ms khi có Tép, 20/132 toàn tập. Rà chữ “thử” cảnh 3 trước khi chỉnh thêm. Chưa sử dụng token VieNeu.

## 30/12/2026 · TEP-06 · Đối chiếu khẩu hình và karaoke

Đối chiếu 132 tiếng của 10 cảnh Piper. Chênh lệch tuyệt đối giữa khung đầu Studio gán cho mỗi tiếng và mốc bắt đầu tô sáng Whisper có trung vị 67 ms, P90 120 ms, 21 mốc trên 100 ms. Lớn nhất 287 ms ở chữ “thử” cảnh 3. Chưa có mốc chuẩn thủ công. Xem .local/tep-test/timing.html cùng thư mục với tep-karaoke.mp4. Ưu tiên rà cảnh 3 và cảnh 8 trước khi điều chỉnh thời gian.

## 30/12/2026 · TEP-06 · Khẩu hình tiếng Việt

TEP-06 đã có ước lượng khẩu hình từ lời kể và bản thu trong Studio. Kiểm tra local đạt với Piper. Chưa dùng giọng VieNeu thật.

## 30/12/2026 · Tép 2D · Đang nghiệm thu local

[Bảng phân công TEP-01–06](TEP_HANDOFF.md) có phụ thuộc, file phụ trách và nghiệm thu. TEP-02–04 đã triển khai, TEP-06 đã tích hợp Studio, xuất được 10 cảnh tiếng Việt với worker local và DB giả lập. Đã kiểm tra thêm toàn tuyến Docker từ Chrome đến MP4 với 10 bản thu Việt. TEP-01 và luồng chính TEP-05 đã chạy trên Compose. Whisper small đã căn lời 10 cảnh trên worker karaoke, kiểm tra đạt trên MP4. Còn đánh giá độ khớp từng từ bằng tai.

## 30/12/2026 · Tạo ảnh hàng loạt trong Studio

Đã tích hợp local dùng lại phiên Flow cho nhiều ảnh. Còn đo tốc độ thực tế và xác nhận ảnh không lẫn giữa các shot trên tài khoản được phép.

## 30/12/2026 · Studio A01–A06 · Biên tập video

Mã trong mục này thuộc nhánh Video Studio. Các mã A01–A06 của nhóm kết nối kênh bên dưới vẫn giữ phạm vi cũ. Xem [quy trình](EDITORIAL_WORKFLOW.md).

| Việc | Đã nối local | Còn cần kiểm chứng |
|---|---|---|
| Studio A01 | Từ chủ đề → API → StudioRun → host Windows → bản phân cảnh | Thử toàn luồng từ web bằng hai CLI thật |
| Studio A02 | Codex viết, Antigravity duyệt, kiểm tra hạn mức | Thiếu một bên thì dừng, chưa có người duyệt thay thế |
| Studio A03 | Wikipedia, Crossref, Europe PMC và NASA Science theo chủ đề. Một nguồn cho nháp, hai trích dẫn khác nguồn để duyệt | Kiểm tra phản biện thực tế với hai CLI, độ liên quan của nguồn cho chủ đề tiếng Việt dài |
| Studio A04 | Ba hook, chọn và chấm lại sau sửa | Đánh giá nhiều chủ đề thực |
| Studio A05 | Một vòng sửa hoặc đối chiếu lại, giữ bản nháp khi chưa đạt | Kiểm tra với hai CLI thật |
| Studio A06 | Lưu từng bước, dừng và tiếp tục cùng phiên, tránh gửi trùng | Không phát lại lượt có trạng thái gửi chưa rõ |
| Studio V01 | Chia một lời thành 1–4 khung theo nhịp, bảo toàn lời và tổng thời lượng | Đánh giá điểm cắt do CLI thực đề xuất |
| Studio V02 | Nhân vật, trang phục, địa điểm từng cảnh, hồ sơ đã lưu ưu tiên | Độ giống nhân vật trên ảnh thật |
| Studio V03 | Kiểm tra ID, phiên bản, prompt mỗi lượt Flow, lưu độc lập và bỏ kết quả muộn khi bản đã đổi | Kiểm tra Flow thật khi có xác nhận |
| Studio V04 | Thử 3 chủ đề, 3 lượt viết, 3 lượt phản biện, 49 khung | Sửa theo nhận xét rồi đánh giá lại khi có hạn mức |
| Studio V05 | Hướng dẫn riêng theo lối kể, kiểm tra tính liên tục, lọc sai chủ thể khi tìm nguồn | Xác minh lại kịch bản sau điều chỉnh |
| Studio V06 | gflow-2 gửi ảnh tham chiếu theo nhóm nhân vật, nhận ảnh và giữ quyền duyệt | Ảnh thật giữ diện mạo nhưng lặp tư thế. Cần thử lại quy tắc cảnh cận tay |
| S14 · VieNeu | Danh mục, nghe thử, chọn giọng theo workspace hoặc mẫu, giữ cấu hình ElevenLabs | Đã thêm kết nối khóa và xác nhận dùng token, chưa thử với khóa thật |
| Studio V08 | Kiểm tra điểm nối, ý mới, ví dụ và câu chốt từng cảnh trong lượt phản biện | Đã thử Mandela, còn sửa dòng 7 trước khi duyệt |
| Studio V09 | Dùng lại ảnh tham chiếu đã xác minh trong lô | Đo thời gian Flow thật |
| Studio V10 | Tạo clip từ nhóm ảnh đã duyệt và tiếp tục phần thiếu | Thử trên Flow thật khi được phép |
| Studio V11 | Chuẩn hóa 30 fps, xem trước có phụ đề và tải MP4 | Xem lại bằng giọng và clip thật cùng một tập |
| Studio V07 | Căn các khung còn thiếu theo thời lượng giọng sau xác nhận. Có dừng và tiếp tục | Một câu thật qua Free. Chưa thu toàn bộ phim bằng ElevenLabs |

S16 vẫn chờ. Xem [cách thử](VIDEO_STUDIO_V3.md).

## Quy trình phản biện trước khi dựng · Thiết kế và kiểm tra ngoại tuyến

Đã lưu [phân công và hướng dẫn biên tập](EDITORIAL_WORKFLOW.md), EditorialDraft và editorialDecision trong packages/contracts/src/editorial.ts. Chưa gắn vào luồng Studio. Không thay giao diện, gọi CLI, tìm nguồn thực tế hoặc tiêu hạn mức. Đạt 30/30 bài pnpm test gồm 4 bài mới, 8/8 tác vụ typecheck. Tiếp theo cần thử runner cách ly với nguồn mẫu và phiên bản bất biến, kiểm tra quyền, giới hạn lượt và khả năng chạy tiếp khi mất kết nối trước khi thử với nhà cung cấp thật. Không tự mở quyền GPT có phí cho tự động hóa.

## 29/12/2026 · Thùng rác Studio

Xóa mềm dự án theo workspace và quyền kênh, khôi phục từ thùng rác Studio. Không đồng bộ xóa sang lịch hoặc nền tảng. Chỉ dùng trường hợp riêng trong kiểm thử skill. Kiểm tra trên nhiều nhóm chủ đề trước khi thay đổi quy tắc biên tập.

## 29/12/2026 · Nghe thử trước khi lưu và phân cảnh theo chủ đề

Một lượt thử thật đã xác nhận gói ElevenLabs Free, giọng professional trả HTTP 402 payment_required. Chưa có âm thanh thật, không đổi giọng đã lưu. Owner/Admin chọn Kiểm tra kết nối, chọn giọng Có sẵn rồi Nghe thử tiếng Việt trước khi lưu. Không tự thử lại bằng khóa thật.

Studio tách Từ chủ đề (AI viết lời, 4–24 khung theo nội dung) và Đã có kịch bản (giữ lời). Bản một khung hoàn chỉnh có lời 2–500 ký tự có thể mở rộng sau khi xác nhận. Lưu bản cũ trước. Kiểm tra tiếp chất lượng lời và góc máy bằng chủ đề thật khi có yêu cầu.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

S15 · Đã tích hợp hồ sơ nhân vật vào timeline linh hoạt. S16 · Tiếp theo kiểm tra quyền, phiên bản MP4 và trạng thái duyệt khi chuyển sang lịch nội dung.

## 29/12/2026 · S13 · Clip từ ảnh đã duyệt

Timeline linh hoạt đã nối gflow-cli qua cầu nối local. Duyệt ảnh rồi tạo từng clip có xác nhận hoặc tạo các clip thiếu với trần 0 credit. Cho phép dừng sau clip hiện tại. Kiểm thử dùng phản hồi Flow giả lập và tệp có sẵn. Chưa tạo clip mới trên Google hoặc thử khóa ElevenLabs thật.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Mở /workspaces/{workspaceId}/ai?tab=speech bằng Owner hoặc Admin. Dán khóa ElevenLabs, kết nối, chọn giọng, nghe thử rồi lưu. Trong phân cảnh linh hoạt dùng Tạo giọng AI từng shot hoặc tạo cho các shot còn thiếu. Xác nhận trước khi gửi lời đọc, giữ tab mở. Mỗi kết quả cập nhật thời lượng và lưu một revision. Không tự đăng. Lần thử thật ngày 29/12 trả 402 với giọng professional. Cần nghe thử chất lượng tiếng Việt trước khi tạo hàng loạt.

## 29/12/2026 · S11–S12 · Xuất MP4 linh hoạt local

Mở Ảnh phân cảnh, chọn shot đã có ảnh để thêm clip MP4 tùy chọn. Duyệt hết ảnh, lưu rồi xác nhận Xuất MP4. Có thể quay lại bản đã lưu để tải. Clip 3–10 giây, bỏ tiếng gốc. Shot thiếu clip dùng ảnh tĩnh sau xác nhận. Bản dựng tối đa 10 phút, có phụ đề mềm và giọng tải lên. Chưa tạo clip Flow tự động cho timeline linh hoạt hay đưa MP4 dài vào lịch đăng.

## 29/12/2026 · S10 · Đồng bộ bản thu local

Timeline linh hoạt cho phép thêm, thay và gỡ bản thu mỗi shot. Lưu phân cảnh để giữ liên kết. API đo PCM, kiểm tra phạm vi và thời lượng khi lưu và xuất manifest. Chưa có TTS tự động. Tiếp theo S11 gắn clip theo shot và S12 dựng dài.

## 29/12/2026 · Studio V3 và S09 · Local

Đã tích hợp trang dự án V3 và timeline vào ứng dụng. S09 đã có manifest theo revision. S10–S12 còn mở. [Phạm vi thiết kế](VIDEO_STUDIO_V3.md) phân biệt các tính năng đã tích hợp với bản mẫu.

## Cấu trúc hiện tại · 29/12/2026

Xem [trạng thái và thứ tự tiếp tục](CURRENT.md) trước các ghi chú lịch sử. Mã Studio đã chuyển sang apps/web/features/studio, cấu hình nhà cung cấp vào apps/web/features/ai. Chạy [bộ hồi quy Studio](../engineering/TESTING.md) sau khi sửa. Ưu tiên S09 chuẩn bị bản dựng từ các ảnh đã duyệt.

## Lịch sử triển khai

## 29/12/2026 · S07–S08 · Ảnh phân cảnh

S07–S08 đã tích hợp giao diện duyệt và tạo ảnh cho timeline linh hoạt local. Kiểm tra thực tế Flow còn mở. Dựng MP4 dài chưa triển khai.

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

Hoàn thành local phần hồ sơ theo kênh và prompt phân cảnh. Chờ kiểm chứng ảnh thật khi tích hợp S08. Kế tiếp S07 giao diện duyệt timeline.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

S01–S03 đã kiểm thử local cho phân cảnh linh hoạt, timeline và chia lời kể bằng AI với phản hồi giả lập. Kế tiếp S04 hồ sơ hình ảnh theo series. S07 giao diện Studio, S08 hàng đợi Flow, S10 đồng bộ giọng và S12 xuất MP4 dài còn mở.

Cập nhật 25/12/2026. Dùng bảng này để chọn việc cho một người. [Roadmap](ROADMAP.md) mô tả hai đợt MVP, [PRD](../PRD.md) ghi hành trình đích, [báo cáo](../../reports/REVIEW-2026-12-25.md) ghi bằng chứng. [Tiến độ](PROGRESS.md) là nhật ký theo thời điểm.

**Ưu tiên đề xuất** dùng P0 cho việc cần xử lý trước khi dựa vào dữ liệu thật, P1 cho luồng chính, P2 cho mở rộng có điều kiện, P3 cho phần để sau. Mã dạng P2-01 vẫn là phase và số mục gốc. Các mã A chỉ dùng để theo dõi phần việc gộp hoặc bổ sung. Không tính chúng thêm vào mẫu số 32.

## Thứ tự thực hiện đề xuất

| Mã | Ưu tiên và nguồn | Hiện trạng | Phụ thuộc | Đầu ra và điều kiện nghiệm thu |
|---|---|---|---|---|
| A01 | P0 · P2-01/02/03, phát hiện khi rà soát | Đã triển khai local, khớp 3/3 hồ sơ | Danh mục và OAuth đã có | Thống nhất trạng thái trong Vận hành, bảng và sơ đồ. Ghép đúng workspace, nền tảng và ID ngoài. Cả ba kênh đã lưu phải hiện đúng sau tải lại. Thử kênh thủ công, trùng ID khác workspace, tạm dừng, quyền đọc hạn chế và dữ liệu mô phỏng. Không suy ra quyền đăng. |
| A02 | P0 · [Bàn giao](HANDOFF.md), vòng đời liên kết | Đã triển khai local. Gia hạn khi đồng bộ, ngắt trong NextSocial. Chưa xác minh với nhà cung cấp thật | A01 | Hiện thời điểm kiểm tra và trạng thái chưa xác minh, hết hạn hoặc cần kết nối lại. Gia hạn theo khả năng từng nền tảng, chống chạy trùng. Owner/Admin ngắt được, ghi audit, giữ lịch sử, dừng sử dụng credential. Thử lỗi và thu hồi bằng fixture trước. |
| A03 | P1 · PRD bước 1, P2-03, P6-01 | Đã có đồng bộ thủ công tên và ảnh khi khả dụng. Đã thử bằng fixture, chờ kiểm tra hồ sơ thật | A01 cho giao diện, A02 trước khi chạy nền | Đồng bộ thủ công một kênh theo quyền đã cấp, chạy lại không trùng, hiển thị lần cuối và lỗi riêng. Dữ liệu thiếu hiển thị chưa có. Avatar là đề xuất tùy chọn. |
| A04 | P1 · PRD bước 2–4, P3-04, P4-01/02/03 | Local · [Studio 60 giây và nhập MP4 từng cảnh](../VIDEO_ENGINE.md) đạt T05 và T06 đến bước xuất thủ công | Revision, render hiện có và tài nguyên được phép dùng | Một mẫu 6 cảnh × 10 giây, thay riêng cảnh 5, giữ các cảnh khác, duyệt lại và xác minh video dọc 60 giây bằng ffprobe. T05–T06. |
| AI-01 | P1 · P3-01/02 | Gateway local, chọn model văn bản và hạn mức Redis | Docker và model cục bộ | Hai Qwen và hai model media. Xem AI-08 cho cloud. |
| AI-02 | P1 · P3-03 | Kịch bản, caption và hashtag Qwen | AI-01 | Kiểm tra và chỉnh bản nháp trước khi lưu. |
| AI-03 | P1 · P3-04 | Sáu cảnh có lời và mô tả ảnh | AI-02 | Mỗi cảnh 10 giây. Mô tả có thể chỉnh từng cảnh. |
| AI-04 | P1 · P4-02 | LCM DreamShaper v7 CPU | AI-01, AI-03 | Ảnh dọc cho cảnh, tạo lại theo yêu cầu. |
| AI-05 | P1 · P4-02 | Piper VAIS 1000 | AI-01, AI-03 | Đọc lời tiếng Việt và kiểm tra thời lượng. |
| AI-06 | P1 · A04 | [Video Studio local](../AI_GATEWAY.md) | AI-02 đến AI-05 | Người dùng kiểm tra, duyệt và xuất MP4 thủ công. |
| AI-07 | P1 · AI-01 đến AI-06 | Chọn model local theo tác vụ và cảnh, mặc định workspace | Studio và Redis | Kiểm tra đổi tuyến, giữ cảnh khác, từ chối model sai, không gọi dịch vụ bên ngoài. |
| AI-08 | P1 · AI-07 | Quản lý provider và cấu hình theo bài | Workspace, Redis, vault | Khóa mã hóa, kiểm quyền, thống kê giờ, lưu cấu hình từng cảnh và thử adapter ngoại tuyến. Chưa kiểm chứng API thật. |
| AI-09 | P0 · AI-08 | Trạng thái model | Workspace, FREE_ONLY | Đã kiểm tra bật/tắt, khóa và mặc định. Chưa hỗ trợ chi phí khác 0. |
| AI-10 | P1 · AI-09 | AI Playground | Gateway, quota | Thử cùng đầu vào, đo thời gian, xem kết quả và tải ảnh local. |
| AI-11 | P1 · AI-10 | Văn bản cloud | Quyền và chi phí xác minh | Đã cấu hình 6 model Gemini Free Tier, hạn mức và dự phòng trong Playground. Xem PROGRESS về kết quả từng model. GPT và Claude vẫn khóa. |
| AI-12 | P1 · AI-10 | Gemini Image và GPT Image | Adapter, cùng điều kiện AI-11 | Có adapter, chưa thử tài khoản thật. |
| AI-13 | P1 · AI-10 | Đánh giá chất lượng | Prompt và ảnh | Đã thử Mỹ Khê với Qwen, DreamShaper và Gemini văn bản. Chưa có ảnh cloud. |
| AI-14 | P1 · AI-06, AI-07 | Ảnh thành clip qua Google Flow | Chrome, Studio, MP4 | Đã nối theo cảnh qua tiện ích. Người dùng bấm Generate. Chờ thử với Google thật. |
| AI-15 | P1 · AI-14 | Tạo ảnh với Flow | StudioPlan, tiện ích 1.2.0 | Cấu hình phong cách, góc máy, nhận ảnh, áp dụng làm khung đầu. Chưa thử Google thật. |
| AI-16 | P0 · đang làm | Đánh giá và duyệt storyboard | AI-15 | [Kế hoạch Studio](STUDIO_REDESIGN.md). Làm bản so sánh trước khi đổi renderer. |
| AI-17 | P0 · đang làm | Duyệt hình và trình sửa skill | AI-16 | So sánh, giữ ảnh gốc, lưu phiên bản skill và sửa riêng cảnh. |
| AI-18 | P1 · đề xuất | Nhịp dựng theo lời đọc | AI-16, AI-17 | Timeline mới, đo giọng, tránh kéo đứng khung cuối, giữ bản dựng cũ. |
| AI-19 | P2 · đề xuất | Tự động hóa sau đánh giá | AI-18 | Thử nghiệm chi phí, kiểm soát gửi dữ liệu, không tự đăng. |
| A05 | P1 · PRD bước 3, P5-03 | Worker nhận lịch đến hạn | Lịch và cơ chế chống trùng hiện có | Tự chuẩn bị trước 7 ngày, chỉ bù phần thiếu, đo số bản dựng dùng chung, dừng khi hết hạn mức hoặc mất quyền. Không tự đăng. |
| A06 | P1 · P2-04, P4-04, T07/T12 | Chờ quyền đăng và lựa chọn kênh thử | A02, video đã duyệt, quyền ghi phù hợp và chủ dự án cho phép cụ thể | Xây giao nhận từng đích và đối soát. Một bài thử được phép có ID ngoài, trạng thái xác minh và audit. Timeout chưa rõ phải đối soát trước khi gửi lại. Giữ đường thủ công. |
| A07 | P2 · đề xuất phát hành từ nhu cầu khách tự kết nối | Sandbox và tunnel tạm | Tên miền, thông tin chủ dịch vụ, phạm vi quyền và quyết định phát hành | Tách cấu hình thử và chính thức. Website, điều khoản, riêng tư, xử lý xóa dữ liệu, callback ổn định, hồ sơ xét duyệt từng nền tảng. Kiểm chứng người ngoài danh sách thử khi được phép. |
| A08 | P2 · P6-01/02/03, PRD bước 5 | Chưa có chỉ số nền tảng | A03, quyền đọc chỉ số, bài có ID ngoài | Snapshot có nguồn, thời điểm, dữ liệu thiếu và so sánh đúng tuổi bài. Cho phép từ chối gợi ý. |
| A09 | P1 · phát hiện khi rà soát kiểm thử | Có nhiều suite chạy riêng | DB tạm và trình duyệt | Một lệnh hồi quy có cả OAuth Web, relay, video, chiến dịch và lời mời. Trả mã lỗi khi một suite lỗi, tách CI khỏi quyền thật. |

Theo quyết định sau A04, nhóm AI-01 đến AI-06 được ưu tiên trước A05. Các mã AI mô tả phần bổ sung của MVP, không tăng số mục gốc. A05 và A09 là bước tiếp theo. Đồng bộ hồ sơ thật A03 phụ thuộc thao tác được phép. A06 không tự khởi động khi kết nối thành công. Chuẩn bị giấy tờ A07 sớm nếu nền tảng yêu cầu trước khi cấp quyền. Giữ FREE_ONLY, Standalone First, adapter NextAI tùy chọn. Không đưa đồng bộ giả, đăng giả hoặc gateway giả trở lại đường MVP.

## Đối chiếu 32 mục

Mỗi dòng lấy yêu cầu từ mục cùng ID bên dưới. Cột phụ thuộc ghi điều kiện kỹ thuật của kế hoạch gộp. Quan hệ giao việc hai Dev và tiêu chí chi tiết vẫn nằm ở [registry](../../team/tasks.json) và [checklist](../../specs/ACCEPTANCE.md). 80 ticket gồm 64 phần FE/BE và 16 mốc hợp đồng, nghiệm thu. Ví dụ P3-03 hiện chạy từ nội dung nhập tay nên không cần chờ gateway P3-02.

| Gốc | Ưu tiên | Trạng thái | Phụ thuộc | Bằng chứng hoặc tiêu chí còn phải đạt |
|---|---|---|---|---|
| P1-01 | P1 | Local | Node, pnpm | Build đạt, checkout sạch có bằng chứng P1 lịch sử. |
| P1-02 | P1 | Local | P1-01 | Compose, Redis, PostgreSQL, worker và readiness đạt local. |
| P1-03 | P1 | Local | P1-02 | 12 migration đã áp dụng, kiểm tra session và cách ly workspace. |
| P1-04 | P1 | Một phần | P1-03 | UI và workflow có sẵn, chưa xác nhận CI từ xa. |
| P2-01 | P1 | Local | P1-03 | CRUD danh mục, role, audit, phân biệt tài khoản mô phỏng và OAuth. |
| P2-02 | P0 | Local | P2-01 | Có adapter giả, nghiên cứu và OAuth bổ sung. A01/A02 đã kiểm thử local ngoài tiêu chí mô phỏng. |
| P2-03 | P0 | Một phần | P2-01/02 | Bảng, sơ đồ và tạm dừng có sẵn. Bỏ sync giả, xem A01/A03. |
| P2-04 | P1 | Một phần | P2-01, revision | Lịch và lỗi dựng từng đích đã có. Còn outbox gửi, video có sẵn, đối soát T07. |
| P3-01 | P1 | Một phần | Chính sách AI | Có ba tuyến nội bộ và hạn mức lượt. Còn cấu hình nhiều nhà cung cấp và sổ chi phí. |
| P3-02 | P1 | Một phần | P3-01 | Kiểm giới hạn local T04, T09. Không có fallback cloud hoặc giữ ngân sách trả phí. |
| P3-03 | P1 | Local | P2-01, planner | Chiến dịch nhập tay 30 nội dung × 3 đích, sửa và duyệt, 90 lịch không trùng. |
| P3-04 | P1 | Một phần | Bản nội dung | Có thẻ chữ và sáu cảnh cố định, kiểm thời lượng, lưu clip và retry riêng. Còn chọn phiên bản Skill. |
| P4-01 | P1 | Một phần | P3-04 | Sửa riêng cảnh 5 tạo revision, dùng lại năm cảnh. Chưa kéo đổi thứ tự hoặc xem lịch sử. |
| P4-02 | P1 | Một phần | P4-01 | A04 local đạt T05 với ảnh, giọng, phụ đề, MP4 và caption. Đã kiểm tra polling và retry. Chưa có tệp chi tiết lỗi. |
| P4-03 | P1 | Một phần | P2-04, P4-01 | T06 local chặn xuất và tải bản cũ, bản mới phải duyệt lại. Chưa kiểm tra bước gửi thật. |
| P4-04 | P1 | Chờ quyền | P4-02/03, A06 | Đã kiểm thử đến bàn giao thủ công. Cần ID bài đã đối soát T12. |
| P5-01 | P3 | Hoãn | Mô hình workflow | Chưa có trình sửa React Flow và xác minh DAG. |
| P5-02 | P2 | Một phần | Scheduler, P5-01 cho luồng con | Có lease và retry dựng. Còn sub-workflow và phục hồi theo node. |
| P5-03 | P1 | Một phần | P2-04, P4-02 | Có lịch và tránh trùng. Thiếu cửa sổ 7 ngày và quota A05. |
| P5-04 | P2 | Một phần | P5-01/02 | Có tạm dừng chiến dịch. Cần kiểm dừng khẩn, duyệt điều kiện, phiên bản Skill. |
| P6-01 | P2 | Hoãn | A03 | Chưa có snapshot chỉ số ngoài. Kiểm tra giá trị thiếu theo A08. |
| P6-02 | P2 | Hoãn | P6-01 | So sánh theo nền tảng và tuổi bài. |
| P6-03 | P2 | Hoãn | P6-02 | Gợi ý có dữ liệu dẫn chứng, ghi nhận chấp nhận hoặc từ chối. |
| P6-04 | P3 | Hoãn | P3-01, P6-01 | Đối soát chi phí theo bài và bộ nhớ tách workspace. |
| P7-01 | P3 | Hoãn | Kho tài nguyên | Cần nguồn và quyền sử dụng của từng asset, bộ nhận diện và nhân vật. |
| P7-02 | P3 | Hoãn | P4-01, P7-01 | Timeline, chỉnh qua hội thoại và hoàn tác. |
| P7-03 | P3 | Hoãn | P4-02 | Dịch phụ đề, giọng và truy vết nguồn. |
| P7-04 | P3 | Hoãn | P7-02, P4-03 | Xem tác động sửa video theo lô và yêu cầu duyệt lại. |
| P8-01 | P2 | Một phần | P1-03, P2-01 | Có role, mời thành viên và grant. Chưa có hạn mức gói. |
| P8-02 | P3 | Hoãn | P8-01, ledger | Credit, chống trùng webhook và đối soát giao dịch. |
| P8-03 | P2 | Một phần | P1-02, scheduler | Worker riêng, phục hồi tác vụ. Cần diễn tập backup và restore dữ liệu hiện tại. |
| P8-04 | P3 | Một phần | Runtime standalone | Local chạy độc lập. Cần xác minh adapter NextAI tùy chọn và cô lập mẫu chia sẻ. |

Local chỉ xác nhận phần chức năng nêu ở từng dòng. Hoãn nghĩa là ngoài đợt thực hiện hiện tại. Chờ quyền còn có thể thiếu triển khai. Không quy đổi số dòng thành phần trăm hoàn thành sản phẩm.

## Danh mục gốc lưu để truy vết

## P1 · Nền tảng

- **P1-01** Khởi tạo pnpm, Turborepo, web và API, chứng minh build từ checkout sạch.
- **P1-02** Thêm Postgres, Redis, worker và health check bằng Compose.
- **P1-03** Tạo Prisma migration, workspace và membership, kiểm tra chéo tenant.
- **P1-04** Lắp khung web, cấu hình mẫu không chứa khóa và kiểm tra CI trên DB tạm.

## P2 · Quản lý kênh

- **P2-01** Dựng CRUD thương hiệu, nhóm, tài khoản và kênh với quyền theo vai trò.
- **P2-02** Tạo connector giả cho ba nền tảng, ghi ma trận quyền và đánh giá connector đầu tiên.
- **P2-03** Liên kết bảng, sơ đồ, trạng thái tạm dừng và đồng bộ thử.
- **P2-04** Tạo outbox, lịch và xử lý lỗi từng đích cho video có sẵn.

## P3 · Sản xuất nội dung

- **P3-01** Triển khai gateway giả, registry model, quota và ledger.
- **P3-02** Kiểm tra định tuyến Claude, fallback và chính sách Free Only.
- **P3-03** Tạo wizard, chiến dịch và lịch 30 ngày cho ba kênh.
- **P3-04** Tạo Skill chia cảnh và kiểm tra schema, tổng thời lượng, checkpoint.

## P4 · MVP video

- **P4-01** Dựng storyboard, lưu revision và sửa riêng một cảnh.
- **P4-02** Ghép ảnh, phụ đề, giọng có sẵn với FFmpeg rồi kiểm tra ffprobe.
- **P4-03** Gắn duyệt vào revision và kiểm tra lại lịch trước khi gửi.
- **P4-04** Chạy xuyên suốt với mock rồi xác minh một connector được phép, ghi riêng hai kết quả.

## P5 · Tự động hóa

- **P5-01** Xây React Flow và kiểm tra DAG trước khi chạy.
- **P5-02** Thêm sub-workflow, retry giới hạn và phục hồi lease.
- **P5-03** Thêm bộ đệm 7 ngày, thử thiếu quota và tránh slot trùng.
- **P5-04** Kiểm thử dừng khẩn cấp, duyệt theo điều kiện và Skill phiên bản hóa.

## P6 · Tăng trưởng

- **P6-01** Đồng bộ snapshot chỉ số, xử lý dữ liệu thiếu.
- **P6-02** So sánh video cùng nền tảng và cùng tuổi bài đăng.
- **P6-03** Tạo gợi ý kèm bằng chứng, chấp nhận hoặc từ chối.
- **P6-04** Phân tích chi phí theo nội dung và kiểm tra bộ nhớ tách workspace.

## P7 · Studio nâng cao

- **P7-01** Thêm bộ nhận diện, nhân vật và asset có quyền sử dụng.
- **P7-02** Thử timeline, sửa bằng hội thoại và hoàn tác.
- **P7-03** Bản địa hóa phụ đề và giọng, giữ liên kết video nguồn.
- **P7-04** Sửa theo lô, xem trước tác động và kiểm tra duyệt lại.

## P8 · SaaS và mở rộng

- **P8-01** Rà soát phân quyền tenant, vai trò và hạn mức gói.
- **P8-02** Kiểm thử credit bằng giao dịch giả, kiểm tra trùng webhook.
- **P8-03** Tách worker, thử mất kết nối, backup và khôi phục.
- **P8-04** Kiểm tra adapter NextAI tùy chọn, cô lập mẫu chia sẻ và nghiệm thu standalone.

## AI-16 và AI-17 · Đang thực hiện

Đã có nháp theo bài, lịch sử, ba chỉ dẫn sửa được, chọn model, ảnh gốc theo SHA-256 và cầu nối 6 × 10 giây. Còn đánh giá mù, đo chi phí theo lần thử, quản lý tài nguyên dùng chung, ảnh tham chiếu đa phương thức và đánh dấu phụ thuộc tự động. Xem [kế hoạch](STUDIO_REDESIGN.md).
