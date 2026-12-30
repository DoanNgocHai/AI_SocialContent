# Video Studio v3 · Thiết kế đã duyệt và phạm vi tích hợp

## 30/12/2026 · V10 tải Omni 720p từ Flow

Tạo Omni Flash 1.2 360p như cũ với trần đã duyệt. Cùng phiên ns-check, giữ video.mp4, đối chiếu ffprobe với yêu cầu 3–10 giây và kiểm tra mục 720p của đúng clip. [Bảng giá Flow](https://support.google.com/flow/answer/16526234?hl=en) ngày 30/12 quy định nâng cấp Omni 1–10 giây miễn phí cho Plus, Pro, Ultra. Menu Plus thực tế chỉ ghi “720p Đã tăng độ phân giải”, không hiện con số. Kiểm tra lại quy tắc khi giá hoặc giao diện đổi. Nếu nhãn lạ, có phí, tải lỗi, sai kích thước, lệch thời lượng hoặc quá 15 MiB thì dùng bản gốc. Không tự tạo lại. Cần ffprobe trên PATH.

Chạy scripts/flow-720.ps1 để liệt kê cục bộ. Thêm -JobId UUID để yêu cầu xuất một clip đã có, khi người dùng cho phép và hồ sơ rảnh. Đối chiếu SHA-256 với omni.json hoặc lịch sử CLI cũ. Tệp video-720p.mp4 nằm cạnh video.mp4 trong thư mục jobs của NextSocial-Flow-Check. Với clip cũ, dùng chức năng nhập MP4 của cảnh để thay nếu cần. Không tự thay bản đã lưu trong Studio.

17 test đạt với Python gflow 0.124.0 -I -X utf8 -m unittest discover -s infra/flow-trial. Thử thật đúng một clip cũ từ 360×640 lên 720×1280, 4 giây, SHA-256 gốc không đổi. Không đo chênh lệch số dư. Chưa thử tạo lô tính phí kèm xuất tự động trên tài khoản thật.

## 30/12/2026 · V10 dùng chung phiên Flow cho lô clip

Studio nhận X-Flow-Video-Batch từ dịch vụ 44410. Lô từ hai clip Omni hoặc Veo Lite dùng một tiến trình, một FlowApiClient và một dự án. Mỗi clip có tệp khung đầu riêng, được kiểm tra trần và lưu tuần tự. Phiên đóng khi kết thúc, lỗi, dừng sau clip hoặc sau 90 giây chờ việc tiếp theo. Nếu mất phiên, lần mở tiếp theo dùng dự án mới. Vẫn xác nhận từng lô và giữ chỗ từng lượt Omni. Không tự thử lại khi có lỗi.

Local batch-02160623, web và dịch vụ đã cập nhật, HTTP 200. Web typecheck, Biome, Docker build, 15 test qua Python của gflow 0.124.0 với -I -X utf8 -m unittest discover -s infra/flow-trial và ai-browser.mjs --flow-cli --gallery --clips --flow-files --stale-shot --studio-layout --omni đạt. Thử ngoại tuyến 17 clip Omni, 2 Veo, chặn sai trần và kiểm tra đóng phiên. Chưa đo tốc độ hoặc tạo clip thật bằng bản mới. Lô cũ có 9 lượt thành công, lượt thứ 10 báo ui-selector-drift. Kiểm tra Flow trước khi xác nhận tạo tiếp.

## 30/12/2026 · Dự toán clip Omni Flash 1.2

Trong Duyệt ảnh, Clip còn thiếu chỉ tính ảnh đã duyệt chưa có clip. Mặc định Veo Lite với trần 0. Omni 360p chỉ làm tròn lên theo từng khung từ 3 đến 10 giây. Khung dài hơn giữ hình cuối, clip thừa được cắt khi ghép. [Bảng giá Google Flow](https://support.google.com/flow/answer/16526234?hl=en) hiện tính 1 credit/giây trong khoảng này. Dự toán chỉ gồm một kết quả mỗi ảnh, chưa gồm tạo lại, ảnh, nâng độ phân giải hoặc phần đã chi.

Mỗi lô Omni phải xác nhận tổng trước khi gửi. Dịch vụ 44410 kiểm tra lịch thời lượng, thứ tự, phiên, dự án và không gửi lại vị trí đã giữ. CLI nhận trần riêng từng clip. Giá không rõ, thay đổi hoặc vượt trần thì dừng. Studio báo riêng khi Flow yêu cầu xác nhận quyền tải ảnh hoặc khi hồ sơ đang bận. Nếu mất kết nối sau khi gửi, kiểm tra Flow trước khi xác nhận lô mới.


## 30/12/2026 · Studio V08–V11

- V08 · Hiệu ứng Mandela dùng 2 lượt Codex và 2 lượt Antigravity. Từ 3 tài liệu, tạo bản nháp 12 dòng, 5 cảnh, 15 khung. Đã nối ví dụ dòng 9. Dòng 7 còn cần khớp với hình vẽ từ trí nhớ. Trạng thái DRAFT/SCRIPT. Đã lọc góp ý trùng dòng, loại và nội dung. Tệp local .local/v08-mandela/kich-ban.md. Không ghi vào dự án đang làm.
- V09 · Giữ tối đa 8 ảnh tham chiếu đã kiểm tra SHA-256 trong lô, dùng lại cả JPEG vừa lưu. Giữ kiểm tra phiên bản và nhân vật. Chưa đo thời gian Flow thật.
- V10 · Cho tạo clip 0 credit theo nhóm ảnh đã duyệt, bỏ qua ảnh chưa duyệt và clip đã có. Kiểm tra trần 600 ký tự trước khi gửi. Đã thử trên Chrome với phản hồi Flow giả lập, MP4 có sẵn. Chưa gửi Flow thật.
- V11 · Worker căn clip về 30 fps theo thời gian nguồn. Xem trước MP4 với phụ đề Việt theo thời lượng từng khung trước khi tải. Test Chrome, FFmpeg và ffprobe đạt với bản thử 9 khung dài 70,201 giây, gồm clip 24 fps, ảnh tĩnh, audio thử và phụ đề. Đây là bài thử tách biệt với V08.

Web và worker local media-6f67f025, API team-af7d1731. Kiểm thử ai-browser.mjs --flow-cli --gallery --flow-files riêng từng nhánh --clips, --long và --reference-voice. 29 test sequence và editorial-pipeline đạt.

## 30/12/2026 · Tạo ảnh hàng loạt trong Studio

Khi có X-Flow-Batch, lô từ hai ảnh dùng một tiến trình, trình duyệt và dự án Flow. Xử lý tuần tự, xác nhận 0 credit từng ảnh và lưu trước khi tiếp tục. Đóng sau ảnh cuối, lỗi hoặc 20 giây chờ. Cầu nối cũ vẫn chạy từng ảnh.

## 30/12/2026 · Từ câu mở đến giọng đọc

- Với bài kiến thức, hệ thống yêu cầu ví dụ quan sát được và câu kết quay lại câu hỏi. Với What If, giữ mốc thời gian, nêu rõ giả định và hệ quy chiếu. Với truyện, chọn bộ kể chuyện và ghi rõ “Truyện hư cấu” trong đề tài nếu không dùng dữ kiện thật. Tình tiết và đạo cụ cần nhất quán qua từng hành động.
- Trong **Duyệt và tạo ảnh**, khi bạn đồng ý gửi lô ảnh, Studio tìm ảnh trước có cùng tập ID nhân vật trong dự án. Ưu tiên ảnh đã duyệt, sau đó đến ảnh vừa tạo trong chính lượt này. Muốn kiểm soát diện mạo, hãy tạo và duyệt một ảnh rõ mặt trước. Ảnh chưa duyệt từ lượt cũ, cảnh không rõ người và cảnh cận tay được nhận diện sẽ không làm mẫu. Ảnh mới vẫn phải duyệt. Đây là tham chiếu hình ảnh, mức độ bám góc máy tùy Flow.
- Khi lời đã đủ và ảnh đã duyệt hết, bấm **Tạo giọng và căn … khung**. Sau xác nhận số ký tự, Studio tự xử lý từng phần thiếu và lưu theo thời lượng âm thanh thật. Có thể dừng sau lượt hiện tại. Hết hạn mức thì giữ các phần đã lưu. Có thể xuất video không lời. Khi dự án bị sửa ở tab khác, tải lại trước khi tiếp tục.
- Máy local dùng cầu nối gflow-2, chỉ dùng ảnh khi chi phí hiển thị 0 và số lượng x1. Đóng cửa sổ đăng nhập của hồ sơ ns-check trước khi chạy. Mở riêng hồ sơ này bằng lệnh auth open sẽ giữ khóa, khiến Studio báo bận.

[Prototype tương tác](../../reference/Video-Studio-v3.html) · [Trạng thái sản phẩm hiện tại](CURRENT.md)


## 30/12/2026 · V01–V03 trong Từ chủ đề

1. Nhập chủ đề, chọn **Viết kịch bản và chia cảnh**. Khi chủ workspace dùng bộ điều phối local, AI đề xuất điểm đổi góc trong lượt viết. Người phản biện đọc cả chỉ dẫn hình. Lời gốc vẫn là căn cứ để đối chiếu nguồn.
2. Khi duyệt xong, một dòng lời có thể tương ứng một đến bốn khung. Điểm cắt phải khớp duy nhất một cụm từ, đủ thời lượng cho cả hai vế và không tách số khỏi đơn vị. Studio bỏ qua điểm cắt mơ hồ hoặc lặp mô tả. Tổng thời lượng ước tính của dòng giữ nguyên đến mili giây. Không tự chia lại bản đã có tài nguyên.
3. AI có thể đề xuất tối đa ba nhân vật cùng trang phục và không gian. Hồ sơ người dùng có ưu tiên. Đặt tên hồ sơ nếu muốn dùng lại ở tập sau. Bối cảnh riêng kế thừa trong cùng cảnh và bắt đầu lại khi đổi cảnh. V06 bổ sung tham chiếu cho những khung đủ điều kiện.
4. Chọn **Duyệt và tạo ảnh →**, xem số khung trong cảnh và chọn tạo ảnh còn thiếu. Xác nhận một lần cho lô 0 credit. Chỉ dẫn ảnh và bản lưu được đối chiếu trước khi gửi và trước khi tải kết quả lên. Nếu tab khác sửa, tải lại để tiếp tục từ bản mới. Ảnh còn cần duyệt trước khi tạo clip. Bản cũ và tuyến API một lượt giữ nguyên số khung khi không có direction.

## 29/12/2026 · Phân cảnh và giọng đọc

Từ chủ đề dùng một lượt AI có xác nhận để viết lời và chia cảnh theo nội dung. Đã có kịch bản giữ nguyên lời. Mỗi cảnh có thể chứa nhiều khung, mỗi khung có lời, góc máy, ảnh và chuyển động riêng. Mở mục chỉnh hình ảnh khi cần sửa chi tiết. Duyệt và tạo ảnh là bước riêng.

## 29/12/2026 · Ba cách kể về hiệu ứng Mandela

Trong Bản 60 giây → Chỉnh chi tiết, chọn Bí ẩn, Kiến thức hoặc Giải thích hiện tượng, mở phần có nút Thử mẫu Hiệu ứng Mandela. Sau khi xác nhận thay đề bài nháp, mở Xem trước để đọc lời và xem góc máy. Chọn Nạp 6 cảnh biên soạn sẵn để dùng ví dụ. Lưu trước nếu muốn giữ nháp cũ. Cảnh đã khóa hoặc đã duyệt chặn thay thế. Đây là mẫu biên tập sẵn, kết quả AI có thể khác.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

Trong AI → Video Skills, mở Quy tắc sản xuất, chọn nhịp dựng và giọng đọc hoặc để theo Cài đặt AI. Lưu phiên bản và ghim cho kênh. Trong Studio chọn kênh, nhập chủ đề và tạo bản nháp. Kiểm tra trước khi gửi AI. Bản 60 giây dùng chỉ dẫn để viết kịch bản. Phân cảnh linh hoạt áp dụng nhịp khi chia mới, giữ lời và thời lượng bản thu. Khi đã có shot, đổi mẫu không tự chia lại hoặc thay tài nguyên. Nếu chỉ dẫn ảnh thay đổi, xác nhận để duyệt lại. Sửa trực tiếp prompt của mẫu trong Studio chuyển về giọng mặc định.

## 29/12/2026 · Thư viện Video Skills

Vào AI → Video Skills để quản lý phiên bản và mặc định của kênh. Để dùng mẫu khác trên một video, chọn Mẫu trong workspace trong Studio rồi lưu phân cảnh. Nếu đang mở Studio khi sửa thư viện ở tab khác, lưu thay đổi của video và tải lại để nhận danh sách mới.

## Bộ skill video theo ngữ cảnh · 29/12/2026

Trong **Bộ skill video**, chọn AI tự chọn, Kể chuyện, Giải thích, Bí ẩn, Hướng dẫn hoặc Sản phẩm. Mở **Chỉ dẫn AI theo tác vụ** để xem hay sửa cho video này rồi lưu phân cảnh. Bản 60 giây dùng chỉ dẫn tương ứng khi lên ý tưởng, viết kịch bản hoặc viết lại hình. Phân cảnh linh hoạt dùng chỉ dẫn hình khi AI chia lời kể. Đổi bộ không tự tạo lại ảnh, thay nhân vật, đổi model hay gửi dữ liệu.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

Mở Hồ sơ series, đặt tên và thêm tối đa ba nhân vật với tên riêng, đặc điểm nhận diện, trang phục và phụ kiện. Lưu tập để dùng lại hồ sơ trong cùng kênh. Trong từng shot, mở **Nhân vật và bối cảnh** khi muốn chỉ định người xuất hiện, chọn **Không có người** hoặc đặt địa điểm riêng. Xem Prompt ảnh hoàn chỉnh trước khi tạo lại ảnh. Chọn nhân vật không viết lại mô tả hình, lời kể hay thay ảnh cũ.

## Lựa chọn thiết kế

Dùng các lựa chọn có dấu sao trong bộ câu hỏi. Câu 21 chưa được đánh dấu, tạm giả định E, kết hợp sáng tạo từng tập và tái sử dụng cho nhiều kênh. Bản thử tập trung vào một video. Ứng dụng chính đã tích hợp các phần bên dưới.

## Phần đã nối vào ứng dụng

- /studio mở trang dự án cho người có quyền viết. Dùng dữ liệu Planner theo kênh, tìm dự án theo tên hoặc kênh. Mở qua ?item= để biên tập trực tiếp. Người chỉ đọc giữ quyền xem trước hiện có.
- Tạo bản nháp từ ý tưởng hoặc lời kể, nhập TXT/MD tối đa 12.000 ký tự theo giới hạn Planner. Chọn kênh và phong cách ban đầu. Đường ý tưởng mở Đạo diễn AI. Đường lời kể mở timeline linh hoạt. Phong cách khởi tạo theo URL, lưu vào bản phân cảnh khi người dùng lưu revision đầu tiên.
- Bản linh hoạt có thanh gợi ý theo trạng thái, đọc liền mạch, sửa lời từng shot, duyệt ảnh theo trang có xác nhận, xem ảnh và chữ theo thời lượng bản thu hoặc thời lượng đặt cho shot im lặng. Thanh gợi ý dùng trạng thái tại máy. Tạo nội dung bằng AI và ảnh Flow tiếp tục dùng luồng xác nhận có sẵn.
- Bản 60 giây vẫn có các bước riêng cho Flow và MP4. Đổi lời kể trong bản linh hoạt chỉ đổi BoardRevision, không thay caption hay nội dung đã duyệt bên Planner.
- Trong Ảnh phân cảnh, duyệt ảnh và chọn Tạo clip với Flow. Xem hoặc sửa Chuyển động trước khi gửi. Mặc định 0 credit. Chọn trần 10, 20 hoặc 50 credit chỉ áp dụng một clip sau khi xác nhận. Hủy cũng đưa trần về 0.
- Sau khi duyệt hết ảnh, nếu còn từ hai shot thiếu clip, có thể tạo tuần tự với trần 0 credit. Giữ tab mở. Dừng sau clip này vẫn lưu clip đang chạy. Tải lại để tiếp tục từ các shot chưa có clip. Nếu giá không phù hợp, kiểm tra Google Flow trước khi thử lại.
- Có thể tải MP4 riêng cho từng shot. Duyệt và lưu để xuất MP4 dọc tối đa 10 phút, có thể mở lại trang để tải tệp.
- Còn mở việc nhập link hoặc video mẫu, phân tích template, hội thoại chỉnh ảnh, kế thừa mặc định kênh, kiểm chứng giọng ElevenLabs thật và xuất trên 10 phút. Bảng sau là mục tiêu, không phải danh sách khả năng đã phát hành.

## Luồng và quyết định của người dùng

| Màn hình | Hệ thống chuẩn bị | Người dùng quyết định |
|---|---|---|
| Trang đầu | Dự án gần đây, phong cách và ô nhập lớn | Chủ đề, bài, liên kết, tệp hoặc chiến dịch |
| Đề xuất | Hướng kể ưu tiên, lựa chọn khác, thời lượng dự kiến | Chốt hướng kể, sửa thời lượng nếu cần |
| Kịch bản | Lời liền mạch, cảnh và timeline cùng dùng một bản dữ liệu | Duyệt nội dung và phạm vi tự tạo ảnh |
| Phân cảnh | Tạo ảnh còn thiếu theo hồ sơ series. Đề xuất ảnh tĩnh hoặc clip dựa trên lời kể và chi phí | Duyệt, sửa tự nhiên, xem prompt, chọn tham chiếu hoặc quay lại bản trước |
| Dựng phim | Căn lời đọc, ảnh và phụ đề. Đề xuất chuyển cảnh, âm thanh, logo | Xem trước, mở chỉnh sửa nâng cao khi cần |
| Phân phối | Chuẩn bị caption, tiêu đề, hashtag | Tải MP4, lưu thư viện hoặc chuyển chờ duyệt, chọn lịch và kênh |

## Kiến trúc dự kiến

- Toàn màn hình với nút về NextSocial. Trợ lý bên trái, nội dung ở giữa, timeline bên dưới. Trên điện thoại xếp dọc. Chỉ hiện thông số của cảnh đang sửa. Chuyển chế độ không tạo bản sao kịch bản.
- Dùng ID dự án và revision của bài hiện có. Tách trạng thái giao diện khỏi bản lưu. Mỗi shot giữ ID ổn định, lời, thời lượng, ảnh, clip, trạng thái duyệt. Không ghép ảnh theo vị trí sau sắp xếp lại.
- Kênh → series → tập. Chụp lại cấu hình khi tạo tập. Chỉ áp dụng thay đổi ngược về series khi có yêu cầu. Video mẫu dùng để rút đặc điểm và nhịp dựng, sau đó người dùng duyệt template.
- AI Gateway chọn model theo nhiệm vụ. Hàng đợi ảnh chỉ chạy sau khi có đồng ý phù hợp, dừng khi không xác nhận được giá 0 credit. Tách tạo clip và đăng thật thành quyết định riêng. Lưu từng kết quả, hiện lỗi theo cảnh, thử lại phần thiếu.
- Giữ đường xuất 60 giây cũ trong khi phát triển S09–S12. Chỉ bật xuất dài khi API, worker và kiểm thử đã sẵn sàng.

## Ranh giới bản thử

Prototype sử dụng 6 ảnh cà phê có sẵn tại .local/g03-2912. Bộ ảnh mẫu và lời kể cố định để đánh giá bố cục. Dữ liệu chỉ sống trong tab. Không phân tích tệp, tạo AI, xuất video, phát âm thanh hay gửi lịch. Các lựa chọn nguồn, chỉnh ảnh, dựng và xuất là mẫu giao diện. Sáu cảnh là kích thước bộ mẫu, không phải giới hạn thiết kế.

## Ghi chú thiết kế gốc

Kiểm tra thứ tự các bước, độ lớn của ảnh, vị trí trợ lý và timeline, thao tác duyệt hàng loạt, cách quay lại sửa từng cảnh. Giữ bản thử HTML để đối chiếu với ứng dụng.
