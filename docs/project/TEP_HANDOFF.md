# Video Studio · Bàn giao hoạt hình Tép

## 31/12/2026 · Bàn giao TEP-12 đến TEP-16

**Mở trước** `.local/tep-test/muop-rig/studio-vi.mp4`. Đây là cảnh Mướp nói tiếng Việt tải từ Studio local, dài 10 giây, 720 × 1280, 30 fps, 300 khung hình H.264 và âm thanh AAC 48 kHz. Bản này xuất riêng một cảnh. Luồng ghép nhiều cảnh cho nhân vật tùy chỉnh còn mở.

| Mục | Đã kiểm chứng tại máy | Giới hạn cần nhớ |
|---|---|---|
| TEP-12 · Tách lớp và đặt khớp | Mướp dùng lớp vẽ riêng. Robot thử nghiệm dùng tám lớp, tám khớp và hai tâm mắt từ ô chính diện. | Cần nền trơn, cổ rõ, tay tách thân và chân tách nhau. Chưa kiểm chứng với bảng thật thứ hai. |
| TEP-13 · Động tác dùng chung | Mướp và Robot cùng chớp mắt, nghiêng đầu, giơ tay, vẫy tay và chỉ hướng. | Chỉ thử chính diện. Chưa tách riêng phụ kiện bị che trên mẫu mới. |
| TEP-14 · Khẩu hình | Dùng giọng Piper tiếng Việt, chỉnh độ mở và độ trễ, xem trước và duyệt lại sau khi sửa. | Ước lượng theo âm lượng và lời đọc. Cần người xem đánh giá độ tự nhiên. |
| TEP-15 · Đạo diễn | Kiểm tra bộ đọc sáu lựa chọn trong `motion`, gồm năm động tác và tư thế nghỉ. Có thể đổi theo khung. | Đã thử bằng dữ liệu mô phỏng. Chưa đánh giá lựa chọn của AI thật. |
| TEP-16 · Xuất MP4 | Đã thử hủy, xuất lại và tải MP4 từ web. | Tệp tải về máy, chưa tự gắn vào tập. |

### Mở lại bản mẫu

1. Mở [Studio local](http://127.0.0.1:33006) trong Chrome bằng tài khoản chủ workspace. Chọn Mướp đã lưu hoặc tải đúng `.local/tep-test/muop-flow.png` trong **Hoạt hình 2D → Tự thiết kế nhân vật**. Giữ nguyên ảnh để tìm lại bảng đã duyệt theo mã ảnh.
2. Mở **Góc nhìn và biểu cảm → Khẩu hình và xuất MP4**. Trong tập, chọn khung có Mướp và dùng giọng của khung. Để thử riêng, dùng `.local/tep-test/muop-rig/voice.wav` và lời trong [bài thử xuất video](../../tests/integration/performance.mjs).
3. Phát thử, kiểm tra mắt, vai, khăn và miệng ở đoạn nói, nghỉ và kết câu. Chỉnh lại nếu cần, chọn **Duyệt khẩu hình và động tác → Xuất MP4 có giọng → Tải MP4**.

Trình duyệt giữ tối đa 10 bản khớp và nhớ lựa chọn động tác thủ công theo khung. Hãy tải MP4 trước khi đổi khung hoặc đóng bản thử. Giọng thử, hiệu chỉnh miệng và trạng thái duyệt khẩu hình chỉ tồn tại trong phiên xem thử.

### Kiểm tra và tiếp tục

- Các tệp mẫu nằm trong `.local/tep-test/muop-rig/` trên máy hiện tại. `shared.html` dùng để thử cả hai nhân vật. `muop-vi.mp4` là bản xuất độc lập. SHA-256 của bản tải từ Studio `studio-vi.mp4` là `DF1CC93D4A183D4B75CA6E4ECB0D8194F5E0F2795189E4A56957812B469B37B1`.
- Xem [cách tái lập kiểm thử](../engineering/TESTING.md), [lệnh và kết quả local](PROGRESS.md) và [luồng dựng](../VIDEO_ENGINE.md). Đã dừng môi trường thử riêng 33007. Chưa chạy CI hoặc phát hành. Lần thử TEP-14 đến TEP-16 không gọi dịch vụ AI bên ngoài.
- Tiếp theo, duyệt cảm quan clip Mướp, kiểm tra một bảng nhân vật thật thứ hai và đối chiếu động tác do AI chọn với lời từng khung. Sau đó tích hợp các cảnh đã duyệt vào luồng ghép tập. Chỉ dùng tài khoản thật hoặc phát sinh chi phí trong phạm vi được phép.

## Lịch sử triển khai

## 30/12/2026 · TEP-12 · Ưu tiên sửa chuyển động Mướp

Giữ phạm vi ở Mướp chính diện đến khi chủ dự án đánh giá lại. Bản 2 vẽ cánh tay bằng nét liền, phối hợp vai và cổ tay, dùng mí mắt che đồng tử, giữ chân tại chỗ và cho tai, đuôi, khăn chuyển động lệch nhịp. Khi vào trình thử, mặc định ẩn điểm khớp. Bản cũ và clip mới nằm trong .local/tep-test/muop-rig. Xem muop-compare.mp4, muop-v2.mp4 hoặc muop-v2.html. Đây là vòng thử im lặng, chưa có khớp lời thoại hoặc góc xoay mới.

Đạt local với typecheck web, Biome mức lỗi, 44 bài hồi quy, node tests/integration/muop-rig.mjs --video và node scripts/muop-preview.mjs. Đo biên đế hai chân trong 181 tư thế với ngưỡng một pixel, khung đầu khớp mốc 6 giây và kiểm tra thay đổi góc khớp giữa hai khung liên tiếp. FFprobe báo H.264 720×960, 180 khung, 6 giây. Không gửi Flow, chưa chạy CI hoặc phát hành.

## 30/12/2026 · TEP-12 · Bộ khớp thử nghiệm của Mướp

Chủ dự án đã duyệt bảng Mướp gồm góc nghiêng phải. Studio đã lưu và đọc lại trạng thái duyệt. Góc chính diện được vẽ lại thủ công bằng các lớp Canvas, có chín điểm điều khiển và vòng thử 6 giây. Trong Studio 33006, tải lại đúng .local/tep-test/muop-flow.png, chọn mẫu và mở Góc nhìn và biểu cảm. Trình chỉnh khớp chỉ xuất hiện với bảng Mướp đã duyệt. Giữ 10 phiên bản gần nhất trên trình duyệt, theo workspace, ảnh và phiên bản bộ khớp.

Đạt typecheck web, Docker build, 44 kiểm thử hồi quy, node tests/integration/muop-rig.mjs --video và node scripts/muop-preview.mjs. FFprobe xác nhận H.264 720×960, 180 khung, 6 giây, không âm thanh. Bản xem tại .local/tep-test/muop-rig/muop-rig.mp4 và muop.html. Chrome đã kiểm tra chỉnh, lưu, tải lại trên Studio và HTML, ba độ rộng 390/820/1440, sáng và tối trên Studio. Chưa chạy CI hoặc phát hành.

TEP-12 mới đạt mẫu chính diện của Mướp. Chưa tự động tách lớp hoặc suy ra khớp từ ảnh tùy ý. Cần kiểm chứng nhân vật thứ hai và các góc khác trước khi coi chuyển động dùng chung đã hoàn thành. Chưa ghép lời và chưa đưa hiệu chỉnh vào luồng dựng tập.

## 30/12/2026 · TEP-11 · Bảng góc nhìn và biểu cảm

Trên Studio 33006, chọn nhân vật có ảnh trong Tự thiết kế nhân vật hoặc mở Hồ sơ series trong tập 2D. Mở Góc nhìn và biểu cảm để so sánh với ảnh gốc. Chủ workspace xác nhận gửi một JPEG tham chiếu cùng mô tả bố cục tới Flow. Chỉ tạo khi giao diện báo x1 và 0 credit. Có thể tải PNG, bỏ bản xem thử hoặc duyệt. Chỉ thay bảng cũ sau khi duyệt.

Dùng scripts/start-tep-flow.ps1 và đúng thư mục riêng của ns-check. Dịch vụ giữ PNG trong jobs, lưu liên kết bản chờ và bản duyệt trong sheets theo workspace và SHA-256 của ảnh tham chiếu. Mở lại đúng ảnh để đọc bảng mà không gửi lại Flow. Bỏ bản xem thử chỉ gỡ liên kết chờ, không xóa PNG. Khi đổi máy hoặc ảnh được mã hóa lại, mã ảnh có thể thay đổi.

Đã tạo đúng một bảng thật cho Mướp với Flow báo 0 credit. Ảnh gốc .local/tep-test/muop-flow.png và kết quả .local/tep-test/muop-sheet.png (1530×2720). Có 3 góc toàn thân, cười, ngạc nhiên và suy nghĩ. Hình nghiêng quay phải dù prompt yêu cầu trái. Bảng đã được duyệt ở bước TEP-12.

## 30/12/2026 · TEP-10 đến TEP-16 · Chuyển động dùng chung

Đã thống nhất dùng lại bộ xương và hành động theo cấu trúc cơ thể. Mỗi nhân vật cần bộ ảnh, lớp hình, điểm khớp và kiểm tra riêng. Lưu kết quả hiệu chỉnh theo nhân vật để tập sau dùng lại. Ưu tiên nhóm hai chân với Mướp và một nhân vật có tỷ lệ khác. Các nhóm bốn chân, có cánh, không chân và cấu trúc đặc biệt sẽ cần mẫu phù hợp sau khi kiểm chứng nhóm đầu tiên.

| Mục | Phạm vi | Kiểm chứng |
|---|---|---|
| TEP-10 | Thư viện nhân vật theo kênh | Chọn lại hồ sơ trước chủ đề, giữ ảnh và ID, không tạo ảnh lại |
| TEP-11 | Bộ góc nhìn và biểu cảm | So sánh mẫu với ảnh gốc, giữ tỷ lệ, màu, kính, khăn và túi. Người dùng duyệt trước khi đưa vào bộ chuyển động |
| TEP-12 | Lớp hình, khớp và bộ xương hai chân | Tách bộ phận, bổ sung vùng bị che, đề xuất khớp và cho phép sửa bằng tay. Lưu theo phiên bản |
| TEP-13 | Các động tác dùng chung | Chớp mắt, nghiêng đầu, giơ tay. Cùng một động tác dùng được cho hai nhân vật mà không viết riêng |
| TEP-14 | Khẩu hình theo giọng | Khớp nhịp nói, nghỉ và kết câu. Xem trước rồi duyệt hoặc chỉnh |
| TEP-15 | Chọn hành động theo kịch bản | AI chỉ chọn động tác được hỗ trợ. Cho phép đổi thủ công theo cảnh |
| TEP-16 | Kết xuất local | Dựng thử Mướp 10 giây có chớp mắt, nói, nghiêng đầu, giơ tay. Kiểm tra khớp, phụ kiện, chuyển động và đồng bộ âm thanh |

Flow dùng cho ảnh theo từng lượt xác nhận 0 credit. Dựng chuyển động và ghép video trên máy. Các phần TEP-13 đến TEP-16 là kế hoạch, chưa xác nhận khả năng tự động gắn khớp từ một ảnh tùy ý.

## 30/12/2026 · TEP-09 · Ảnh nhân vật Google Flow

Studio 127.0.0.1:33006 → Hoạt hình 2D · Tự thiết kế nhân vật → đặt tên, mô tả → Tạo 1 mẫu bằng Google Flow · 0 credit. Xem prompt rồi xác nhận. Mỗi lần chỉ tạo một ảnh. Dùng mẫu để gắn vào nháp, tạo phân cảnh để lưu. Chỉ gửi mô tả và chỉ dẫn 2D. Chưa gửi chân dung để chỉnh sửa và chưa dùng Flow cho chuyển động.

Sau khi khởi động lại máy chạy `./scripts/start-tep-flow.ps1` với gflow-cli 0.124.0 và hồ sơ ns-check trong thư mục riêng. Cần .local/tep-test/editorial.workspace như phần CLI. Bộ kết nối 127.0.0.1:44413 kiểm tra origin, host, workspace và phiên OWNER tại API 44006. Chỉ nhận yêu cầu ảnh đơn, slot 0, limit 0. Kiểm tra giá 0 credit và x1 hai lần trước khi gửi. Khi lỗi, kiểm tra Flow trước khi thử lại.

Đã chạy một lượt thật theo yêu cầu qua Chrome trên Studio local. Ảnh Mướp toàn thân có kính xanh, khăn vàng và túi đeo chéo. PNG 1530×2720 tại .local/tep-test/muop-flow.png. Đã chọn được mẫu, chưa lưu vào dự án. Đạt typecheck web, build Docker và 19 test_service/test_video_batch ngoại tuyến. Chưa chạy CI hay phát hành.

## 30/12/2026 · TEP-08 · Thiết kế nhân vật 2D

Trong Phong cách, chọn “Hoạt hình 2D · Tự thiết kế nhân vật”. Nhập tên và mô tả. Chọn tạo một ảnh bằng AI, tải JPG/PNG/WebP tối đa 8 MB hoặc chỉ dùng mô tả. Chọn mẫu trước khi nhập chủ đề. Bốn bản xem trước gần nhất chỉ ở trong bộ nhớ khi mở trình thiết kế. Bản đã chọn lưu với dự án khi tạo phân cảnh. Trong dự án 2D, mở Hồ sơ series → Đổi nhân vật, xác nhận rồi bấm “Lưu hồ sơ cùng phân cảnh”. Kiểm tra lại lời kể và mô tả cảnh cũ sau khi đổi.

Trước khi tạo dự án, Owner/Admin dùng studio-ai/playground. Trong dự án dùng studio-ai theo quyền trên item. Mỗi lần tạo cần xác nhận prompt, chỉ gửi mô tả kèm chỉ dẫn 2D, không gửi chân dung hay chủ đề. Dùng studioModel cho image và FREE_ONLY, không tự thử lại. Khi thiếu model, vẫn dùng được ảnh tải lên hoặc mô tả.

Nhân vật mới dùng làm tham chiếu và định hướng kịch bản. Bộ chuyển động local dựng sẵn vẫn dành riêng cho Tép. Cần kiểm tra chất lượng ảnh với model ảnh được cấu hình và được phép sử dụng. Chưa có bộ chuyển động tự tạo cho nhân vật mới.

Đạt typecheck web, pnpm test:tep, 44 kiểm thử hồi quy và node scripts/tep-test.mjs styles --clean. Chrome thử 390/820/1440 ở hai giao diện, hủy, hết quota, chọn mẫu, tải ảnh, lưu và mở lại với DB riêng. Ảnh trả về trong kiểm thử là fixture giả lập. Chưa gọi model thật, chạy CI hay phát hành.

## 30/12/2026 · TEP-07 · Chọn phong cách trước chủ đề

Chọn phong cách và kênh, nhập ý tưởng hoặc lời kể, rồi chọn “Tạo phân cảnh →”. Đổi phong cách giữ nguyên nội dung. “Hoạt hình 2D · Tép khám phá” lưu hồ sơ Tép, chân dung và bộ Giải thích hiện tượng (explain@1) vào bản nháp. Khi dùng chủ đề, xem dữ liệu và xác nhận ở bước “Viết kịch bản và chia cảnh”. Chân dung không nằm trong yêu cầu viết kịch bản.

Web local 33006 đã cập nhật. Khi kiểm tra, API Studio bật nhưng danh sách model cloud trống. Muốn viết tự động cần model văn bản khả dụng trong Cài đặt AI. Có thể dùng lời kể có sẵn. Phần gợi ý chủ đề theo phong cách còn mở.

Đạt local với typecheck web, 44 kiểm thử hồi quy, pnpm test:tep và node scripts/tep-test.mjs styles --clean trên 33007 (Chrome sáng/tối, 390/820/1440, lưu và mở lại, model giả lập). Trên 33006 đã kiểm tra chọn phong cách và phát MP4 Cốc nước đá 720×1280, 10 cảnh có giọng. Không gọi provider thật, chưa chạy CI hay phát hành.

## 30/12/2026 · Nghiệm thu TEP-01 đến TEP-06

Đã nghiệm thu local 6/6 mục trong bảng giao việc. TEP-01 đã chạy từ bản clone Git riêng không sao chép .local. Xem hướng dẫn --clean bên dưới. Báo cáo lịch sử trong các mục sau giữ thông tin theo từng lần chạy.

Ngày 30/12/2026. Chủ dự án chỉ định người nhận. Xem kết quả local bên dưới và tiêu chí gốc trong bảng. Registry 80 việc trong team/tasks.json chỉ lưu lịch sử. Không cần chia lại toàn bộ dự án.

## Bản Nhật Phong · Cốc nước đá

Sau khi chủ dự án đồng ý, Studio đã tạo 10 bản thu VieNeu V4, tổng thời lượng 40,42 giây. Kênh Tép khám phá · Local chỉ dùng trong mô phỏng. Dùng lại voiceDigest đã lưu khi dựng tiếp. Không tự gửi lại yêu cầu tạo giọng. Thư mục .local/tep-test/nhat-phong/ chứa bản MP4, timing.html và tệp âm thanh cục bộ. Không đưa chúng vào Git. Không đăng bài.

Đã chỉnh cách chia tiếng để ưu tiên khoảng lặng sau dấu câu. Với Nhật Phong, mức chênh tuyệt đối ở phân vị 90 giữa Studio và Whisper giảm từ 320 xuống 140 ms. Số mốc trên 100 ms giảm từ 46 xuống 33 trong 132 tiếng. Trong 107 tiếng của cảnh có Tép, 27 mốc trên 100 ms. Độ lệch lớn nhất còn 387 ms ở “mà” cảnh 6. Đây là đối chiếu hai ước lượng, cần nghe lại trước khi kết luận về độ khớp thực tế.

Để tạo lại báo cáo sau khi đã lưu PCM mono 16 kHz dưới dạng s0.pcm tới s9.pcm, dùng lệnh sau trong PowerShell. Không gọi dịch vụ giọng.

~~~powershell
docker run --rm --network none -v "$PWD/.local/models/whisper-small:/models/whisper-small:ro" -v "$PWD/.local/tep-test/nhat-phong:/voices:ro" -v "$PWD/reference/curious-character/dew/lines.json:/tmp/lines.json:ro" -v "$PWD/tests/integration/tep-alignment.py:/tmp/test.py:ro" ns-tep-worker:karaoke python3.11 -I /tmp/test.py --timing --pcm | Set-Content -Encoding ascii .local/tep-test/nhat-phong/word-timing.log
node tests/integration/tep-timing.mjs --nhat-phong
~~~

## Đang chạy được gì?

### TEP-06 · Dựng Tép 2D trên máy

Theo hướng chủ dự án chọn, ưu tiên dựng local. Không gọi Google Flow khi dựng Tép. Mở Chrome trên localhost hoặc HTTPS có WebCodecs H.264. Chọn Phân cảnh linh hoạt → Hoạt hình 2D · Nhân vật khám phá → Dùng mẫu Tép có sẵn → Thử 10 cảnh 2D · Cốc nước đá. Gắn lời đọc từng cảnh trước khi dựng nếu muốn miệng cử động theo tiếng. Trong Nguồn hoạt hình Tép giữ **Dựng 2D theo lời · Trên máy** và chọn **Dựng 10 cảnh Tép trên máy**. Xem từng clip, duyệt hai trang, lưu rồi xuất MP4.

Studio gợi ý trong 10 cảnh mẫu và 8 cử chỉ bằng quy tắc. Đổi thủ công ở Chọn động tác Tép cho khung này. Dựng hàng loạt chỉ điền khung trống có gợi ý. Sau khi thay bản thu, chọn Dựng lại khung này và duyệt lại. Chia cảnh dài hơn 10 giây. Để chạy luồng TEP-05 cũ, chọn Ưu tiên clip Tép dựng sẵn trước khi điền khung.

Canvas vẽ từng khung hình 720×1280 ở 30 fps. Nhịp động tác theo thời lượng cảnh, miệng theo lời kể và biên độ bản thu. Cảnh dưới 3 giây giữ hình cuối cho đủ chuẩn tải lên. Worker ghép theo thời lượng phân cảnh. Bộ nhớ đệm trong một lượt dùng ID, thời lượng, mã bản thu và lời kể nếu có tiếng. Source ở apps/web/features/studio/sequence/tep-art.js, tep-render.ts, tep-library.ts.

### Khẩu hình tiếng Việt

Trong chế độ dựng trên máy, tep-speech.ts tìm khoảng âm lượng thấp giữa các tiếng và ước lượng ranh giới theo thứ tự lời kể. Dáng tròn, rộng, mở và khép môi dựa vào chữ viết kết hợp biên độ. Tép gật nhẹ và nhướng mày theo nhịp nhấn. Khi lời quá dày, bộ dựng chỉ dùng âm lượng. Không có bản thu thì miệng giữ nét cười. Đây là ước lượng, chưa có mốc âm vị từ mô hình nhận dạng. Whisper chỉ căn từ cho phụ đề trong worker.

Khung xem trước động tác chưa dùng tiếng. Xem khẩu hình trên clip đã dựng. Đổi lời hoặc giọng thì lưu bản thu khớp lời rồi dựng lại cảnh và duyệt lại. Chạy node --test tests/integration/tep-speech.test.mjs để kiểm tra dáng môi, khoảng nghỉ và nhịp nhấn. Lệnh karaoke bên dưới dùng WAV Piper kể cả khi workspace cá nhân đã chọn nhà cung cấp khác.

### Thử lại

Dùng Node 24, Chrome, FFmpeg, ffprobe, worker và contracts đã build. Chuẩn bị Python 3.11 với piper-tts==1.3.0 trong môi trường riêng. Lần đầu tải trọng số giọng đã ghim bằng python scripts/ai-models.py --piper-only. Giọng Piper vi_VN-vais1000-medium dùng [VAIS 1000](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus) theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bài thử tổng hợp từng câu ngoại tuyến, đổi 16 kHz và thêm 200 ms nghỉ.

~~~powershell
node tests/integration/tep-gallery.mjs --dynamic
python -I tests/integration/tep-voice.py
node tests/integration/tep-gallery.mjs --vietnamese
~~~

Bài thứ ba dùng API và DB giả lập, worker thật. File ở .local/tep-test/tep-vi-local.mp4. Để thử toàn tuyến khi Compose sẵn sàng, chạy node scripts/tep-test.mjs up rồi node scripts/tep-test.mjs vietnamese. Lệnh dynamic dùng mẫu không lời. Không dùng tài khoản Google.

### Kết quả Compose ngày 30/12/2026

Sau khi khởi động lại Docker Desktop, Compose dùng lại image vừa build và volume thử. Cả 5 dịch vụ healthy. Lệnh node scripts/tep-test.mjs vietnamese đã tải 10 bản thu Piper qua API, dựng trong Chrome, duyệt, lưu, tải lại, xuất và xem trước MP4. Tệp .local/tep-test/tep-vi.mp4 có hình H.264, tiếng AAC và phụ đề mov_text bật tắt. tests/integration/tep-verify.mjs kiểm tra tín hiệu tiếng và văn bản phụ đề theo từng cảnh. Chưa đo độ chính xác phát âm hoặc căn từng từ.

### TEP-05 · Karaoke tiếng Việt trên Docker

Đã chạy đạt local 10/10 cảnh, 132 sự kiện sáng từ trên 30,102 giây âm thanh. Xem .local/tep-test/tep-karaoke.mp4 và ảnh tổng quan .local/tep-test/kar.jpg.

Dùng DB thử và WAV của TEP-06. Từ thư mục gốc chạy các lệnh khi các dịch vụ đã lên bằng node scripts/tep-test.mjs up. Lệnh tải mô hình dùng Python 3.11 và kiểm tra SHA-256 cả bốn tệp. Không gửi bản thu ra ngoài.

~~~powershell
py -3.11 -I scripts/ai-models.py --whisper-only
docker build --target karaoke -t ns-tep-worker:karaoke .
node scripts/tep-test.mjs karaoke
~~~

Compose chỉ thay worker của ns-tep-test, gắn thư mục Whisper ở chế độ đọc. Worker này tiếp tục phục vụ sau bài thử. Chạy lại node scripts/tep-test.mjs up để trở về worker rút gọn. Bản xuất đã lưu theo revision nên cần xuất trên bản lưu mới để thấy thay đổi. Tệp thử .local/tep-test/tep-karaoke.mp4 tách riêng khỏi tep-vi.mp4.

Bài thử đối chiếu phụ đề rời với kịch bản, kiểm tra tiếng và lấy 8 mẫu hình mỗi giây trong vùng chữ của từng cảnh. Yêu cầu ít nhất ba vị trí chữ vàng mỗi cảnh và phụ đề rời tắt mặc định. Kiểm tra này không đo độ lệch thời gian từng từ.

Để thử riêng bộ căn lời với 10 WAV, chạy trong PowerShell sau khi có image và mô hình.

~~~powershell
docker run --rm --network none -v "$PWD/.local/models/whisper-small:/models/whisper-small:ro" -v "$PWD/.local/tep-test/vi:/voices:ro" -v "$PWD/reference/curious-character/dew/lines.json:/tmp/lines.json:ro" -v "$PWD/tests/integration/tep-alignment.py:/tmp/test.py:ro" ns-tep-worker:karaoke python3.11 -I /tmp/test.py
~~~

Bài thử đếm sự kiện đổi màu và so sánh SHA-256 từng tệp ASS sau khi thay dấu câu ở cảnh đầu. Các nhãn trong bộ dựng động nằm phía trên vùng karaoke. Clip thư viện đã dựng sẵn và các video lưu trước đây vẫn giữ bố cục cũ.

### Đối chiếu mốc từng tiếng

Đối chiếu 132 tiếng của 10 cảnh Piper. Chênh lệch tuyệt đối giữa khung đầu Studio gán cho mỗi tiếng và mốc bắt đầu tô sáng Whisper có trung vị 67 ms, P90 120 ms, 20 mốc trên 100 ms trước khi cập nhật quy tắc ngắt câu, 19 sau cập nhật. Khi bật Chỉ cảnh có Tép, có 17/107 mốc trên 100 ms. Cảnh 7 và 8 minh họa bằng sơ đồ, chỉ có lời dẫn. Lớn nhất 287 ms ở chữ “thử” cảnh 3. Chưa có mốc chuẩn thủ công. Xem .local/tep-test/timing.html cùng thư mục với tep-karaoke.mp4.

Sau khi xuất karaoke, chạy trong PowerShell với cùng WAV, kịch bản và image worker. Nếu thay bản thu cần xuất lại video và tạo lại báo cáo.

~~~powershell
docker run --rm --network none -v "$PWD/.local/models/whisper-small:/models/whisper-small:ro" -v "$PWD/.local/tep-test/vi:/voices:ro" -v "$PWD/reference/curious-character/dew/lines.json:/tmp/lines.json:ro" -v "$PWD/tests/integration/tep-alignment.py:/tmp/test.py:ro" ns-tep-worker:karaoke python3.11 -I /tmp/test.py --timing | Set-Content -Encoding ascii .local/tep-test/word-timing.log
node tests/integration/tep-timing.mjs
~~~

Trang HTML dùng video cục bộ. Dữ liệu chi tiết trong .local/tep-test/timing.json. Số dương khi Studio bắt đầu trễ hơn Whisper. Tính cả tiếng đầu của mỗi cảnh. Khi có khoảng lặng đầu cảnh từ 80 ms, giữ chữ trắng đến khi tín hiệu vượt ngưỡng, có chừa thời gian tối thiểu để đọc từng tiếng. Mốc này căn theo bản thu, không phải mốc âm vị. Khung bắt đầu tiếng có thể là khép môi. Hai mốc là ước lượng của hai thuật toán, không thể kết luận bên nào đúng từ độ lệch này.

### Lịch sử thử Flow và thư viện TEP-05

Đã kiểm tra một cảnh thật qua gflow-cli 0.124.0 với ảnh 0.jpg. Veo Lite x1 báo 10 credit, vượt giới hạn 0 nên dừng trước khi gửi tạo clip. Không có video thật để so sánh. Tệp submitted trong thư mục thử là khóa tạo trước khi đọc báo giá, không chứng minh đã gửi. Không phát lại tự động. Hồ sơ riêng đã đăng nhập, chưa cấu hình HTTPS cho kết nối trực tiếp từ web thử.

Từ dự án trống, chọn Phân cảnh linh hoạt → Hoạt hình 2D · Nhân vật khám phá → Dùng mẫu Tép có sẵn → Thử 10 cảnh 2D · Cốc nước đá → Ưu tiên clip Tép dựng sẵn → Dùng 10 clip 2D · 0 credit. Xem từng clip, duyệt cả hai trang, lưu rồi xuất MP4. Bỏ qua giọng khi chạy thử ngoại tuyến. Xem [hướng dẫn tài nguyên](../../reference/curious-character/README.md).

Bản 18 clip đã được thử trên Docker với API, worker, Redis và PostgreSQL riêng. 10 clip của ví dụ và 8 động tác dùng chung là MP4 im lặng dựng sẵn. Gợi ý dùng từ khóa, tên vai và ảnh mẫu đã duyệt. Luồng hỗn hợp mới thử bằng Flow giả lập. Chưa có tính năng sinh hành động mới từ lời kể. Video mẫu, profile Google, mô hình giọng và cấu hình Docker cá nhân trong .local không đi theo Git.

## Bảng giao việc

| Mã | Mức | Người phụ trách đề xuất | Phụ thuộc | Đầu ra và điều kiện nghiệm thu |
|---|---|---|---|---|
| TEP-01 | P0 | Người nhận tích hợp | Không | Chạy từ clone sạch. Viết script tạo riêng môi trường ns_video_test và cấu hình Compose thử, không trỏ DB người dùng hay yêu cầu sao chép .local. Chạy được --tep và --tep-mixed không khóa AI. Ghi lệnh và kết quả. |
| TEP-02 | P0 | Dev A · Logic chọn cảnh | Không | Tách danh mục, quy tắc chọn mẫu và xử lý upload trong tep-library.ts. Đặt ID ổn định, giữ đường dẫn 0–13. Kiểm tra ít nhất ba chủ đề khác nhau. Cảnh không có Tép, nhiều người hoặc đổi địa điểm không được tự chèn Tép. Không khớp thì để trống. |
| TEP-03 | P1 | Dev B · Hoạt hình | Thống nhất ID với TEP-02 | Thêm 4 chuyển động dùng chung gồm suy nghĩ, bất ngờ, so sánh, chỉ tay. Mỗi mẫu có ảnh xem trước và clip dọc H.264 720×1280 dài 3–10 giây, tối đa 15 MiB. Không chữ riêng của tập, không âm thanh. Không thay tệp cũ. |
| TEP-04 | P1 | Dev A · Giao diện | TEP-02 | Ưu tiên clip có sẵn rồi mới đề nghị Flow cho phần thiếu. Hiện số cảnh theo từng nguồn, cho đổi gợi ý trước khi chạy lô. Không tự gửi Flow. Kiểm tra 390, 820, 1440 px, hai theme. |
| TEP-05 | P1 | Người nhận tích hợp | TEP-01, TEP-03, TEP-04 | Thử dừng, tiếp tục, hai tab sửa cùng dự án, bảo toàn clip đã có, duyệt, tải lại, xuất MP4. Kiểm tra thêm một tập có giọng bằng âm thanh fixture. Kiểm tra video dọc, thời lượng, phụ đề sáng theo từ và không gửi lặp. |
| TEP-06 | P2 | Người nhận tích hợp | TEP-05 | Đề xuất dựng động từ pose và thời lượng lời thay cho clip cố định. Làm bản thử một hành động ở 3 và 7 giây, đo thời gian và tài nguyên trước khi mở rộng. |

Một người làm lần lượt TEP-01 → 02 → 03 → 04 → 05 → 06. Nếu có hai người, A nhận cả tích hợp, B làm TEP-03 trên ID mới sau khi thống nhất danh mục. B có thể dựng động tác trong khi A làm TEP-01 và TEP-02. Mỗi người tự kiểm thử phần mình. Người khác review trước khi hợp nhất.

## Ranh giới sửa file

- Dev A quản lý [tep-library.ts](../../apps/web/features/studio/sequence/tep-library.ts), [sequence-gallery.tsx](../../apps/web/features/studio/sequence/sequence-gallery.tsx) và sequence-editor.tsx. Duy trì điều kiện kiểm tra revision, ảnh mẫu và quyền duyệt.
- Dev B quản lý [library.cjs](../../reference/curious-character/library.cjs), tep.js, thư mục dew và apps/web/public/studio/tep/. Script hiện từ chối ghi đè. Khi bổ sung mẫu, thêm tùy chọn chỉ dựng ID mới hoặc xuất sang thư mục tạm. Không đưa ảnh tài khoản thật vào public.
- Một người duy nhất cập nhật [ai-browser.mjs](../../tests/integration/ai-browser.mjs), [kiểm tra tài nguyên](../../tests/backend/tep-assets.test.mjs), package.json, lockfile và tài liệu chung. Nếu đổi ID, cập nhật test theo danh mục trong cùng đợt. Chưa cần migration cho các việc trên.

## TEP-01 · Chạy riêng khi đã có Studio trên máy

Dùng bản clone trống, cài thư viện và build theo mục bên dưới trước khi chạy Docker. Dùng cùng cờ --clean cho cả vòng kiểm thử. Script tạo .local/tep-clean/.env với mật khẩu và khóa phiên ngẫu nhiên. Project ns-tep-clean có volume riêng, không nạp vault.env. API và web dùng image do máy build. Cổng web 33007, API 44007, PostgreSQL 55437 và Redis 56382. Kiểm thử chạy Chrome với Flow giả lập. Không cần mô hình giọng, tài khoản hay token.

~~~powershell
node scripts/tep-test.mjs init --clean
node scripts/tep-test.mjs up --clean
node scripts/tep-test.mjs test --clean
node scripts/tep-test.mjs dynamic --clean
node scripts/tep-test.mjs down --clean
~~~

Chỉ dùng một bản --clean tại một thời điểm. Lệnh down giữ lại volume, cần giữ tệp .env tương ứng nếu muốn chạy lại. MP4 kiểm thử trong .local/tep-test của bản clone. Không chạy các lệnh thiếu --clean trên máy đang dùng ns-tep-test nếu cần giữ nguyên worker karaoke. Cần có Docker Desktop chạy Linux containers. Khi cài lần đầu, cần mạng để lấy gói và image nền.

## Kiểm tra sau khi nhận source

Dùng Node 24, pnpm 10.34.10 và Chrome. Lệnh đầu không cần dependencies. Tạo type Next trước typecheck trên clone mới.

~~~powershell
node --test tests/backend/tep-assets.test.mjs
pnpm install --frozen-lockfile
pnpm generate
pnpm --filter @ns/contracts build
pnpm --filter @ns/database build
pnpm --filter @ns/worker build
pnpm --filter @ns/web exec next typegen
pnpm --filter @ns/web typecheck
pnpm test:tep
~~~

TEP-02–04 đã triển khai local. ID 0–13 giữ nguyên. 14–17 lần lượt là suy nghĩ, bất ngờ, so sánh, chỉ tay. Chọn mẫu khác hoặc để trống tại từng khung trước khi áp dụng lô. Chỉ khung chưa có tài nguyên và chưa chọn mẫu nằm trong lô Flow. Đổi gợi ý chưa lưu chỉ có hiệu lực khi đang mở thư viện.

TEP-01 có script tạo .local/tep-test/.env, tự sinh mật khẩu và từ chối cấu hình khác. Dùng Docker Compose v2.40.3, project ns-tep-test, DB ns_video_test, cổng 55436, Redis 56381, API 44006, web 33006 trên 127.0.0.1. Không cần sao chép .local, đăng nhập Flow hoặc đặt khóa AI. Worker runtime chạy phụ đề rời. down giữ volume để dùng lại. Giữ file .env tương ứng khi dùng lại volume.

~~~powershell
node scripts/tep-test.mjs init
node scripts/tep-test.mjs up
node scripts/tep-test.mjs test
node scripts/tep-test.mjs down
~~~

Đã chạy local với Docker Desktop 4.103, Compose 5.8.1. Đủ 22 migration, --tep --studio-layout, --tep-mixed và --curious đạt. Bài thử mở hai tab cùng phiên, chặn tab cũ, kiểm số lần tải clip khi dừng và tiếp tục, lưu .local/tep-test/docker.mp4. Trước khi chạy down có thể chạy thêm node scripts/tep-test.mjs voice với FFmpeg và WAV theo hướng dẫn bên dưới. Tệp .local/tep-test/docker-voice.mp4 có giọng ở khung đầu. Chạy tests/integration/tep-captions.py --docker để thử đổi màu theo mốc fixture trên bản này. Bài fixture này không dùng Whisper. Xem mục karaoke bên trên cho bản tiếng Việt. Chưa chạy CI.

## TEP-05 · Thử không cần Docker

Chrome chạy component SequenceGallery với API giả lập trong Playwright, không truy cập tài khoản. Chạy thêm với FFmpeg, ffprobe và giọng thử Windows ngoại tuyến. Chỉ tạo WAV một lần. Trên máy khác có thể cung cấp câu “Is the glass leaking? Look closely.” tại .local/tep-voice.wav. Chỉ khung đầu có tiếng. Hàm renderBoard thật dùng DB giả lập. Kết quả .local/tep-test/episode.mp4 có phụ đề rời. Bài thử Python dùng Python 3.11, numpy 2.4.3 và faster-whisper 1.2.1. Nó kiểm tra màu chữ trên khung hình giải mã bằng mốc thời gian fixture, không kiểm tra độ khớp của Whisper.

~~~powershell
./tests/integration/tep-speech.ps1
node tests/integration/tep-gallery.mjs --render
py -3.11 -I tests/integration/tep-captions.py
~~~

## TEP-06 · Bản thử độc lập

Chạy node reference/curious-character/library.cjs --prototype với FFmpeg, Chrome. Tạo hai clip trong .local/tep-prototype, từ chối ghi đè. Động tác chỉ tay dùng tiến độ khung hình chia tổng số khung để điều khiển nhịp đưa tay, giữ, hạ. Tách nhịp thở theo giây. Đề xuất truyền thời lượng lời đọc vào bộ dựng, lưu đệm theo phiên bản rig, ID động tác, thời lượng và fps. Cần đo cả Chrome và FFmpeg trước khi đưa vào worker.

| Thời lượng | Thời gian dựng local | Dung lượng | RSS đỉnh tiến trình Node tính đến cuối lượt |
|---|---|---|---|
| 3 giây | 3,462 giây | 527214 byte | 173788 KiB |
| 7 giây | 8,187 giây | 1121747 byte | 188816 KiB |

## Trước khi commit

Đây là workspace có nhiều thay đổi ngoài Tép. Kiểm tra từng nhóm bằng git status --short --untracked-files=all và git diff --cached --stat. Khi chọn file bằng tay, đừng bỏ sót 18 cặp JPG/MP4 ở apps/web/public/studio/tep/, tep-portrait.jpg, source web, contracts, API, worker, migrations liên quan, scripts và tests. Chỉ lấy diff của file đã được Git theo dõi sẽ thiếu source mới. Không đưa .env thật, khóa, hồ sơ trình duyệt, .local hay tệp cá nhân trong input vào commit. Sau khi commit, chạy lại bài test tài nguyên trên clone sạch.
