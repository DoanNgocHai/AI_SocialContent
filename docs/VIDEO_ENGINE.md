# Video Engine — MVP và nâng cao

## 31/12/2026 · TEP-14 đến TEP-16 · Cảnh nói 10 giây

Trên Chrome localhost, mở Hồ sơ series của tập 2D có nhân vật đã duyệt bảng. Trong Góc nhìn và biểu cảm → Khẩu hình và xuất MP4, chọn khung có nhân vật chính, dùng giọng của khung hoặc nhập lời và chọn tệp cục bộ dài 0,5–10 giây. Khi thiết kế nhân vật ngoài tập chỉ có chế độ thử cục bộ. Trình duyệt xác minh SHA-256 và thời lượng giọng lấy từ bảng. Đổi khung làm mất bản xem thử trước đó.

Với series curious, chỉ dẫn AI của topic và sequence yêu cầu motion bắt đầu bằng Wave., Blink., Tilt., Raise., Point. hoặc Rest. Trình thử chỉ đọc sáu lựa chọn này. Khi thiếu chỉ dẫn hợp lệ, lời kể gợi ý động tác theo quy tắc cục bộ. Đổi tay trong Động tác của khung sẽ lưu trên trình duyệt theo workspace, bảng, ảnh, dự án và khung. Chọn lại dòng đầu để xóa thay đổi. Không sửa nội dung motion của dự án.

Phát và tua để kiểm tra mí mắt, khẩu hình, tay và phụ kiện. Chỉnh độ mở hoặc trễ ±500 ms, chỉnh tâm miệng với nhân vật tách lớp nếu cần. Độ trễ dương làm miệng chuyển động muộn hơn. Mọi thay đổi về lời, động tác, khớp hoặc âm thanh đều cần duyệt lại. Chọn Duyệt khẩu hình và động tác → Xuất MP4 có giọng → Tải MP4. Bản thử dài 10 giây, phần sau giọng giữ im lặng. Xuất tại máy bằng H.264 và AAC hoặc Opus tùy trình duyệt. Tệp và giọng thử không tải lên máy chủ. Chưa tự gắn MP4 vào tập. Khẩu hình là ước lượng từ âm lượng và nguyên âm, chưa căn chỉnh âm vị riêng.

## 30/12/2026 · TEP-12 và TEP-13 · Thử chuyển động hai chân

Trong Studio local, mở Góc nhìn và biểu cảm trên nhân vật có bảng đã duyệt. Mướp giữ lớp vẽ riêng theo mã SHA-256. Với bảng khác, front-model.ts đọc ô đầu của lưới 2 × 3 dọc 9:16 trên máy. Thuật toán đo khoảng trống và đường biên, tách đầu, thân, hai chân, hai cánh tay và hai cẳng tay. Màu gần khớp được dùng để bù phần khuất nhỏ. Hai tâm mắt điều khiển mí. Kiểm tra tư thế gốc, chỉnh từng điểm rồi xem ở biên độ lớn trước khi lưu. Trình duyệt giữ 10 phiên bản theo phạm vi workspace, ảnh và bảng.

Chỉ áp dụng cho góc chính diện thấy rõ cổ, tay tách thân, chân rời nhau, nền trơn. Chưa tách riêng đuôi, tóc và phụ kiện chồng chi, chưa phục hồi vùng khuất lớn. Nếu thấy đường cắt sai, giữ bản gốc. Chỉ hướng là duỗi cánh tay theo hướng, chưa đổi hình ngón tay. Hành động trong trình thử chưa điều khiển video của tập.

Dùng Node 24 và Chrome. Chạy pnpm test:tep, node tests/integration/biped.mjs --video và node scripts/muop-preview.mjs --pair theo thứ tự. Cần FFmpeg cho video. Mở .local/tep-test/muop-rig/shared.html hoặc shared.mp4. Robot là ảnh thử do mã kiểm thử vẽ ở ô đầu, không phải bảng đã duyệt của người dùng.

## 30/12/2026 · TEP-12 · Bộ khớp thử nghiệm của Mướp

Chủ dự án đã duyệt bảng Mướp gồm góc nghiêng phải. Studio đã lưu và đọc lại trạng thái duyệt. Góc chính diện được vẽ lại thủ công bằng các lớp Canvas, có chín điểm điều khiển và vòng thử 6 giây. Trong Studio 33006, tải lại đúng .local/tep-test/muop-flow.png, chọn mẫu và mở Góc nhìn và biểu cảm. Trình chỉnh khớp chỉ xuất hiện với bảng Mướp đã duyệt. Giữ 10 phiên bản gần nhất trên trình duyệt, theo workspace, ảnh và phiên bản bộ khớp.

TEP-12 mới đạt mẫu chính diện của Mướp. Chưa tự động tách lớp hoặc suy ra khớp từ ảnh tùy ý. Cần kiểm chứng nhân vật thứ hai và các góc khác trước khi coi chuyển động dùng chung đã hoàn thành. Chưa ghép lời và chưa đưa hiệu chỉnh vào luồng dựng tập.

## 30/12/2026 · TEP-11 · Bảng góc nhìn và biểu cảm

Trên Studio 33006, chọn nhân vật có ảnh trong Tự thiết kế nhân vật hoặc mở Hồ sơ series trong tập 2D. Mở Góc nhìn và biểu cảm để so sánh với ảnh gốc. Chủ workspace xác nhận gửi một JPEG tham chiếu cùng mô tả bố cục tới Flow. Chỉ tạo khi giao diện báo x1 và 0 credit. Có thể tải PNG, bỏ bản xem thử hoặc duyệt. Chỉ thay bảng cũ sau khi duyệt.

Dùng scripts/start-tep-flow.ps1 và đúng thư mục riêng của ns-check. Dịch vụ giữ PNG trong jobs, lưu liên kết bản chờ và bản duyệt trong sheets theo workspace và SHA-256 của ảnh tham chiếu. Mở lại đúng ảnh để đọc bảng mà không gửi lại Flow. Bỏ bản xem thử chỉ gỡ liên kết chờ, không xóa PNG. Khi đổi máy hoặc ảnh được mã hóa lại, mã ảnh có thể thay đổi.

Đã tạo đúng một bảng thật cho Mướp với Flow báo 0 credit. Ảnh gốc .local/tep-test/muop-flow.png và kết quả .local/tep-test/muop-sheet.png (1530×2720). Có 3 góc toàn thân, cười, ngạc nhiên và suy nghĩ. Hình nghiêng quay phải dù prompt yêu cầu trái. Bảng đã được duyệt ở bước TEP-12.

## 30/12/2026 · TEP-09 · Ảnh nhân vật Google Flow

Studio 127.0.0.1:33006 → Hoạt hình 2D · Tự thiết kế nhân vật → đặt tên, mô tả → Tạo 1 mẫu bằng Google Flow · 0 credit. Xem prompt rồi xác nhận. Mỗi lần chỉ tạo một ảnh. Dùng mẫu để gắn vào nháp, tạo phân cảnh để lưu. Chỉ gửi mô tả và chỉ dẫn 2D. Chưa gửi chân dung để chỉnh sửa và chưa dùng Flow cho chuyển động.

Sau khi khởi động lại máy chạy `./scripts/start-tep-flow.ps1` với gflow-cli 0.124.0 và hồ sơ ns-check trong thư mục riêng. Cần .local/tep-test/editorial.workspace như phần CLI. Bộ kết nối 127.0.0.1:44413 kiểm tra origin, host, workspace và phiên OWNER tại API 44006. Chỉ nhận yêu cầu ảnh đơn, slot 0, limit 0. Kiểm tra giá 0 credit và x1 hai lần trước khi gửi. Khi lỗi, kiểm tra Flow trước khi thử lại.

Đã chạy một lượt thật theo yêu cầu qua Chrome trên Studio local. Ảnh Mướp toàn thân có kính xanh, khăn vàng và túi đeo chéo. PNG 1530×2720 tại .local/tep-test/muop-flow.png. Đã chọn được mẫu, chưa lưu vào dự án. Đạt typecheck web, build Docker và 19 test_service/test_video_batch ngoại tuyến. Chưa chạy CI hay phát hành.

## 30/12/2026 · TEP-06 · Tép 2D theo lời đọc

Studio ưu tiên Dựng 2D theo lời · Trên máy cho Tép. Dùng Chrome, Canvas và WebCodecs cho từng cảnh, worker FFmpeg ghép video với lời. Hướng dẫn và điều kiện thử ở [TEP-06](project/TEP_HANDOFF.md). Các mục Flow bên dưới là tùy chọn riêng.

## 29/12/2026 · S13 · Flow trên timeline linh hoạt

Dùng chung hàng đợi ảnh và clip. Trước khi gửi clip, kiểm tra revision, ID shot, duyệt ảnh, chỉ dẫn và SHA-256 của ảnh. Nếu chưa có motion, gợi ý chuyển động nhẹ theo ảnh. Không thêm lời kể vào prompt mặc định. Sau khi nhận MP4, chuẩn hóa qua API clip và lưu ngay một revision. Xung đột phiên bản làm dừng hàng đợi.

## 29/12/2026 · S11–S12 · Clip và xuất MP4 dọc

Worker ns-board nhận ID, đọc lại revision bất biến, quyền, version và hash tài nguyên. Cần ảnh đã duyệt cho từng shot. Dùng clip nếu có và ảnh tĩnh nếu người dùng xác nhận. Clip bỏ tiếng gốc, cắt hoặc giữ khung cuối theo durationMs. PCM được đệm im lặng tới mili giây, số khung lấy hiệu giữa hai mốc làm tròn ở 30 fps. Ghép H.264 dọc 720×1280, AAC và phụ đề mềm mov_text theo shot. FFprobe kiểm số khung và thời lượng trước khi lưu. Giới hạn 10 phút, 128 MiB. Thử lại từ đầu, chưa lưu checkpoint từng shot. Có thể cần dọn thư mục tạm nếu worker bị dừng cưỡng bức. Không chuyển tự động sang lịch đăng.

## 29/12/2026 · S10 · Bản thu theo shot

Timeline linh hoạt phát bản thu theo sự kiện ended. Shot chưa có giọng chạy im lặng theo durationMs. Thay lời, gộp hoặc tách làm mất liên kết bản thu của shot thay đổi. Manifest mang voiceDigest tùy chọn. Chưa tích hợp TTS cho timeline dài, chưa ghép ra MP4 dài.

## 29/12/2026 · S09 · Dữ liệu cảnh đã duyệt

Trong Ảnh phân cảnh, duyệt tất cả ảnh, lưu bản rồi chọn Tải danh sách cảnh đã duyệt. JSON này chỉ gồm dữ liệu dùng cho bước dựng, thời lượng tạm tính và digest ảnh. Bản tải timeline JSON hiện có phục vụ biên tập, kể cả khi chưa xong. Cần xác minh lại quyền, phiên bản và tài nguyên khi worker nhận lệnh. Chưa tạo job hoặc xuất MP4 dài.

## 29/12/2026 · S07–S08 · Tạo và duyệt ảnh phân cảnh

Kịch bản → Phân cảnh linh hoạt → Ảnh phân cảnh. Chọn tạo một ảnh hoặc tất cả ảnh thiếu. Xác nhận gửi mô tả và dữ liệu series tới Google Flow ở giá 0 credit. Mở tab tới khi xong. Ứng dụng gọi gflow-cli local tuần tự với UUID riêng từng lượt, xoay vòng sáu slot vận chuyển và gắn ảnh theo ID shot. Prompt tối đa 1.600 ký tự. Ảnh lưu JPEG 720×1280 cắt giữa. Mỗi ảnh lưu thành bản mới. Khi lỗi, kiểm tra Flow trước khi thử lại để tránh tạo trùng tác vụ chưa trả về. Dừng sau ảnh hiện tại hoặc tải lại và chọn các ảnh còn thiếu.

Chọn ảnh để sửa chỉ dẫn, tạo lại, đổi về ảnh trước hoặc duyệt. Lưu phân cảnh để giữ trạng thái duyệt. Khi thay prompt, cần duyệt lại. Ảnh phân cảnh linh hoạt chưa chuyển tới pipeline MP4 6 cảnh.

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

Trong Phân cảnh linh hoạt, mở Hồ sơ series và chọn mẫu hoặc dùng lại hồ sơ đã lưu trên kênh. Đặt tên khác nếu muốn tạo biến thể. Lưu phân cảnh để tập khác có thể chọn sau khi mở lại. Hồ sơ trống tên chỉ nằm trong tập. Đổi hồ sơ không viết lại các mô tả đã có. Mở Prompt ảnh của từng shot để sao chép. Timeline JSON v2 thêm series và imagePrompt cho từng shot. Trạng thái chuyển động chỉ được nối trong cùng cảnh và chương. Chưa gửi tự động sang Flow.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

Bản phân cảnh linh hoạt giữ lời kể và thứ tự cú máy. Các cú máy liên tiếp cùng chương và tên cảnh được nhóm lại. Thời lượng dự kiến theo nhịp đọc, chỉnh được 0,5–120 giây mỗi cú máy. Bản xem trước phát lời kể dạng chữ theo thời gian. Chia nhanh chạy tại máy. Luồng tạo media và render hiện vẫn dùng bản 6 cảnh.

## AI-06 · 29/12/2026 · Ảnh theo mạch kể

Đạo diễn AI dựa vào bài và lời kể để xác định hành động, chi tiết nối cảnh và trạng thái đạo cụ. Mặc định ưu tiên ảnh đời thường nếu không có yêu cầu mỹ thuật riêng. Trong Ảnh và Flow, chỉnh toàn bộ mô tả ở Chi tiết ảnh Flow, sửa nhận dạng chung tại Phong cách và góc máy, kiểm tra Xem prompt ảnh gửi sang Flow. Viết lại mô tả ngắn bằng AI thay cả phần chi tiết sau xác nhận. Dữ liệu lưu cũ vẫn dùng hai trường 135 và 500 ký tự. Chỉ khi chọn gửi kèm lời đọc, Flow mới nhận thêm lời cảnh hiện tại và cảnh liền trước có sẵn. Không lưu lựa chọn chia sẻ vào kế hoạch. Lượt tự động mới sau duyệt mặc định tắt chia sẻ.

Đã kiểm tra bằng Node 24 với `node tests/integration/story-images.mjs` và ai-browser.mjs trên DB riêng với các bộ cờ `--board --example --prompt`, `--flow-image`, `--flow-cli --flow-files --studio-layout`. Đạt 72 tổ hợp phong cách và góc máy, kiểm tra dữ liệu gửi, viết lại không sót đuôi, hàng đợi, duyệt ảnh và từ chối video. Dùng phản hồi thử, chưa đánh giá chất lượng hình thật từ prompt mới. Không có ảnh tham chiếu để khóa nhận dạng giữa các lượt.

### Ví dụ minh họa · Chiếc vali

Hai chị em cùng nhớ nhầm một chi tiết. Đây là ví dụ hư cấu về ký ức chung, không đủ để kết luận về cả cộng đồng. Đặc điểm chung gồm hai chị em mặc áo xanh đậm và ô liu, bàn gỗ sồi, album da nâu, ánh sáng chiều từ cửa sổ bên trái.

| Cảnh | Lời kể | Khoảnh khắc cần thấy |
| --- | --- | --- |
| 1 | Tôi đố chị nhớ chiếc vali nhà mình ngày ấy màu gì. | Hai chị em ngồi đối diện, album còn đóng, thẻ màu ở giữa. |
| 2 | Tôi chọn màu đỏ rồi úp thẻ xuống. | Cận tay áo xanh đang lật thẻ đỏ, thẻ còn lại nằm trên bàn. |
| 3 | Chị cũng chọn đỏ. Tôi cứ nghĩ mình nhớ đúng. | Hai thẻ đỏ vừa lật ngửa, album vẫn đóng bên phải. |
| 4 | Đến khi mở album, cả hai mới nhìn nhau. | Góc qua vai, chị áo ô liu lật bìa, hai thẻ vẫn trên bàn. |
| 5 | Trong ảnh, chiếc vali màu vàng. | Cận tấm ảnh gia đình cũ với vali vàng, mép thẻ đỏ bên ngoài ảnh. |
| 6 | Từ đó, trước khi kể lại, tôi tìm ảnh gốc để kiểm tra. | Khung rộng như đầu, album đang mở, hai người chỉ vào cùng một tấm ảnh. |

Ví dụ mô tả ảnh cảnh 3 bằng tiếng Anh

> Two red color swatches lie face up side by side on the oak table. The sister in an olive shirt rests two fingertips on the second card. Across from her, the woman in navy gives a small nod. The closed brown photo album remains on the right. Soft daylight from the left. Medium shot at seated eye level.

## 29/12/2026 · G03–G06 · Google Flow local

Trên máy Windows đã chuẩn bị, `scripts/start-local-https.ps1` gọi `scripts/start-gflow.ps1` khi có venv riêng trong `%LOCALAPPDATA%\NextSocial-Flow-Check`. Yêu cầu thư mục có ACL riêng, gflow-cli 0.124.0 và hồ sơ ns-check đăng nhập sẵn. Không tự cài CLI hoặc sao chép phiên Google. Dùng https://localhost:44409, tải lại Studio sau khi dịch vụ sẵn sàng. Nếu tiến trình đã chạy, lệnh khởi động không nạp lại mã mới.

Ảnh chạy tuần tự theo cảnh, chỉ gửi khi đọc được giá 0 và x1. Duyệt bộ ảnh trước khi gửi từng clip. Video mặc định 0, có thể chọn trần 10, 20 hoặc 50 credit và xác nhận từng lần. Dừng hàng đợi không thu hồi yêu cầu Google đã nhận. Kiểm tra Flow trước khi thử lại.

## 28/12 · Nhận ảnh thật và hỗ trợ gửi trên Windows 1.8.3

Giữ Studio đang mở cho đến khi lưu bản dựng. Lưu chỉ dẫn không lưu bộ ảnh. Lần chạy mới cần tải lại tiện ích 1.8.3 và Studio. Ghim N, cho phép tiện ích trên flow.google.com. Trên Windows, chạy `powershell.exe -File .\tools\flow-bridge\flow-windows.ps1` từ gốc dự án trước khi chọn Tạo … ảnh bằng credit Flow. Giữ tab dự án Google Flow tiếng Việt ở phía trước. Công cụ đọc điều khiển Chrome qua Windows UI Automation, chọn Gửi qua Windows rồi bấm Bắt đầu tạo khi tiện ích xác nhận điều kiện, tối đa một lần mỗi cảnh trong cùng lượt và cùng dự án. Không chạy hai bản song song. Ctrl+C thoát công cụ, Dừng tạo ảnh trong Studio dừng hàng đợi. Nếu không thấy quyền hoặc tín hiệu, kiểm tra Flow trước khi thao tác thêm. Không tự mua credit.

## 28/12 · Google Flow 1.8.2 và prompt nhiều dòng

Tiện ích 1.8.2 giữ ranh giới dòng trong ProseMirror khi so khớp prompt, dừng khi nội dung khác thay vì mở lại cài đặt. Hỗ trợ ảnh có nhãn chung khi chỉ có một ảnh dọc mới và một mô tả mới khớp trong cùng danh sách Flow. Lưu bản dựng trước khi tải lại tiện ích và Studio.

## 28/12 · Flow 1.8.1 đọc bảng cài đặt ảnh

Lưu bản dựng, tải lại tiện ích 1.8.1 trong chrome://extensions và tải lại Studio. Khi dùng credit Flow, tiện ích thử mở cài đặt tối đa ba lần, cách nhau ít nhất 2,4 giây. Nếu quá ba lần, mở cài đặt cạnh Tác nhân Flow trong cùng tab để tiếp tục. Khi bảng đã hiện, kiểm tra dòng trạng thái trong Studio để biết lựa chọn còn thiếu. Không tự gửi lại lệnh tạo ảnh.

## 28/12 · Flow 1.8.0 từ trang chủ tiếng Việt

Lưu bản dựng trước khi tải lại tiện ích NextSocial · Google Flow 1.8.0 và trang Studio. Chọn Tạo … ảnh bằng credit Flow. Giữ tab do tiện ích mở ở phía trước. Bản này tìm Dự án mới, tắt Tác nhân Flow khi đang bật, mở bảng cài đặt, chọn Hình ảnh, x1 và 9:16, điền ProseMirror, kiểm tra nút Bắt đầu tạo và báo bước hiện tại về Studio. Không chuyển quyền này cho nút 0 credit hoặc video.

## 28/12 · Ảnh bằng credit Flow 1.7.0

Lưu bản dựng, tải lại NextSocial · Google Flow 1.7.0 ở chrome://extensions rồi tải lại Studio. Trong Ảnh và Flow, bấm Tạo … ảnh bằng credit Flow cho các cảnh còn thiếu hoặc Tạo lại ảnh cảnh … bằng credit Flow cho một cảnh. Mỗi lần bấm chỉ cấp quyền cho các cảnh đó, tối đa 6 ảnh, mỗi cảnh một lần gửi x1. Chi phí theo model trên Flow, không đặt trần số credit và không tự mua. Dừng tạo ảnh không thu hồi yêu cầu đã gửi. Video vẫn cần xác nhận. AI Gateway giữ FREE_ONLY.

Dùng lại tab Flow trong cùng lượt credit. Nếu trang chủ chỉ có mũi tên, mở dự án ngay trong tab đã ghép. Tiện ích tìm và chọn các tùy chọn Ảnh, x1, 9:16 nếu nhận diện được. Chỉ gửi khi xác nhận đủ ba lựa chọn, prompt khớp và một nút gửi hợp lệ. Không gửi lại sau reload. Chỉ tự lấy một ảnh dọc mới khớp prompt trong alt hoặc data-prompt, nếu không khớp dùng Lấy ảnh về Studio.

## 28/12 · Khôi phục tab Flow 1.6.0

Lưu bản dựng trước khi tải lại. Trong chrome://extensions, tải lại NextSocial · Google Flow từ tools/flow-bridge, kiểm tra phiên bản 1.6.0 và quyền trên flow.google.com, sau đó tải lại Studio. Gửi một cảnh mới. Nếu bảng chưa hiện sau 6 giây, bấm N ngay tại tab Flow đó. OK nghĩa là bảng đã hiện, ! báo không khởi động được, ? báo tab thiếu phiên hoặc đã hết hạn. Chưa thử trên tài khoản thật. Quyền scripting và quyền máy chủ https://flow.google.com/* dùng để nạp lại flow.js tại khung chính của tab có phiên còn hạn. Không tự bấm nút tạo khi chưa xác định được 0 credit.

## 28/12 · Duyệt ảnh trước khi tạo video

Tiện ích 1.5.0 tự lấy kết quả trong hàng đợi kể cả khi người dùng tự bấm nút tạo ảnh được nhận diện trên Flow. Chỉ lấy một ảnh dọc mới có mô tả khớp trong alt hoặc data-prompt. Nếu không nhận diện được, chọn Lấy ảnh về Studio trên tiện ích. Giao diện hiển thị ảnh từng cảnh ngay khi nhận, chuẩn hóa JPEG 720 × 1280. Có thể tải tệp khác, thu phóng 100–200%, điều chỉnh vị trí và hoàn tác lần chỉnh gần nhất. Tạo lại một ảnh luôn chờ người dùng chọn thay hoặc giữ ảnh cũ. Thay ảnh sẽ gỡ clip liên quan sau xác nhận. Khi đủ bộ, chuyển sang chế độ video bằng nút duyệt bộ ảnh. Vẫn có thể gửi video riêng cho một cảnh có ảnh khi bộ ảnh chưa đầy đủ. Không tự gửi video.

## 28/12 · Tự động nhận ảnh Google Flow

Tiện ích 1.4.0 cho phép tự động ảnh theo một lượt duyệt. Người dùng chọn gửi mô tả các cảnh còn thiếu khi duyệt hoặc khởi động ngay tại Ảnh và Flow. Mỗi lượt tối đa sáu cảnh, mỗi cảnh một tab, tuần tự. Bỏ qua cảnh đã có ảnh, clip hoặc chưa có mô tả. Kiểm tra ID, prompt, trạng thái trước khi nhận. Tự bấm một lần khi có đúng một nút tạo ảnh trong vùng nhập, ghi rõ 0 credit và prompt khớp. Chỉ tự lấy một ảnh dọc mới khớp nguyên văn mô tả. Nếu không nhận diện được, dùng bảng tiện ích để kiểm tra thủ công. Dừng khi đổi bước, đổi dữ liệu đang xử lý, đóng tab Flow hoặc hết hạn chờ. Dừng trong Studio không thu hồi việc đã gửi. Video vẫn cần người dùng gửi và xác nhận riêng.

## Ảnh thành video theo từng cảnh · thiết kế 28/12/2026

### Tự điền trong tab Google Flow

Sau khi Studio mở tab, tiện ích tìm ô prompt trống có nhãn phù hợp trong 2 phút. Mở dự án và chọn đúng chế độ trong cùng tab. Với video, tiện ích thử thả ảnh một lần khi nhận ra vùng thêm khung đầu. Kiểm tra kết quả trực tiếp trên Flow. Có thể dừng tự điền hoặc chỉ định ô bằng nút thủ công. Nếu ảnh chưa xuất hiện, dùng Gắn ảnh đầu. Tiện ích không tự bấm Generate hoặc chọn kết quả thay người dùng.

### AI-15 · Tạo ảnh trước khi dựng clip

Trong **Sáng tạo với AI và Google Flow**, chọn cảnh và nhập mô tả ảnh ở mục 3 hoặc nhập **Chi tiết ảnh Flow** tại mục 4. Chọn phong cách cho bài, ghi những đặc điểm cần giữ giữa các cảnh và điều chỉnh góc máy nếu cần. Xem prompt trước khi chuyển. Chọn **Lưu chỉ dẫn của bài** để giữ cấu hình.

- Bấm **Tạo ảnh cảnh … với Flow**. Tab Flow nhận văn bản, không nhận ảnh gốc ở bước này. Trong dự án chọn tạo ảnh dọc 9:16, bấm **Điền prompt**, chọn ô trống, xem credit rồi tự bấm Generate.
- Bấm **Lấy ảnh về Studio** và chọn ảnh kết quả ở kích thước lớn. Nếu trang chặn đọc ảnh, tải ảnh và chọn tệp trong bảng. Chấp nhận JPEG, PNG, WebP tối đa 15 MiB. Studio chuẩn hóa ảnh theo khung dọc 720 × 1280 khi áp dụng. Thay ảnh sẽ bỏ clip gắn với ảnh cũ sau khi xác nhận.
- Viết chuyển động cho cảnh hoặc chọn **Gợi ý chuyển động cho cảnh còn trống**. Gợi ý dựa trên góc máy, không sửa chỉ dẫn đã nhập. Khi tạo video, xem lại ảnh đầu và chuyển động. Lưu 6 cảnh để giữ tài nguyên.

### AI-14 · Chuyển ảnh và nhận video bằng tiện ích Chrome

**Tiện ích 1.3.0**. Sau khi cập nhật, lưu bài và chỉ dẫn trước khi tải lại trang. Mở lại Flow từ Studio. Nhãn OK trên biểu tượng tiện ích ở tab Flow báo bảng đã nhận dữ liệu. Bấm biểu tượng để mở lại bảng. Nếu Studio chưa nhận xác nhận sau 12 giây, kiểm tra quyền chạy trên flow.google.com và tải lại đúng tab do Studio mở. Không tự tạo clip hoặc trừ credit.

1. Trong Chrome mở `chrome://extensions`, bật Chế độ dành cho nhà phát triển, chọn Tải tiện ích đã giải nén và trỏ tới `tools/flow-bridge` tại gốc dự án. Sau khi cập nhật tiện ích, bấm Tải lại ở thẻ tiện ích, lưu bài đang sửa và tải lại Studio.
2. Dùng https://localhost:44409, vào Nội dung và lịch → Studio. Mở **Sáng tạo với AI và Google Flow**, chọn cảnh đã có ảnh, nhập chỉ dẫn chuyển động hoặc bấm **Viết chuyển động**. Bấm **Tạo video cảnh … với Flow** và xác nhận. Giữ nguyên tab Studio.
3. Đăng nhập trực tiếp trên Google nếu cần. Trong cùng tab Flow được mở, vào dự án, chọn Video → Frames. Bấm **Gắn ảnh đầu** trên bảng NextSocial rồi bấm vùng **Add start frame**. Bấm **Điền prompt** rồi bấm ô prompt trống. Xem [hướng dẫn của Google](https://support.google.com/flow/answer/16353334). Kiểm tra ảnh, prompt, khung dọc 9:16, một đầu ra 3–10 giây và chi phí. Người dùng bấm Generate trong Flow nếu chấp nhận. Credit Flow tách khỏi FREE_ONLY của NextSocial.
4. Bấm **Lấy video về Studio**, bấm video vừa tạo và xác nhận. Nếu Flow chặn thao tác, dùng ảnh tải xuống và sao chép prompt trong bảng, tải MP4 từ Google và chọn tệp trong bảng hoặc mục MP4 cảnh. Xem lại clip trong Studio, bấm **Áp dụng clip**, xác nhận quyền và lưu 6 cảnh. Đổi cảnh không đổi đích nhận. Thay ảnh, prompt hoặc clip gốc sẽ chặn áp dụng kết quả cũ.
5. Tiện ích ghép hai tab trong một giờ, dùng chrome.storage.session và chỉ thao tác với localhost:44409 và flow.google.com. Đóng tab để kết thúc. Ngừng nhận clip trong Studio không hủy tác vụ ở Google. Không đọc cookie, không dùng API nội bộ của Flow hoặc gflow-cli. Thao tác tùy thuộc giao diện và chính sách trình duyệt của Google. Chưa kiểm chứng phiên đăng nhập thật.

### Nhập clip thủ công trong Studio

Chọn cảnh có ảnh. Dùng **Tải ảnh cho Flow** nếu cần ảnh tham chiếu. Người dùng tự thực hiện bước tạo video bên ngoài. Chọn **MP4 cảnh** để nhập tệp H.264 3–10 giây, tối đa 15 MiB. Có thể phối hợp ảnh và clip trong cùng bản dựng. Chọn **Quay về ảnh** để bỏ clip. Thay ảnh cũng bỏ clip. Kiểm tra quyền sử dụng, lưu, duyệt lại rồi xuất MP4.

Trình duyệt xem trước tệp cục bộ và gửi từng clip khi lưu. API chuẩn hóa 720 × 1280, 30 fps, cắt giữa, giữ khung cuối cho đủ 300 khung, bỏ tiếng gốc. Chỉ lưu bản chuẩn hóa trong StoryScene.motion. Cột clip vẫn là cache dựng có phụ đề. Khóa cảnh có thêm SHA-256 của motion khi có clip. Khóa cũ giữ nguyên. Worker dùng giọng Studio và kiểm tra tệp xuất. Mỗi phiên bản có thể tăng dung lượng DB khi sửa cảnh chứa clip. Xem [API](API_SPEC.md).

### Đề xuất tạo clip tự động, chưa triển khai

1. Người dùng chọn ảnh đã có quyền sử dụng, nhập chỉ dẫn chuyển động, chọn [model theo tác vụ](AI_GATEWAY.md), xem trước giá và xác nhận gửi dữ liệu. Chỉ gửi ảnh và chỉ dẫn cần thiết. Phân biệt ảnh tham chiếu với yêu cầu cố định khung đầu.
2. NestJS xác thực và lưu lượt chạy theo workspace, bài, phiên bản và cảnh. BullMQ chuyển ID lượt cho worker. Worker kiểm quyền, giữ hạn mức, gửi tác vụ, lưu ID ngoài và đối soát trước khi thử lại nếu mất phản hồi. Không gửi trùng lượt có thể tính phí.
3. Lưu clip gốc riêng theo ảnh, chỉ dẫn, model, thông số và lượt tạo. Kiểm tra tệp bằng ffprobe. Chuẩn hóa từng cảnh 10.000 ms, 720 × 1280, 30 fps. Dùng giọng và phụ đề Studio mặc định, tránh phát chồng tiếng. Chọn clip mới tạo revision cần duyệt lại. Kết quả đến muộn không được ghi đè bản đang sửa.
4. Sửa lời hoặc phụ đề chỉ dựng lại phần phụ thuộc. Đổi ảnh hoặc chuyển động cảnh 5 chỉ tạo lại clip cảnh 5 theo lệnh. Nếu lỗi giữ nguyên clip trước và năm cảnh còn lại. Kiểm tra T05–T06, chống gửi trùng và chặn video cloud trong FREE_ONLY.

Đối chiếu ngày 28/12/2026. Chưa tìm thấy API quản lý dự án trong [trợ giúp Google Flow](https://support.google.com/flow/answer/16353333). [Gemini Omni 1.2 Flash](https://aistudio.google.com/docs/omni) nhận ảnh, hỗ trợ 9:16 và 10 giây. [Giá](https://aistudio.google.com/docs/pricing#gemini-omni-1.2-flash) tính theo token, kiểm tra lại trước khi mở tuyến. [Google đã dừng Veo 3.1 Preview trên Gemini API](https://aistudio.google.com/docs/video). Không dùng ID preview cũ.

## A04 · Video dọc 60 giây trên máy local

### Thử một bản dựng

1. Trong workspace có kênh, mở **Nội dung và lịch**. Tạo hoặc chọn một nội dung. Tiêu đề và nội dung văn bản sẽ dùng cho caption đi kèm MP4.
2. Mở **Tạo video 60 giây trong Studio**, chọn **Tạo video 60 giây** rồi **Dùng mẫu cà phê sữa đá**. Có thể tự nhập sáu cảnh từ đầu. Mẫu dùng minh họa tự vẽ và giọng tổng hợp tiếng Việt eSpeak NG đã tạo sẵn, không cần tài khoản AI.
3. Chọn từng cảnh 01–06. Thay ảnh JPG, PNG hoặc WebP, bản thu mà trình duyệt giải mã được và phụ đề tối đa 112 ký tự. Ảnh được cắt giữa khung dọc. Mỗi tệp đầu vào tối đa 15 MiB. Mỗi bản thu dài 0,1–10 giây, phần dư của cảnh được để im lặng. Khi sửa lời, thay cả bản thu nếu cần. Phụ đề hiện suốt 10 giây của cảnh.
4. Dùng **Nghe cảnh này** hoặc **Xem thử 60 giây** để kiểm tra thứ tự và lời đọc. Bản xem thử dùng ảnh tĩnh. Tệp MP4 có chuyển động phóng nhẹ, chuyển sáng và phụ đề ghép vào hình. Xác nhận quyền sử dụng rồi **Lưu 6 cảnh**. Bản chưa lưu chỉ nằm trong trình duyệt.
5. Chọn **Mở nội dung, duyệt và đặt lịch**. Người có quyền duyệt bấm **Duyệt phiên bản**. Chọn kênh, giờ tương lai và **Lên lịch**. Mở **Xuất video và caption → Dựng video** để tải ngay. Worker cũng tự chuẩn bị tệp khi lịch đến hạn. Việc này không đăng lên nền tảng.
6. Để sửa riêng cảnh 5, chọn **Xem bản dựng 60 giây**, chọn cảnh 05 và thay tài nguyên hoặc phụ đề. Lưu thay đổi sẽ tạo phiên bản chờ duyệt, khóa bản tải cũ và yêu cầu đặt lịch lại. Nếu xuất lỗi, kiểm tra số cảnh báo lỗi rồi **Thử xuất lại**. Năm cảnh đã dựng đúng được dùng lại khi chỉ cảnh 5 thay đổi.

### Dữ liệu và giới hạn

- Hợp đồng [Film](../packages/contracts/src/video.ts) quy định sáu cảnh theo thứ tự. [Ví dụ mốc thời gian](../specs/fixtures/film-manifest.json) bao phủ 0–60.000 ms. Đồng hồ âm thanh khi xem thử và từng đoạn PCM khi ghép đều bắt đầu ở bội số 10 giây.
- `PlannedRevision.sceneKeys` trống giữ đường dựng thẻ chữ cũ. Sáu khóa trỏ đến `StoryScene` theo workspace, nội dung và SHA-256 của tài nguyên đã chuẩn hóa, tên nguồn, phụ đề và công thức. Chỉ ghi thêm nguồn hoặc dùng lại cảnh cũ. Lưu người xác nhận đầu tiên và thời điểm, ghi audit khi có phiên bản mới. Không tự xác minh bản quyền.
- [Worker](../apps/worker/src/jobs/render-film.ts) kiểm tra lại quyền và phiên bản trước mỗi cảnh. Cache H.264 gắn với công thức và bản FFmpeg, kiểm tra checksum khi dùng lại. Mỗi clip có 300 khung hình. Sau khi ghép video và mã hóa AAC, ffprobe kiểm MP4 dọc 720 × 1280, 30 fps, 1.800 khung hình, 60 giây ± 1 khung và tối đa 14,4 MB. Thư mục tạm được dọn sau tác vụ.
- Nguồn, clip và tệp chuẩn bị theo lịch lưu trong PostgreSQL. Nguồn và clip còn đến khi xóa nội dung tương ứng. Chưa có chính sách tự dọn theo tuổi hoặc hạn mức lưu trữ. Tệp xuất tay giữ theo cấu hình BullMQ (tối đa 30 job hoàn tất, tuổi 3.600 giây, thu dọn khi job khác hoàn tất). Tải tệp cần phiên và lịch hợp lệ. Cần đánh giá lưu trữ trước khi dựng hàng loạt.
- Giới hạn A04 là một mẫu cố định. [Bản mở rộng AI](AI_GATEWAY.md) đã bổ sung tạo ảnh và đọc lời theo văn bản nhập. Chưa có căn từng từ, dựng trước 7 ngày hay đăng tự động.

## Định hướng ban đầu

MVP nhận revision bất biến, scenes theo ordinal, durationMs tổng 60000, asset có quyền, subtitle cues và giọng đọc được phép. Ưu tiên image + movement nhẹ + giọng có sẵn (không gọi AI thật khi chưa cấp phép). Render task chứa workspaceId, revisionId, inputHash, storage refs; không chứa secret. Worker resolve đúng tenant, checksum; giữ artifact bản cuối và intermediate cache theo config.
- 9:16, target 1080x1920 hoặc 720x1280 cấu hình, MP4 H.264/AAC, 30fps đề xuất; kiểm tra media requirements của connector từng đích, không giả tất cả cùng chuẩn.
- FFmpeg spawn args array, không shell interpolation. Giới hạn CPU/RAM/time/files; ffprobe kiểm duration, resolution, audio/video track. Subtitle timing <= duration; bản audio vượt cảnh yêu cầu điều chỉnh/chờ duyệt.
- Chỉ rerender scene thay đổi và composite phụ thuộc nếu hash khác. Artifact immutability: key tenant/revision/hash; log version FFmpeg. Render fail ghi retryable/nonretryable.
- Hybrid adapter P4+ cho text-to-video, image-to-video, stock, template, avatar; chọn theo capability và cost policy tới từng cảnh, không tự chuyển paid.
- Tài nguyên người dùng phải được cấp quyền. Lưu rights/source/retention; không tái tạo âm nhạc hoặc video protected thiếu quyền. Không sao chép giọng người thật khi thiếu quyền.
- P7 timeline version schema và AI edit preview; batch edits tạo revision mới; reapproval trước publish.
