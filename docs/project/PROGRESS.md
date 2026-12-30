# Tiến độ NextSocial AI

## 31/12/2026 · TEP-14 đến TEP-16 · Cảnh nói 10 giây

Đã cập nhật [bàn giao Tép](TEP_HANDOFF.md) với mã SHA-256 của MP4 tải từ Studio, các bước mở lại bản thử và phạm vi còn chờ nghiệm thu.

Đã cập nhật web và API Studio local 33006. TEP-14 dùng speechMotion với PCM 16 kHz và lời Việt, xem trước, chỉnh miệng, duyệt lại khi thay đổi. TEP-15 dùng chỉ dẫn trong motion cho series 2D và lựa chọn thủ công theo khung. TEP-16 xuất bằng Canvas và MediaBunny ngay trên trình duyệt. Piper local tạo giọng 9,10 giây. MP4 Mướp 720 × 1280 H.264 30 fps, 300 khung hình, AAC 48 kHz. So biên độ âm thanh gốc với bản xuất độc lập cho độ lệch 0 ms ở bước 10 ms, chưa đo chính xác từng âm vị.

Đạt local với build contracts, typecheck web, Biome mức lỗi, pnpm test:tep (23 ca cùng các kiểm thử trình duyệt), 49 ca hồi quy có giao nhau, scripts/muop-preview.mjs --pair, tests/integration/performance.mjs và Docker styles 33007. Đã xuất lại qua Studio 33006 với Mướp và giọng tải từ máy. Kiểm tra chỉ dẫn AI, lựa chọn theo khung và giọng của khung bằng dữ liệu mô phỏng. Không gửi yêu cầu tới nhà cung cấp, chưa chạy CI hoặc phát hành.

## 30/12/2026 · TEP-12 và TEP-13 · Tách lớp và dùng chung động tác

Đã cập nhật web Studio 33006. Với bảng đã duyệt, Mướp dùng bộ lớp cũ, nhân vật hai chân phù hợp dùng ô đầu chính diện để ước lượng tám điểm khớp và hai tâm mắt. Tám lớp ảnh, bù mép khớp theo màu lân cận và lưu 10 bản chỉnh trên trình duyệt. Cùng thử chớp mắt, nghiêng đầu, giơ tay, vẫy và chỉ hướng. Robot là ảnh do test vẽ, chưa có ảnh Flow thứ hai. Vẫn cần kiểm tra đường cắt, phụ kiện và các vùng chồng lấp. Chưa có chuyển động góc khác hoặc tích hợp dựng tập.

Local đạt typecheck web, Biome mức lỗi, pnpm test:tep, 47 kiểm thử hồi quy, kiểm tra bàn chân ở 181 mốc, so điểm đầu cuối và lưu khớp độc lập. Video shared.mp4 H.264 960 × 560, 180 khung trong 6 giây, không âm thanh. Bản shared.html tương tác đạt ba chiều rộng. Docker styles 33007 đạt. Kiểm tra web 33006 với bảng Mướp đã lưu và phản hồi robot giả lập đạt 390, 820, 1440 px ở hai giao diện. Không dùng credit, chưa chạy CI hoặc phát hành.

## 30/12/2026 · TEP-12 · Dùng lại quy tắc tạo nhân vật 2D

Cập nhật nextsocial-video-engine và mẫu trong character-skill.ts cho ảnh đơn, bốn sắc thái và bảng sáu ô. Bỏ bảng màu Tép mặc định khi tạo nhân vật riêng. Giữ thiết kế lưu sẵn. Tách biped-motion.ts cho tám khớp, đuôi tùy chọn và tỷ lệ dịch chuyển. Trình thử vẫn chỉ mở với bảng Mướp đã duyệt.

Local đạt quick_validate.py, typecheck web, pnpm test:tep (21 ca cùng gallery và Canvas) và bộ hồi quy 47 ca có giao nhau. Kiểm tra 181 mốc cho Mướp và bộ khớp giả lập không đuôi. Clip Mướp v2 xuất lại giữ nguyên SHA-256 22DA4BD3E070282112A67EFC6E4E8B64800DADD9038C8D0719E9582FF6A1EE21. Studio thử 33007 đạt styles. Web 33006 đã cập nhật, kiểm tra xem rồi hủy prompt và mở lại bộ khớp Mướp. Chưa tạo ảnh thật mới, chạy CI hay phát hành.

## 30/12/2026 · TEP-12 · Ưu tiên sửa chuyển động Mướp

Giữ phạm vi ở Mướp chính diện đến khi chủ dự án đánh giá lại. Bản 2 vẽ cánh tay bằng nét liền, phối hợp vai và cổ tay, dùng mí mắt che đồng tử, giữ chân tại chỗ và cho tai, đuôi, khăn chuyển động lệch nhịp. Khi vào trình thử, mặc định ẩn điểm khớp. Bản cũ và clip mới nằm trong .local/tep-test/muop-rig. Xem muop-compare.mp4, muop-v2.mp4 hoặc muop-v2.html. Đây là vòng thử im lặng, chưa có khớp lời thoại hoặc góc xoay mới.

Đạt local với typecheck web, Biome mức lỗi, 44 bài hồi quy, node tests/integration/muop-rig.mjs --video và node scripts/muop-preview.mjs. Đo biên đế hai chân trong 181 tư thế với ngưỡng một pixel, khung đầu khớp mốc 6 giây và kiểm tra thay đổi góc khớp giữa hai khung liên tiếp. FFprobe báo H.264 720×960, 180 khung, 6 giây. Không gửi Flow, chưa chạy CI hoặc phát hành.

## 30/12/2026 · TEP-12 · Bộ khớp thử nghiệm của Mướp

Chủ dự án đã duyệt bảng Mướp gồm góc nghiêng phải. Studio đã lưu và đọc lại trạng thái duyệt. Góc chính diện được vẽ lại thủ công bằng các lớp Canvas, có chín điểm điều khiển và vòng thử 6 giây. Trong Studio 33006, tải lại đúng .local/tep-test/muop-flow.png, chọn mẫu và mở Góc nhìn và biểu cảm. Trình chỉnh khớp chỉ xuất hiện với bảng Mướp đã duyệt. Giữ 10 phiên bản gần nhất trên trình duyệt, theo workspace, ảnh và phiên bản bộ khớp.

Đạt typecheck web, Docker build, 44 kiểm thử hồi quy, node tests/integration/muop-rig.mjs --video và node scripts/muop-preview.mjs. FFprobe xác nhận H.264 720×960, 180 khung, 6 giây, không âm thanh. Bản xem tại .local/tep-test/muop-rig/muop-rig.mp4 và muop.html. Chrome đã kiểm tra chỉnh, lưu, tải lại trên Studio và HTML, ba độ rộng 390/820/1440, sáng và tối trên Studio. Chưa chạy CI hoặc phát hành.

TEP-12 mới đạt mẫu chính diện của Mướp. Chưa tự động tách lớp hoặc suy ra khớp từ ảnh tùy ý. Cần kiểm chứng nhân vật thứ hai và các góc khác trước khi coi chuyển động dùng chung đã hoàn thành. Chưa ghép lời và chưa đưa hiệu chỉnh vào luồng dựng tập.

## 30/12/2026 · TEP-11 · Bảng góc nhìn và biểu cảm

Đã tạo đúng một bảng thật cho Mướp với Flow báo 0 credit. Ảnh gốc .local/tep-test/muop-flow.png và kết quả .local/tep-test/muop-sheet.png (1530×2720). Có 3 góc toàn thân, cười, ngạc nhiên và suy nghĩ. Hình nghiêng quay phải dù prompt yêu cầu trái. Bảng đã được duyệt ở bước TEP-12.

Đạt local với 20 kiểm thử service và video batch, 44 kiểm thử hồi quy, typecheck web, Docker build. Chrome kiểm tra hủy, duyệt, bỏ và mở lại bằng dữ liệu giả lập trên hai giao diện tại 390/820/1440. Đã mở lại bảng thật ở trạng thái chờ, PNG 4.420.894 byte. Chưa chạy CI hay phát hành.

## 30/12/2026 · TEP-10 · Dùng lại nhân vật theo kênh

Chọn Hoạt hình 2D · Tự thiết kế nhân vật, chọn kênh và bấm một mẫu trong Nhân vật đã lưu trên kênh. Studio dùng lại toàn bộ hồ sơ series, kể cả bối cảnh và ảnh. Mẫu mới được lưu cùng bản nháp đầu tiên khi tạo phân cảnh. Thư viện dựa trên tối đa 50 hồ sơ series gần nhất của các dự án còn hoạt động trong kênh. Chưa có kho độc lập hay chuyển động tự động cho nhân vật mới.

Typecheck web, build Docker, 44 kiểm thử hồi quy và node scripts/tep-test.mjs styles --clean đạt local. Chrome thử trên DB riêng, chọn bằng bàn phím, hai giao diện và ba chiều rộng. Tập mới giữ hồ sơ, ID và ảnh, không gửi yêu cầu tạo hoặc tải ảnh lên. Trên 33006 chọn được hồ sơ cũ ở chế độ chỉ đọc. Chưa chạy CI hay phát hành.

## 30/12/2026 · TEP-09 · Ảnh nhân vật Google Flow

Studio 127.0.0.1:33006 → Hoạt hình 2D · Tự thiết kế nhân vật → đặt tên, mô tả → Tạo 1 mẫu bằng Google Flow · 0 credit. Xem prompt rồi xác nhận. Mỗi lần chỉ tạo một ảnh. Dùng mẫu để gắn vào nháp, tạo phân cảnh để lưu. Chỉ gửi mô tả và chỉ dẫn 2D. Chưa gửi chân dung để chỉnh sửa và chưa dùng Flow cho chuyển động.

Sau khi khởi động lại máy chạy `./scripts/start-tep-flow.ps1` với gflow-cli 0.124.0 và hồ sơ ns-check trong thư mục riêng. Cần .local/tep-test/editorial.workspace như phần CLI. Bộ kết nối 127.0.0.1:44413 kiểm tra origin, host, workspace và phiên OWNER tại API 44006. Chỉ nhận yêu cầu ảnh đơn, slot 0, limit 0. Kiểm tra giá 0 credit và x1 hai lần trước khi gửi. Khi lỗi, kiểm tra Flow trước khi thử lại.

Đã chạy một lượt thật theo yêu cầu qua Chrome trên Studio local. Ảnh Mướp toàn thân có kính xanh, khăn vàng và túi đeo chéo. PNG 1530×2720 tại .local/tep-test/muop-flow.png. Đã chọn được mẫu, chưa lưu vào dự án. Đạt typecheck web, build Docker và 19 test_service/test_video_batch ngoại tuyến. Chưa chạy CI hay phát hành.

## 30/12/2026 · Studio Tép kết nối Codex và Google Antigravity

Studio 33006 đã kết nối Codex qua ChatGPT và Google Antigravity 1.6.6. Sau khi Docker ns-tep-test chạy, dùng `./scripts/start-tep-cli.ps1` để mở lại dịch vụ tài khoản 44412 và tiến trình điều phối. Xem [hướng dẫn CLI](EDITORIAL_WORKFLOW.md). Claude và Gemini CLI chỉ cài riêng, chưa dùng cho tuyến này.

Đạt local với pnpm cli:doctor, 29 test cli-accounts, editorial-pipeline và studio-cli. Chrome nhận hai tài khoản đã đăng nhập, POST có phiên OWNER trả 200, thiếu phiên trả 401, editorial online và quota both đều true. Không gửi prompt thật, chưa kiểm tra chất lượng đầu ra hay chạy CI. Chưa phát hành.

## 30/12/2026 · TEP-08 · Thiết kế nhân vật 2D

Trong Phong cách, chọn “Hoạt hình 2D · Tự thiết kế nhân vật”. Nhập tên và mô tả. Chọn tạo một ảnh bằng AI, tải JPG/PNG/WebP tối đa 8 MB hoặc chỉ dùng mô tả. Chọn mẫu trước khi nhập chủ đề. Bốn bản xem trước gần nhất chỉ ở trong bộ nhớ khi mở trình thiết kế. Bản đã chọn lưu với dự án khi tạo phân cảnh. Trong dự án 2D, mở Hồ sơ series → Đổi nhân vật, xác nhận rồi bấm “Lưu hồ sơ cùng phân cảnh”. Kiểm tra lại lời kể và mô tả cảnh cũ sau khi đổi.

Đạt typecheck web, pnpm test:tep, 44 kiểm thử hồi quy và node scripts/tep-test.mjs styles --clean. Chrome thử 390/820/1440 ở hai giao diện, hủy, hết quota, chọn mẫu, tải ảnh, lưu và mở lại với DB riêng. Ảnh trả về trong kiểm thử là fixture giả lập. Chưa gọi model thật, chạy CI hay phát hành.

## 30/12/2026 · TEP-07 · Chọn phong cách trước chủ đề

Chọn phong cách và kênh, nhập ý tưởng hoặc lời kể, rồi chọn “Tạo phân cảnh →”. Đổi phong cách giữ nguyên nội dung. “Hoạt hình 2D · Tép khám phá” lưu hồ sơ Tép, chân dung và bộ Giải thích hiện tượng (explain@1) vào bản nháp. Khi dùng chủ đề, xem dữ liệu và xác nhận ở bước “Viết kịch bản và chia cảnh”. Chân dung không nằm trong yêu cầu viết kịch bản.

Đạt local với typecheck web, 44 kiểm thử hồi quy, pnpm test:tep và node scripts/tep-test.mjs styles --clean trên 33007 (Chrome sáng/tối, 390/820/1440, lưu và mở lại, model giả lập). Trên 33006 đã kiểm tra chọn phong cách và phát MP4 Cốc nước đá 720×1280, 10 cảnh có giọng. Không gọi provider thật, chưa chạy CI hay phát hành.

## 30/12/2026 · Nghiệm thu TEP-01 đến TEP-06

TEP-01 đạt nghiệm thu local. Bản Git độc lập 3bfd62ba gồm 522 tệp được clone vào thư mục tạm ngoài workspace, không có node_modules, .env hay .local ban đầu. Node 24.24.0, pnpm 10.34.10, Chrome và Docker Desktop. Đã chạy cài đặt theo lockfile, generate, build contracts, database, worker, tạo type Next, typecheck web, pnpm test:tep và 44 bài hồi quy. Compose ns-tep-clean áp dụng 22 migration lên DB mới, 5 dịch vụ healthy, không nạp khóa, simulation và FREE_ONLY. node scripts/tep-test.mjs test --clean đạt cả bốn luồng, gồm --tep và --tep-mixed. Flow giả lập. node scripts/tep-test.mjs dynamic --clean đạt. Cả hai MP4 giải mã được, H.264 720×1280, 956 khung hình, AAC và mov_text. git status sạch sau khi thử. Đã dừng ns-tep-clean, Studio 33006 vẫn healthy. Đã thêm pull_policy never cho web sau cảnh báo tải image trong lượt đầu và kiểm tra bằng docker compose config. Chưa chạy CI hoặc phát hành.

## 30/12/2026 · Tép · Nhật Phong

Studio local đã lưu 10 bản thu VieNeu V4 theo quyền chủ dự án. Tập Cốc nước đá ở kênh mô phỏng Tép khám phá · Local. Xem .local/tep-test/nhat-phong/tep-nhat-phong.mp4 và timing.html cùng thư mục. Không tạo lại giọng khi chỉnh hình. Đã dựng lại các cảnh 1, 2, 3, 6 và 9 theo khoảng nghỉ sau dấu câu. Ưu tiên nghe lại cảnh 6 ở chữ “mà”. Chưa đăng bài. 44 kiểm thử Node, TypeScript web, kiểm tra FFmpeg 1213 khung H.264, AAC, mov_text và Chrome đạt. Bản sửa giữ nguyên tiếng và SRT. Tỷ lệ mốc chênh trên 100 ms còn 27/107 khi có nhân vật. Xem [chi tiết](TEP_HANDOFF.md).

## 30/12/2026 · Khoảng lặng đầu cảnh Tép

Đã sửa scripts/word-subtitles.py và xuất lại tep-karaoke.mp4 bằng Piper. Ở cảnh 3, chữ Tép sáng sau 190 ms, chênh với Studio giảm từ 200 xuống 10 ms. 131 mốc còn lại giữ nguyên. Báo cáo timing.html tách cảnh 7 và 8 chỉ có lời dẫn. Còn 17/107 mốc chênh trên 100 ms khi có Tép, 20/132 toàn tập. Rà chữ “thử” cảnh 3 trước khi chỉnh thêm. Chưa sử dụng token VieNeu. Đạt 4 kiểm thử Python trong worker tắt mạng, 43 bài Node, node scripts/tep-test.mjs karaoke, node tests/integration/tep-timing.mjs và kiểm tra bộ lọc Chrome. Xem .local/tep-test/lead.jpg.

## 30/12/2026 · TEP-06 · Đối chiếu khẩu hình và karaoke

Đối chiếu 132 tiếng của 10 cảnh Piper. Chênh lệch tuyệt đối giữa khung đầu Studio gán cho mỗi tiếng và mốc bắt đầu tô sáng Whisper có trung vị 67 ms, P90 120 ms, 21 mốc trên 100 ms. Lớn nhất 287 ms ở chữ “thử” cảnh 3. Chưa có mốc chuẩn thủ công. Xem .local/tep-test/timing.html cùng thư mục với tep-karaoke.mp4. Đã thử Chrome local, lọc 21/132, tua, nghe chậm, dừng và phát lại. Không sử dụng API bên ngoài.

## 30/12/2026 · TEP-06 · Khẩu hình tiếng Việt

Đã thêm tep-speech.ts, đổi dáng môi theo chữ tiếng Việt và mức tiếng, làm mượt động tác đầu và mày. Bộ nhớ đệm phân biệt lời kể có bản thu. node --test tests/backend/*.test.mjs tests/integration/clip-cost.test.mjs tests/integration/tep-speech.test.mjs đạt 43/43. TypeScript web và Biome đạt. node scripts/tep-test.mjs karaoke qua Docker với WAV Piper đạt 10 cảnh, 903 khung hình. FFmpeg giải mã toàn bộ, SHA-256 âm thanh và SRT trích xuất giống bản trước. Không gọi VieNeu hoặc Flow. Chưa đo độ chính xác âm vị, chưa chạy CI.

## 30/12/2026 · Cấu hình giọng đọc Studio local

Compose Tép cho phép API đọc .local/tep-test/vault.env nếu có. Đã tạo STUDIO_VAULT_KEY riêng, giới hạn quyền tệp, bật STUDIO_API_ENABLED với STUDIO_AI_LIMIT=60 và giữ FREE_ONLY. Giữ tệp này để giải mã cấu hình sau khi khởi động lại. Không đưa vào Git. Kiểm tra qua Owner local cho kết quả vault=true và GET studio-ai/speech trả 200. Chủ dự án tự nhập khóa ở Cài đặt AI → Giọng đọc. Chưa gọi nhà cung cấp hoặc sử dụng hạn mức.

## 30/12/2026 · TEP-05 · Karaoke tiếng Việt

Đã chạy [quy trình karaoke](TEP_HANDOFF.md) bằng node scripts/tep-test.mjs karaoke trên Compose ns-tep-test. Tệp .local/tep-test/tep-karaoke.mp4 có 903 khung H.264 720×1280 ở 30 fps, AAC và mov_text tắt mặc định. 10 cảnh có tiếng, văn bản đúng và chữ vàng đổi vị trí. FFmpeg giải mã toàn tệp. Đã nâng nhãn hai lọ và sơ đồ để tránh vùng chữ, kiểm tra lại ảnh .local/tep-test/kar.jpg. Bộ kiểm tra màu loại nền gỗ vàng cam. Bản cũ chỉ có phụ đề rời bị từ chối đúng.

Trong container tắt mạng, 3 bài word-subtitles.py đạt. tep-alignment.py ghi nhận 132 sự kiện sáng từ trên 30.102 ms âm thanh. Sửa dấu câu cảnh đầu chỉ đổi hash ASS cảnh đó. 40 bài backend và clip-cost, TypeScript web, Biome mức lỗi đạt local. Chưa đo sai lệch từng từ so với mốc do người nghe đánh dấu. Chưa chạy CI hoặc phát hành.

## 30/12/2026 · TEP-06 · Tép 2D theo lời đọc

Đã tích hợp bộ dựng Canvas 2D trong Studio, mã hóa H.264 bằng WebCodecs và mediabunny. [TEP-06](TEP_HANDOFF.md) dùng 18 động tác, miệng theo âm lượng từng khung. Chrome đã thử 3 và 7 giây, dùng lại clip trùng, bỏ qua cảnh 11 giây. Chrome và worker thật với API, DB giả lập xuất 10 cảnh Piper Việt trong .local/tep-test/tep-vi-local.mp4. FFprobe xác nhận 720×1280, 903 khung, 30 fps, 30,10 giây, AAC và mov_text. FFmpeg giải mã được, cả 10 cảnh có tiếng và phụ đề đúng văn bản. Chưa có karaoke. TypeScript web, Biome mức lỗi và 40 bài backend, clip-cost đạt local. Docker bị treo khi thay API. Chủ dự án cho phép khởi động lại. Sau khi docker desktop restart hết thời gian, đã dùng docker desktop stop --force rồi docker desktop start, chạy Compose up --no-build --wait với image vừa dựng. Cả 5 dịch vụ healthy và không còn migration chờ. node scripts/tep-test.mjs vietnamese đạt qua API và worker Docker, xuất .local/tep-test/tep-vi.mp4, 903 khung hình. FFmpeg giải mã toàn bộ thành công. Đã chạy riêng verifyVietnamese trên cả hai tệp, đủ tiếng và phụ đề đúng 10 cảnh. node scripts/tep-test.mjs test đạt 4 luồng hồi quy gồm thư viện, hỗn hợp, Flow giả lập và Curious Character. Không dùng Google thật. Chưa chạy CI hay phát hành.

## 30/12/2026 · Tép và Google Flow

TEP-04 bổ sung chọn nguồn cho khung trống, nhận diện 18 clip thư viện theo SHA-256, cảnh báo khi tạo lại ảnh sẽ gỡ clip. Đã sửa ưu tiên chỉ dẫn tự nhập → chuyển động từng cảnh mẫu → chỉ dẫn chung. Docker local đã build lại. node scripts/tep-test.mjs test đạt cả bốn luồng với Flow giả lập. --tep-flow xác minh hủy trước gửi, 10 ảnh gồm hai sơ đồ không kèm nhân vật, chờ duyệt trước clip, dừng khi giá chưa xác nhận. node tests/integration/tep-gallery.mjs đạt khi mở lại. Backend và clip-cost 40/40, test_video_batch 5/5, Biome và check_pack đạt.

Kiểm tra thật riêng bằng gflow-cli 0.124.0 trong venv Windows và hồ sơ ns-check. Người dùng cho phép thử một cảnh nếu giá 0 credit. Xác nhận đăng nhập thành công. Flow báo 10 credit cho Veo Lite x1 nên đã dừng trước khi tạo, không có kết quả video Google để đánh giá chất lượng. Không chạy lại tự động. Chưa chạy CI hay phát hành.

## 30/12/2026 · TEP-01 và TEP-05 trên Docker Desktop

Node 24.24.0 chạy node scripts/tep-test.mjs up, test và voice thành công trên workspace local. Build 6/6, Compose ns-tep-test có 5/5 dịch vụ healthy và PostgreSQL ns_video_test có 22 migration hoàn thành. Web thử tại http://127.0.0.1:33006. Đã sửa cách dùng chung phiên Playwright và địa chỉ tab thứ hai. Chrome đạt --tep --studio-layout, --tep-mixed và --curious. Dừng sau một lượt tải, tab cũ bị chặn, tiếp tục đủ 10 clip không gửi lặp, duyệt hai trang, tải lại và xuất. Flow giả lập chỉ nhận một khung thiếu. Không gọi AI thật hoặc đăng bài.

FFmpeg -xerror và ffprobe đạt cho .local/tep-test/docker.mp4 và docker-voice.mp4, H.264 720×1280, 956 khung, AAC và mov_text 31,85 giây. Giọng mẫu tiếng Anh ở khung đầu của bản thứ hai. tests/integration/tep-captions.py --docker đạt với mốc thời gian fixture áp riêng lúc kiểm tra. Chưa nghiệm thu Whisper, CI hoặc production. Hồi quy backend và clip-cost 40/40 đạt. Biome không báo lỗi trong hai script JavaScript đã chỉnh.

## 30/12/2026 · TEP-01–06 · Kết quả local

- TEP-01 tạo và đọc lại .local/tep-test/.env riêng bằng node scripts/tep-test.mjs init. up bị chặn do docker ENOENT, chưa chạy bộ E2E trên Compose. Node 24.24.0, pnpm 10.34.10 trong .local. Đã tạo Prisma client, build contracts, database, worker và web, next typegen và web typecheck đạt.
- TEP-02–04 tách catalog, lựa chọn, upload. Bổ sung ID 14–17 và phân lô theo nguồn. ffprobe xác nhận 18 MP4 thư viện và 2 bản thử H.264 720×1280 không tiếng. Không thay tệp 0–13. Hồi quy phát hiện flow nhập ngược kiểu ApprovedOmni từ sequence. Chuyển kiểu về flow-local. node --test tests/backend/*.test.mjs tests/integration/clip-cost.test.mjs đạt 40/40.
- TEP-05 node tests/integration/tep-gallery.mjs --render chạy Chrome với API và DB giả lập, 390/820/1440 px, hai theme, dừng, tiếp tục, tab cũ, duyệt và mở lại. Worker renderBoard xuất .local/tep-test/episode.mp4 956 khung, H.264 720×1280, AAC và mov_text 31,85 giây, chạy lại không xuất trùng. Giọng Windows tiếng Anh chỉ ở khung đầu. tests/integration/tep-captions.py xác nhận màu sáng di chuyển trên frame với mốc giả lập riêng. MP4 giữ phụ đề rời, chưa chạy Whisper thật.
- TEP-06 hai bản thử 3 và 7 giây, số đo và lệnh trong [bàn giao](TEP_HANDOFF.md). Chưa tích hợp dựng động vào Studio. Không gọi AI thật, không đăng, chưa chạy CI hay phát hành.

## 30/12/2026 · Rà soát bàn giao local tại 6efe501

Git sạch trước rà soát, có 22 tệp migration.sql trong Git. Chưa xác minh trạng thái DB. `node --test tests/backend/tep-assets.test.mjs` đạt 2/2 trên workspace và 2/2 trên clone sạch từ Git local, gồm ảnh nhận dạng và 14 cặp JPG/MP4. Chưa kiểm tra giải mã. `node --test tests/backend/sequence.test.mjs tests/backend/shot-plan.test.mjs` dừng khi import @ns/contracts vì chưa cài dependencies. Phiên này dùng Node 20.12.2, thiếu pnpm, Docker và ffprobe trong PATH, thiếu .local/video-e2e/.env. Chưa chạy E2E, CI hoặc phát hành.

## 30/12/2026 · Chuẩn bị bàn giao

Đã lập [6 việc Tép](TEP_HANDOFF.md), thêm bài kiểm tra tài nguyên không cần cài dependencies, loại video và timeline nhập riêng khỏi Git mặc định. Hai test tài nguyên đạt trên workspace hiện tại. Chưa thử clone sạch, chưa commit hoặc push.

## 30/12/2026 · Tép 2D trong Phân cảnh linh hoạt

Web local hybrid-80836b1b. [Hướng dẫn dùng thư viện](../../reference/curious-character/README.md). 14 cặp ảnh và clip 720×1280 dựng sẵn, 10 cho thử nghiệm cốc nước đá, 4 động tác cho chủ đề khác. Dùng mã nhận dạng ảnh mẫu, tên vai và quy tắc từ khóa. Điền khung trống, xem thử hoặc dùng theo lô, lưu qua API hiện có sau từng khung, duyệt riêng. Giọng và hiệu ứng trong video minh họa không có sẵn trong clip. Chưa có bộ dựng tự sinh hành động mới cho nhân vật khác.

Docker build, web typecheck, Biome, check_pack, 16 ca Node sequence và shot-plan đạt. ffprobe xác nhận 14 clip H.264, 3,5–4,5 giây. Playwright với DB thử riêng chạy tests/integration/ai-browser.mjs --flow-cli --tep --studio-layout và --flow-cli --tep-mixed đạt. Mẫu 10 khung chọn thủ công một clip, điền 9 khung, duyệt hai trang, lưu, tải lại và xem MP4 31,85 giây không lời qua worker. Kịch bản khác dùng một clip có sẵn và một ảnh qua Flow giả lập. Hồi quy --curious và --gallery --clips --flow-files --stale-shot đạt trước lần chỉnh nhãn và ảnh gợi ý cuối. Web, API và clip mẫu trả HTTP 200. Không gọi AI thật hoặc đăng bài. Chưa chạy CI hay phát hành production. Tiếp theo đánh giá gợi ý trên lời kể mới trước khi mở rộng thư viện.

## 30/12/2026 · Tép khám phá 02, bản thử hoạt hình 2D

MP4 tại .local/exports/curious-character/dew/Tep-02.mp4. Bản thử riêng cho cốc đá, 10 đoạn, dùng ảnh pilot-02/image.png mở đầu và rig tep.js cho hoạt hình. Không tạo nội dung mới trên Flow hay đăng bài. Mã trong reference/curious-character/dew gồm voice.py speak (Piper vais1000), voice.py align (Whisper small), foley.py và render.cjs. Xử lý giọng trong Docker không mạng. Phụ đề sáng theo từ đã gắn vào khung hình. Đây là bản dựng bằng script theo chủ đề, chưa phải chế độ dựng tự động trong Studio.

ffprobe xác nhận H.264 720×1280 30 fps 956 khung 31,87 giây, AAC 31,85 giây. ffmpeg -xerror giải mã hết tệp, đỉnh -2,4 dB. Đã xem 16 khung trích từ video, chưa nghe kiểm toàn bộ lời đọc. SHA-256 0f109730ac1ad54a6406172bfe7707e34ea23ec3e6529f2ff9ab1a6be25708d2. Chờ nhận xét về nhịp và phong cách trước khi tích hợp.

## 30/12/2026 · Tép, hai khung hình Flow thật

Đã dùng cùng ảnh Tép 720×1280 cho hai cảnh mở đầu. Lô gflow-cli 0.124.0 chạy qua generate.py --batch trên hồ sơ riêng, từng lượt x1 có kiểm tra giá 0 credit. Hai kết quả OK, PNG 1530×2720 khác nhau. Không tạo clip, không đăng ký Google Characters, không thay hồ sơ kênh. Không kiểm kê tài khoản sau lô. Ảnh, lời kể và chuyển động của hai kịch bản 6 cảnh xem trong .local/exports/curious-character/review.html. [Quy trình](../../reference/curious-character/README.md).

Kính, khăn, đuôi, khóa hình sao và mái hiên ổn định ở cả hai ảnh. Cảnh cốc đá chưa rõ giọt nước. Dùng cảnh cận riêng trước khi dựng. Mới xác minh ảnh đầu, chưa đánh giá cả tập, motion, giọng hay phụ đề. Người dùng cho phép dưới 5 credit mỗi lượt ở lần thử này. Không thay trần mặc định trên web.

Web local tep-747227c1 có nút Dùng mẫu Tép có sẵn. Ảnh tích hợp trùng SHA-256 hai ảnh tham chiếu. Typecheck web, Docker build, Biome và ai-browser.mjs --flow-cli --curious --studio-layout trên DB thử đạt. Playwright dùng Flow giả lập, xác minh chọn và gỡ mẫu có sẵn không gọi Flow. API, Studio và ảnh trả HTTP 200. Chưa chạy CI hay phát hành production.

## 30/12/2026 · Hoạt hình 2D · Nhân vật khám phá

Studio → Phân cảnh linh hoạt → Hoạt hình 2D · Nhân vật khám phá. Có thể chỉnh tên, mô tả và thiết kế của Tép trước khi tạo 4 phương án. Lô Flow cần xác nhận, từng ảnh phải qua kiểm tra 0 credit. Chọn mẫu rồi lưu hồ sơ cùng phân cảnh. Tập khác cùng kênh mở Hồ sơ series → Dùng lại từ kênh. Nút Lưu vào Flow Characters là tùy chọn riêng, tải ảnh và tên lên dự án Google mới sau khi xác nhận. Nếu gián đoạn cần kiểm tra bên Flow trước khi thử lại để tránh trùng.

SeriesProfile.curious và characters[].portrait là trường tùy chọn. Studio giữ ảnh nhân vật chính theo SHA-256 ở BoardImage, sao chép khi lưu ở tập khác cùng workspace và kênh. Không gửi digest trong đề bài. Kịch bản đi từ câu hỏi, thử dự đoán, bất ngờ, giải thích đến hành động kết. Ảnh mẫu được gửi trực tiếp ở các cảnh có nhân vật chính, bỏ cảnh minh họa độc lập và cận tay. Không phụ thuộc ID Google. Chia nhanh dựa trên tên trong lời kể, cần rà vai nếu dùng đại từ.

Local đã cập nhật API/web curious-1953cc04, worker curious-34f435c7, host biên tập và cầu nối Flow. Kiểm tra API và Studio HTTP 200. Build Docker, typecheck API/web, Biome không lỗi ở file TS đã sửa, check_contracts và check_pack đạt. 34 bài Node về sequence, shot plan, editorial pipeline và 18 bài Python đạt. Playwright DB thử riêng đạt --flow-cli --curious --studio-layout, --sequence và --flow-cli --gallery --clips --flow-files --stale-shot --studio-layout. Kiểm tra chọn mẫu, lưu, phạm vi kênh, xác nhận, ảnh tham chiếu, cảnh vật và hồi quy clip dùng dịch vụ ngoài giả lập.

Chưa chạy AI thật, chưa đăng ký nhân vật trên Google, chưa đánh giá độ giống qua hai tập. Tiếp theo chủ kênh chọn mẫu, duyệt thử một cảnh toàn thân và một cảnh phản ứng trên Flow trước khi làm cả tập. Chưa chạy CI, chưa phát hành production.

## 30/12/2026 · Curious Character, mẫu Tép khám phá

Đề xuất nhân vật gốc Tép, xem [hồ sơ và nhịp kể](../../reference/curious-character/README.md). series.json qua kiểm tra SeriesProfile. Mẫu Canvas dùng lại lời đọc và phụ đề từ 8 cảnh đã có. Chỉ thử tạo hình và chuyển động, chưa ghi vào tài khoản hoặc đổi mặc định. Cần chủ kênh duyệt tạo hình trước khi áp dụng cho series. Sau đó thử kịch bản có lời của Tép và một tập khác để kiểm tra độ nhất quán.

## 30/12/2026 · Bản 56 có phụ đề gắn hình

Studio đã dùng lại bản xuất 55 có phụ đề rời. Lưu bản 56 qua API từ nội dung giống hệt 55, giữ nguyên bản cũ. Đã dựng và tải qua API vào .local/exports/NextSocial-r56-karaoke.mp4. Xác nhận 720×1280, 55,24 giây, track rời mặc định tắt và ba khung hình đầu có từ sáng khác nhau khi tắt phụ đề rời. Xem tại Ảnh phân cảnh → Xem trước MP4. Các bản xuất cũ khác vẫn dùng tệp cũ.

## 30/12/2026 · V13 tích hợp Xuất MP4

Đã cập nhật local web karaoke-web-17471939 và worker karaoke-91e3857a, kiểm tra healthy, Studio và API HTTP 200. Khi dựng mới, worker nạp Faster Whisper small một lần, căn lời từng cảnh theo PCM, chia cụm tự động, gắn màu vàng cho từ đang đọc và giữ track tiếng Việt tùy chọn. Cảnh thiếu giọng, quá 29 giây hoặc không căn được dùng chữ trắng. Nếu tiến trình Python không khả dụng thì giữ track rời. Bản đã xuất được giữ theo revision, gồm bản 55. Không sửa nội dung hay đăng bài.

Typecheck web và worker, Biome, build Docker, 3 kiểm thử Python và kiểm tra tài liệu/hợp đồng đạt. Thử model ngoại tuyến với audio bản 55 khớp thứ tự 255 từ trên 17 cảnh. Chrome trên DB riêng với --long --karaoke xuất 70,201 giây, kiểm tra chữ vàng thay đổi, track rời tắt mặc định, phụ đề, khung hình, tiếng và quyền truy cập. Xem docs/engineering/TESTING.md. Chưa đánh giá bằng tai tất cả mốc từ. Tiếp theo xem chất lượng nội dung, kết nối giữa các cảnh theo phản hồi chủ dự án.

## 30/12/2026 · V13 thử phụ đề sáng theo giọng

Chạy scripts/word-subtitles.py với MP4 bản 55 có mov_text, bố cục preview55.ass và đích words55.ass. Faster Whisper small đã lưu local căn từ theo âm thanh tiếng Việt từng cảnh. FFmpeg ass=words55.ass xuất .local/exports/NextSocial-r55-karaoke.mp4. Đã đối chiếu nguyên văn, 42 cụm, 255 lượt sáng, 277 khoảng liên tục tới 55,24 giây, kiểm tra ảnh đầu và ffprobe 1657 khung. Mốc từ là ước lượng, chưa duyệt bằng tai toàn bộ. Bản thử riêng, chưa tích hợp vào worker.

## 30/12/2026 · V11 xuất thử bản 55

API local và worker đã xuất 17 clip, 17 giọng và 17 phụ đề rời. FFprobe xác nhận H.264 720×1280, 1657 khung ở 30 fps, tiếng AAC 55,24 giây. FFmpeg freezedetect phát hiện ba đoạn ít chuyển động trong cảnh 7 (21,87–23,93 giây). Bản gốc trong Studio và .local/exports/NextSocial-anh-sang-xanh-r55.mp4. Bản thử riêng NextSocial-r55-mobile.mp4 có 42 cụm chữ gắn hình, căn gần đúng theo nhịp tiếng và đo −16,3 LUFS. Chưa tích hợp cách chia chữ này vào worker. Ưu tiên xem lại cảnh 7 và nhịp phụ đề trước khi áp dụng rộng. Chưa đăng bài.

## 30/12/2026 · V10 tải Omni 720p từ Flow

Tạo Omni Flash 1.2 360p như cũ với trần đã duyệt. Cùng phiên ns-check, giữ video.mp4, đối chiếu ffprobe với yêu cầu 3–10 giây và kiểm tra mục 720p của đúng clip. [Bảng giá Flow](https://support.google.com/flow/answer/16526234?hl=en) ngày 30/12 quy định nâng cấp Omni 1–10 giây miễn phí cho Plus, Pro, Ultra. Menu Plus thực tế chỉ ghi “720p Đã tăng độ phân giải”, không hiện con số. Kiểm tra lại quy tắc khi giá hoặc giao diện đổi. Nếu nhãn lạ, có phí, tải lỗi, sai kích thước, lệch thời lượng hoặc quá 15 MiB thì dùng bản gốc. Không tự tạo lại. Cần ffprobe trên PATH.

Chạy scripts/flow-720.ps1 để liệt kê cục bộ. Thêm -JobId UUID để yêu cầu xuất một clip đã có, khi người dùng cho phép và hồ sơ rảnh. Đối chiếu SHA-256 với omni.json hoặc lịch sử CLI cũ. Tệp video-720p.mp4 nằm cạnh video.mp4 trong thư mục jobs của NextSocial-Flow-Check. Với clip cũ, dùng chức năng nhập MP4 của cảnh để thay nếu cần. Không tự thay bản đã lưu trong Studio.

17 test đạt với Python gflow 0.124.0 -I -X utf8 -m unittest discover -s infra/flow-trial. Thử thật đúng một clip cũ từ 360×640 lên 720×1280, 4 giây, SHA-256 gốc không đổi. Không đo chênh lệch số dư. Chưa thử tạo lô tính phí kèm xuất tự động trên tài khoản thật.

## 30/12/2026 · V10 dùng chung phiên Flow cho lô clip

Studio nhận X-Flow-Video-Batch từ dịch vụ 44410. Lô từ hai clip Omni hoặc Veo Lite dùng một tiến trình, một FlowApiClient và một dự án. Mỗi clip có tệp khung đầu riêng, được kiểm tra trần và lưu tuần tự. Phiên đóng khi kết thúc, lỗi, dừng sau clip hoặc sau 90 giây chờ việc tiếp theo. Nếu mất phiên, lần mở tiếp theo dùng dự án mới. Vẫn xác nhận từng lô và giữ chỗ từng lượt Omni. Không tự thử lại khi có lỗi.

Local batch-02160623, web và dịch vụ đã cập nhật, HTTP 200. Web typecheck, Biome, Docker build, 15 test qua Python của gflow 0.124.0 với -I -X utf8 -m unittest discover -s infra/flow-trial và ai-browser.mjs --flow-cli --gallery --clips --flow-files --stale-shot --studio-layout --omni đạt. Thử ngoại tuyến 17 clip Omni, 2 Veo, chặn sai trần và kiểm tra đóng phiên. Chưa đo tốc độ hoặc tạo clip thật bằng bản mới. Lô cũ có 9 lượt thành công, lượt thứ 10 báo ui-selector-drift. Kiểm tra Flow trước khi xác nhận tạo tiếp.

## 30/12/2026 · Dự toán clip Omni Flash 1.2

Trong Duyệt ảnh, Clip còn thiếu chỉ tính ảnh đã duyệt chưa có clip. Mặc định Veo Lite với trần 0. Omni 360p chỉ làm tròn lên theo từng khung từ 3 đến 10 giây. Khung dài hơn giữ hình cuối, clip thừa được cắt khi ghép. [Bảng giá Google Flow](https://support.google.com/flow/answer/16526234?hl=en) hiện tính 1 credit/giây trong khoảng này. Dự toán chỉ gồm một kết quả mỗi ảnh, chưa gồm tạo lại, ảnh, nâng độ phân giải hoặc phần đã chi.

Mỗi lô Omni phải xác nhận tổng trước khi gửi. Dịch vụ 44410 kiểm tra lịch thời lượng, thứ tự, phiên, dự án và không gửi lại vị trí đã giữ. CLI nhận trần riêng từng clip. Giá không rõ hoặc vượt trần thì dừng. Nếu mất kết nối sau khi gửi, kiểm tra Flow trước khi xác nhận lô mới.

Lỗi 46 của gflow 0.124.0 là yêu cầu xác nhận tải ảnh. Tách UPLOAD_CONSENT khỏi kiểm tra giá ảnh và báo BUSY nếu hồ sơ bị khóa. Mở `scripts/open-flow.ps1` từ thư mục dự án, vào dự án trống NextSocial price check trong ns-check, chọn tải khung đầu, tự đọc và xác nhận nếu đồng ý. Đóng cửa sổ thủ công trước khi chạy lại. Omni đợi giá ổn định, dừng nếu giá thay đổi, không rõ hoặc vượt trần.

Local web consent-43549ec5 và dịch vụ 44410 đã cập nhật. Studio, API và dịch vụ trả HTTP 200. Typecheck web, Docker build, 11 test Python, clip-cost.test.mjs và Chrome ai-browser.mjs --flow-cli --gallery --clips --flow-files --stale-shot --studio-layout --omni với Flow giả lập đạt. Flow thật trên dự án trống báo 4 tín dụng cho Omni 360p x1 dài 4 giây cả khi đọc lại. Chưa tải ảnh, nhập prompt, xác nhận điều khoản hay tạo clip. Chưa kiểm chứng sau khi gắn ảnh.


## 30/12/2026 · Sửa lỗi tạo lô ảnh Windows

Tái hiện UnicodeEncodeError cp1252 khi gflow chọn model, chưa gửi. Chạy tiến trình lô với -I -X utf8 và ghi log bỏ đi bằng UTF-8. Sau sửa, một lần thử x1 báo giá 0 đi đến bước gửi, cầu nối trả 429 QUOTA và không có PNG. Không thử ảnh thứ hai. Mã cũ nhận diện quá rộng nên chưa kết luận chính xác loại giới hạn. Đã tách MODEL_QUOTA, RATE_LIMIT và FLOW_UI. Thời gian đặt lại chỉ là ước tính từ lịch sử local. Chưa xác minh lô thật thành công, lần sau cần xác nhận mới trước khi thử.

Web flow-06b32b30 và dịch vụ 44410 đã cập nhật. Tám test Python đạt. Chrome ai-browser.mjs --flow-cli --gallery --reference-voice --flow-files --stale-shot --flow-quota đạt với Flow giả lập.

## 30/12/2026 · Studio V08–V11

- V08 · Hiệu ứng Mandela dùng 2 lượt Codex và 2 lượt Antigravity. Từ 3 tài liệu, tạo bản nháp 12 dòng, 5 cảnh, 15 khung. Đã nối ví dụ dòng 9. Dòng 7 còn cần khớp với hình vẽ từ trí nhớ. Trạng thái DRAFT/SCRIPT. Đã lọc góp ý trùng dòng, loại và nội dung. Tệp local .local/v08-mandela/kich-ban.md. Không ghi vào dự án đang làm.
- V09 · Giữ tối đa 8 ảnh tham chiếu đã kiểm tra SHA-256 trong lô, dùng lại cả JPEG vừa lưu. Giữ kiểm tra phiên bản và nhân vật. Chưa đo thời gian Flow thật.
- V10 · Cho tạo clip 0 credit theo nhóm ảnh đã duyệt, bỏ qua ảnh chưa duyệt và clip đã có. Kiểm tra trần 600 ký tự trước khi gửi. Đã thử trên Chrome với phản hồi Flow giả lập, MP4 có sẵn. Chưa gửi Flow thật.
- V11 · Worker căn clip về 30 fps theo thời gian nguồn. Xem trước MP4 với phụ đề Việt theo thời lượng từng khung trước khi tải. Test Chrome, FFmpeg và ffprobe đạt với bản thử 9 khung dài 70,201 giây, gồm clip 24 fps, ảnh tĩnh, audio thử và phụ đề. Đây là bài thử tách biệt với V08.

Web và worker local media-6f67f025, API team-af7d1731. Kiểm thử ai-browser.mjs --flow-cli --gallery --flow-files riêng từng nhánh --clips, --long và --reference-voice. 29 test sequence và editorial-pipeline đạt.

## 30/12/2026 · Codex Team và tiếp tục kịch bản

Web/API team-af7d1731 và hai tiến trình CLI local đã cập nhật. Team dùng cùng điều kiện với Free/Plus/Pro, hasCredits phải là false và cả hai khung dùng dưới 95%. Antigravity còn ít nhất 10% tuần. EditorialStatus.reason có mã CODEX_* và AGY_* trong OpenAPI, vẫn đọc LIMIT cũ. Dùng Tiếp tục với cùng runId và nội dung đã lưu trong 24 giờ.

Đã kiểm tra trực tiếp quota both, không gửi prompt. 19 test, editorial-db và editorial-browser --directed trên DB riêng với AI giả lập đạt, gồm hết hạn mức giữa các bước, tải lại và giữ lượt viết. Kịch bản local còn PAUSED trước tìm nguồn, chưa thực thi AI thật.

## 30/12/2026 · Sửa phiên đăng nhập tab CLI

Web cli-8c77c9f9 và scripts/cli-accounts.mjs dùng /api/v1/cli/{workspaceId} đúng Path cookie. Bản cũ /cli/ thiếu cookie và báo nhầm quyền. Chrome --cli-settings dùng phiên DB thử và kiểm tra OWNER qua API thật, mô phỏng phản hồi CLI và đổi tài khoản. 19 test đạt. Local web và API 200, cầu nối thiếu cookie 401 và phiên giả 403. Chưa dùng phiên Chrome cá nhân.

## 30/12/2026 · Tài khoản CLI local

Cài đặt AI → Tài khoản CLI (?tab=cli). scripts/start-local-https.ps1 gọi scripts/start-cli.ps1 cho workspace editorial. Dịch vụ HTTPS 127.0.0.1:44411 kiểm tra Origin, phiên và OWNER. Đọc Codex, agy, Claude Code. Chỉ mở lệnh đăng nhập cố định khi xác nhận, không tự đăng xuất. Codex Team đã được hỗ trợ theo cập nhật bên trên. Claude xem /usage khi đăng nhập.

Web cli-5f60990a local. 19 test cli-accounts và editorial-pipeline đạt, ai-browser.mjs --cli-settings dùng mock, HTTPS thiếu cookie trả 401. Đã đọc quota thật qua snapshot(), chưa đổi tài khoản hay xác nhận OAuth thật qua web.

## 30/12/2026 · Tạo ảnh hàng loạt trong Studio

Web batch-c9de80b9 và cầu nối 44410 đã chạy local, health 200. Build Docker, 6 test Python, thử client giả lập 6 ảnh và Chrome 9 shot có giả lập Flow đều đạt. Chưa đo trên Flow thật.

## 30/12/2026 · V08 · Duyệt mạch kể từng cảnh

Đã cập nhật scripts/editorial-flow.mjs và bộ điều phối. 17 kiểm thử pipeline đạt, test CLI và DB thử đạt, Chrome kiểm tra nhận bài và mở lại nháp trên 3 kích thước, 2 giao diện. Lint trả 0 với 18 cảnh báo, 254 thông tin. Không đổi giao diện, schema DB hoặc API công khai. Chưa gửi chủ đề mới tới AI thật. [Ví dụ trước khi dựng](EDITORIAL_WORKFLOW.md).

## 30/12/2026 · S14 · Khóa API VieNeu

Web và API chạy voice-key-db4570c6. Build 6/6, typecheck 8/8, kiểm thử 36/36. Lint trả 0 với 18 cảnh báo và 254 thông tin. OpenAPI, fixture và Chrome --eleven với API giả lập đạt. Đã gỡ mock và chạy lại --reference-voice, kiểm tra danh mục 714 giọng, phát mẫu 6,793 giây qua localhost:44409. Chưa có khóa thật để xác minh số dư và tạo lời bằng token. Không gọi dịch vụ tính phí.

## 30/12/2026 · S14 · VieNeu V4 và ElevenLabs

- Cài đặt AI → Giọng đọc có hai nhóm, bộ lọc vùng miền, giới tính và tìm không dấu. VieNeu dùng mẫu thu sẵn khi nghe, lưu lựa chọn riêng khi yêu cầu. Giữ giọng ElevenLabs cũ và giọng riêng của Video Skills. Đối chiếu nhà cung cấp và revision khi tạo lời.
- Kiểm tra thật trên localhost:44409. Danh mục trả 714 giọng, phát mẫu Duyên Hà My 6,793 giây trên Chrome. Không thay đổi mặc định của workspace chính. VieNeu báo HTTP 429 vì hết quỹ miễn phí chung dù hạn mức IP vẫn còn. Chưa xác nhận tạo lời mới thành công trên dịch vụ thật. Không dùng gói trả phí.
- Build 6/6, typecheck 8/8, 36/36 unit, lint trả 0 với 18 cảnh báo và 253 thông tin. Kiểm tra OpenAPI và fixture đạt. Chrome ns-video-test chạy --eleven với mock rồi gỡ mock, kiểm tra lại --flow-cli --gallery --reference-voice --flow-files --stale-shot --studio-layout. Mẫu thật và lưu thử trên DB riêng đạt. Đã thử chuyển nhà cung cấp, xác nhận, phân quyền, tệp hỏng, hết hạn mức, khôi phục ElevenLabs và đồng bộ thời lượng. Xem [kiểm thử](../engineering/TESTING.md).
- Đã cập nhật API và web local, không thêm migration, không chạy CI hoặc production.

## 30/12/2026 · V04–V07 đã cập nhật localhost:44409

- Chạy pilot riêng với Codex và Antigravity qua bộ điều phối CLI, 3 chủ đề, 45 dòng thành 49 khung giữ nguyên lời, hai lượt cần sửa và một bản thiếu căn cứ. Đã sửa hướng dẫn viết và cách chọn nguồn từ phản hồi thực tế. [Chi tiết từng chủ đề](EDITORIAL_WORKFLOW.md).
- gflow-cli 0.124.0 nhận hai ảnh dọc giá 0 qua t2i và i2i có ảnh tham chiếu. Trước khi gửi gặp lỗi mã hóa từ trình thử Windows và khóa hồ sơ, không tắt phiên người dùng. Giữ được nhân vật nhưng ảnh hai chưa đúng động tác. Bổ sung cách xử lý insert shot và gợi ý đổi góc sau lần thử. Test cầu nối offline đạt 5/5.
- ElevenLabs Free qua API nghe thử, eleven_flash_v2_5 trả PCM 16 kHz dài 3,112 giây có tín hiệu. Lô chín khung dùng phản hồi thử và API lưu thật của ns-video-test. Đã kiểm tra từ chối, dừng hạn mức, tải lại, tiếp tục và thời lượng. Chưa thử lô thật.
- Build 6/6, typecheck 8/8, 36 kiểm thử backend, 8 CLI, 15 pipeline, kiểm thử DB editorial đạt. Lint trả 0 với 18 cảnh báo và 234 thông tin. Chrome đạt bản nháp và khôi phục, tham chiếu theo nhóm, bỏ ảnh cũ khi dự án thay đổi, giọng, clip và bố cục. Bài clips gặp một timeout chờ networkidle ở cuối, chạy lại đạt. FFmpeg dựng MP4 thử 70,201 giây từ tệp có sẵn và âm thanh thử. Chưa dựng phim hoàn chỉnh cho ba chủ đề. Không đăng bài hay push.
- Docker local ghim v07-43ef8953 cho web và API. Studio và API ready trả HTTP 200. Host có heartbeat, Flow trả gflow-2. Bản thử lưu tại .local/v04. Không thêm dự án vào workspace thật.

## 30/12/2026 · A03 đã cập nhật localhost:44409

Đã hoàn tất bước bị gián đoạn. `pnpm.cmd build` đạt 6/6, `pnpm.cmd typecheck` đạt 8/8, `pnpm.cmd test` đạt 36/36 và `pnpm.cmd lint` trả 0 với 18 cảnh báo và 232 thông tin. Bộ CLI và pipeline đạt 21/21. editorial-db đạt. Trên cụm ns-video-test, Chrome chạy editorial-browser với --directed và --directed --draft --reopen. Đã kiểm tra quay lại đúng dự án để nhận bản nháp, giữ nhãn và tài liệu tham khảo sau khi tải lại. Dữ liệu AI dùng mẫu.

Đã xác nhận ảnh ab9a3698 trên cụm thử trùng với ảnh web/API ở ns-p1-takeover. Kiểm tra cấu hình Compose, volume, migration hiện hành, HTTPS 200 và heartbeat bộ điều phối. Không đổi schema DB, không tự chạy lượt AI, không push hoặc triển khai production. Chưa chạy CI.

## 30/12/2026 · A03 trả bản nháp có phân cảnh trên cụm thử

Đã tách DRAFT khỏi SUCCEEDED và lưu ghi chú cùng bản phân cảnh. Đã thử trên ns-video-test với dữ liệu mẫu, gồm trường hợp rời trang, quay lại đúng dự án nhận bản nháp và tải lại. Docker build, typecheck, kiểm tra contracts, test backend, CLI, pipeline và DB thử đạt. Lint trước lần bổ sung --reopen còn 18 cảnh báo, 232 thông tin. Lệnh chạy lại build và lint bị chặn do hạn mức xét duyệt tự động. Chưa cập nhật bản đang sử dụng hoặc chạy CLI AI thật. Xem [bàn giao](HANDOFF.md).

## 30/12/2026 · Video Studio V01–V03

Web và API local dùng nextsocial-studio:shots-977c8f8f. Đã khởi động lại host biên tập khi hàng đợi trống. Không thêm migration, không thay bản phân cảnh cũ. [Cách dùng](VIDEO_STUDIO_V3.md) và [lệnh kiểm thử](../engineering/TESTING.md).

- V01 bổ sung direction trong lượt viết và phản biện, không thêm lượt model riêng. Mỗi câu có thể có 1–4 khung. Dùng cụm từ làm mốc, giữ lời và tổng thời lượng, không đổi số dòng trích dẫn. Bỏ mốc mơ hồ, quá ngắn, cắt số đo hoặc trùng mô tả. Nếu không có chỉ dẫn thì giữ khung gốc.
- V02 tạo hồ sơ tối đa ba người, gắn nhân vật bằng ID và kế thừa địa điểm theo cảnh. Hồ sơ đã có ưu tiên. Dùng prompt, không bảo đảm khuôn mặt giống hệt. V03 kiểm tra ID, revision, ảnh gốc và prompt trước khi gửi và nhận, dừng khi bản đã đổi. Vẫn cần xác nhận tạo ảnh và duyệt trước clip.
- Đạt build 6/6, typecheck 8/8, 36 test backend, 7 direction, 8 CLI, 12 pipeline, editorial-db, editorial-browser cả hai chế độ và test:studio. Lint trả 0, còn 18 cảnh báo và 232 thông tin. Chrome thử 6 dòng thành 7 khung, tải lại giữ đúng nhân vật và bối cảnh, từ chối ảnh muộn khi tab khác sửa, khôi phục sau dừng, chỉ thay ảnh được chọn. Bộ --long trên DB thử dựng MP4 70,201 giây với H.264, AAC, phụ đề, kiểm tra thứ tự lời và chuyển động. Thêm -count_packets để ffprobe đọc hết đầu vào trên Windows.
- Chưa dùng CLI AI hay Google Flow thật trong đợt này. Mẫu và ảnh có sẵn chỉ kiểm tra đường dữ liệu và bản dựng. Lượt gần nhất trước cập nhật dừng ở A03 với NO_SUPPORT. V01–V03 chỉ được áp dụng sau khi kịch bản được duyệt. Cần đánh giá bằng một lượt thực có xác nhận. Chưa chạy CI, chưa push, chưa phát hành.

## 30/12/2026 · A03 xử lý khi nguồn và phản biện chưa đạt

Lượt cũ về bầu trời chỉ có một nguồn. Lượt hiệu ứng Mandela có ba tài liệu nhưng dừng ngay ở lượt duyệt đầu, chỉ lưu REVIEW. Không thể kết luận nguyên nhân chi tiết từ dữ liệu đó. Tra cứu công khai lại từng câu hỏi nhận ba tài liệu mỗi chủ đề. Chưa dùng CLI thật để viết lại. Giữ nguyên bốn lượt đã dừng.

Bản local multi-35f3ebcb bổ sung tìm theo thuật ngữ, trích theo câu, thử lại kho lỗi khi thiếu tài liệu và phân loại lý do dừng. Cho phép sửa kết luận lần đầu hoặc kiểm tra lại cặp trích dẫn trong ngân sách đã xác nhận. Giữ yêu cầu hai nguồn. Tải lại bản chưa có cảnh sẽ mở đúng chế độ để viết lại. [Chi tiết](EDITORIAL_WORKFLOW.md).

Đạt pnpm.cmd test:editorial (8 CLI, 12 pipeline, DB thử), pnpm.cmd test (32), pnpm.cmd typecheck (8/8), pnpm.cmd lint (18 cảnh báo và 229 thông tin), Docker build và Chrome editorial-browser với phản hồi mẫu. Thử được thiếu nguồn, tải lại, xác nhận viết lại cùng chủ đề, tạm dừng và lưu phân cảnh. Chưa chạy CI. Lượt thật tiếp theo cần Owner xác nhận trong Studio.

## 30/12/2026 · Studio A03 tìm và kiểm chứng nhiều nguồn

Đã cập nhật API và web local sang ảnh nextsocial-studio:multi-56daf3c8 và chạy host Windows mới. Không đổi schema DB. Hai lượt INSUFFICIENT của bản cũ được giữ nguyên. Lượt mới chỉ bắt đầu sau khi Owner xác nhận research=multi@1. Khóa Redis và mã model tách khỏi lượt cũ. Tải lại Studio trước khi thử. [Hướng dẫn và giới hạn](EDITORIAL_WORKFLOW.md).

- Wikipedia tiếng Việt và Crossref, thêm Europe PMC cho chủ đề tâm lý và sinh học hoặc NASA Science cho chủ đề phù hợp. Tối đa ba tài liệu. Lọc trùng trước khi viết, yêu cầu hai trích dẫn khác nguồn cho câu chốt, đối chiếu số dòng và nội dung. Còn phụ thuộc đánh giá ngữ nghĩa của người phản biện.
- Thử truy vấn công khai trên mười chủ đề trong quá trình hiệu chỉnh. Truy vấn cuối cho hiệu ứng Mandela trả về một bài Europe PMC và hai bài qua Crossref. Chủ đề bầu trời xanh trả về NASA Science và hai bài qua Crossref. Đây là tài liệu ứng viên. Các chủ đề khó hoặc nhiều nghĩa vẫn có thể thiếu bằng chứng hoặc có bài lệch trọng tâm.
- Đạt build Docker, typecheck 8/8, 32 kiểm thử backend, 8 CLI, 8 pipeline, kiểm thử API với DB thử và Chrome với dữ liệu mẫu ở ba chiều rộng và hai giao diện. Hai liên kết còn sau khi tải lại. Lint trả 0, còn 18 cảnh báo và 229 thông tin toàn dự án. API ready và Studio HTTPS trả 200. Chưa chạy CI hoặc gọi hai CLI thật để tạo kịch bản đa nguồn. Không push hay triển khai production.

Kế tiếp nên duyệt thủ công chất lượng trích dẫn trên một bài thực tế trước V01–V03. Không tự dùng hạn mức, tạo video hoặc đăng bài.

## 30/12/2026 · Studio A01–A06 đã nối trên local

API và web dùng ảnh editorial-3b19ad5d, đã áp dụng migration 202612290021_studio_runs. Sao lưu trước thay đổi tại `.local/p1-takeover/before-editorial-20261229-174425.dump`, đã kiểm tra danh mục và SHA-256. Docker, dịch vụ HTTPS và host local đã chạy lại ngày 30/12. [Cách khởi động và sử dụng](EDITORIAL_WORKFLOW.md). Sau khi khởi động lại Windows dùng `./scripts/start-local-https.ps1`.

Thử thật với câu hỏi về bầu trời xanh. Codex trả ba hook, Antigravity chấm 7/6/5 và đề nghị giải nghĩa tán xạ trước khi gọi tên. Dừng ở REVISING theo giới hạn đã chọn. Hạn mức agy hiển thị còn 86% sau thử nghiệm. Chưa chạy toàn bộ vòng sửa thật trên web. Lượt thử bằng mẫu đã qua kiểm tra sửa và chấm lại, hủy xác nhận, dừng, tải lại, nhận kết quả và lưu nguồn.

Đạt build Docker, typecheck 8/8, 32 kiểm thử backend, 39 kiểm thử biên tập trước đó, 8 kiểm thử CLI, 4 kiểm thử pipeline, editorial-db, editorial-browser, studio-history, Chrome --studio-v3 và --skills-knowledge. Lint trả 0 với 18 cảnh báo và 229 thông tin. Chưa chạy CI, không push hoặc triển khai production.

Bước tiếp theo là kiểm chứng chất lượng sau sửa, bổ sung nguồn độc lập và triển khai V01–V03 theo [bảng công việc](TASKS.md). Chưa mở đăng thật.

## P2.2 · Phản biện bằng Codex và Antigravity

Đã chạy hai lần bằng tài khoản thật trên hồ sơ xe buýt giả định trong thư mục tạm, DB trong bộ nhớ, mỗi lần giới hạn 3 lượt. Lần đầu thiếu phản hồi kiểm chứng. Sau khi tăng thời gian chờ agy lên 180 giây, lần hai nhận đủ bản viết và hai phản hồi cùng digest. Kết quả HOOK do câu mở trong fixture lệch câu hỏi chính và chi tiết dừng đón khách thiếu chứng cứ. Hạn mức tuần agy hiển thị từ 100% xuống 90%. Không gọi Claude hoặc dùng API key.

Đạt pnpm test:cli 8/8, node --test các bộ evolution, direction, script-review, hooks, research, topic-skills 39/39, pnpm test 32/32, pnpm typecheck 8/8 (cảnh báo git diff), lint 5 file nguồn và test sạch. Chưa chạy CI. Bước tiếp theo là sửa hook theo phản hồi, giữ điều kiện kiểm chứng độc lập và nối host với StudioRun. Studio web chưa tự gọi CLI.

## P2.2 · Cài Antigravity CLI trên Windows

Đã cài agy 1.6.5 vào thư mục mặc định của người dùng, xác nhận SHA-512 và chữ ký Google LLC, kiểm tra PATH người dùng. Mở terminal mới, chạy `agy login` rồi `agy usage` để kiểm tra tài khoản. `pnpm cli:doctor` nhận cả bốn CLI. Kiểm thử điều phối ngoại tuyến đạt 5/5. Chưa đăng nhập agy, chưa gọi model hoặc chuyển tuyến hiện có sang Antigravity.

## P2.2 · Thử CLI với chủ đề hai xe buýt

Codex CLI trả lời được qua ChatGPT Plus trong thư mục tạm với đề bài giả định. Claude chưa đăng nhập. Gemini CLI liệt kê được model nhưng Google từ chối tài khoản cá nhân theo [thông báo ngừng hỗ trợ](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals). Chưa thấy agy trong PATH. Chưa chạy phối hợp ba vai qua Studio. Cần đánh giá Antigravity CLI hoặc Gemini API Free trước khi chọn tuyến Google. Không tự chuyển sang API trả phí.

## P2.2 · Điều phối phản biện trên máy chủ local

Đã kiểm tra lệnh trợ giúp và phiên bản Claude Code 2.1.358, Codex CLI 0.180.0-alpha.5.1 và Gemini CLI 0.74.1. [Hướng dẫn chạy và giới hạn](EDITORIAL_WORKFLOW.md). Bản thử nhận hồ sơ nghiên cứu và hook đã chọn. Lưu kết quả từng lượt vào SQLite riêng, có kiểm tra quyền qua hàm do host cấp và giới hạn 9 lượt. Thử ngoại tuyến 5/5, hồi quy biên tập 38/38, backend 32/32, build contracts và API đạt, typecheck 8/8. Lint trả 0 với 18 cảnh báo và 229 thông tin. Không đăng nhập, không gửi prompt thật, chưa chạy CI hay cập nhật stack.

Tiếp theo nối StudioRun với host qua hàng đợi, đọc lại quyền workspace và phiên bản từ API, cấp môi trường cô lập với chính sách chặn công cụ và kiểm soát hạn mức thực. Chưa bật model thật hay thay đổi Video Studio. Trước khi chạy lại lượt mất kết nối cần xác minh trạng thái để tránh tính phí hai lần.

## P2.1 · Tích hợp bước tạo bản nháp trong Studio

Đã nối [kế hoạch biên tập một lượt](EDITORIAL_WORKFLOW.md) vào luồng từ chủ đề, ưu tiên cấu trúc mới. Đạt build Docker thử, 8/8 typecheck, 32/32 backend, 38/38 tích hợp ngoại tuyến, ai-adapters, studio-history và Chrome --skills-knowledge, --studio-v3. Lint trả 0 với 18 cảnh báo và 229 thông tin. Model và phản hồi giả lập, không gọi dịch vụ thật. Chưa cập nhật stack đang sử dụng, chưa chạy CI.

Bước tiếp chuẩn bị điều phối nhiều lượt có lưu trạng thái và quyền theo workspace trước khi gọi CLI hoặc model. P2.1 mới tích hợp hướng dẫn và kiểm tra đầu ra một lượt. Việc mở tài liệu, phản biện độc lập, chia nhiều khung cho một dòng và cải tiến skill chưa chạy tự động trong Studio.

## P1.6 · Đề xuất sửa và so sánh skill ngoại tuyến

Đã kiểm tra [vòng đề xuất](SKILL_EVOLUTION.md) với lỗi lặp hình, hai đề bài mới và một đối chứng ngoài nhóm. Chạy `pnpm preview:evolution` và [kiểm thử](../engineering/TESTING.md). Đạt local build contracts và API, 36/36 bài tích hợp gồm 10 bài mới, 32/32 backend, 8/8 tác vụ typecheck. Lint trả 0 với 18 cảnh báo và 228 thông tin. Chưa chạy CI. Mẫu và phiếu giả lập chỉ dẫn đến MANUAL_REVIEW. Không có tự cập nhật hoặc đo hiệu quả thật.

Bước tiếp nối thử từ Studio vào bộ điều phối với dữ liệu riêng từng workspace. Ưu tiên lưu bền từng phiên, nguồn, phản hồi, quyền và phiên bản. Kiểm tra hủy, gửi lại và giới hạn chi phí trước khi dùng AI thật. Giữ FREE_ONLY và các mẫu đã ghim.

## P1.5 · Duyệt phân cảnh ngoại tuyến

Đạt [luồng phân cảnh](EDITORIAL_WORKFLOW.md) với 6 dòng thành 9 khung thuộc 4 cảnh. Chạy `pnpm preview:direction` và bộ lệnh trong [kiểm thử](../engineering/TESTING.md). Đạt local build contracts và API, 26/26 bài tích hợp gồm 7 bài mới, 32/32 backend, 8/8 tác vụ typecheck. Lint trả 0 với 18 cảnh báo, 228 thông tin. Phiếu mô phỏng. Chưa tích hợp Studio, gọi model, kiểm chứng hình thật, chạy CI hoặc phát hành.

Bước tiếp P1.6 thử phân loại nguyên nhân các lượt sửa, đề xuất thay đổi skill nhỏ và so sánh mù trên nhiều đề bài. Tách lỗi dịch vụ, sở thích kênh và lỗi skill. Không tự thay mẫu ghim hoặc áp dụng bản mới.

## P1.4 · Phản biện lời kể ngoại tuyến

Đã kiểm tra [vòng viết và phản biện](EDITORIAL_WORKFLOW.md) với vai trò mẫu. `pnpm preview:script` cho thấy hai nhận xét cùng một câu được xử lý bằng một bản sửa. Kiểm tra cục bộ đạt build contracts và API, 19/19 bài tích hợp ngoại tuyến gồm 8 bài mới, 32/32 backend và typecheck 8/8. Lint trả 0 với 18 cảnh báo và 228 thông tin. Chưa chạy CI hoặc gọi model thật. Kết quả mới giữ trong bộ nhớ, chưa gắn giao diện Studio.

Bước tiếp P1.5 kiểm tra mục đích từng khung, chuyển động, liên tục nhân vật và bối cảnh, khung minh họa sai giả định. Dùng checkDirection để giữ lời đã duyệt, giữ trạng thái chờ VISUAL khi thiếu phản biện hình.

## P1.3 · Hook và chủ đề What if

Đã có [hướng dẫn và quy trình ngoại tuyến](WHAT_IF_HOOKS.md) từ hồ sơ P1.2 tới duyệt câu mở và kiểm tra lời chốt. Chạy `pnpm preview:hooks`. Dùng nội dung và phiếu mẫu, chưa kết nối model hay Studio. Đạt build contracts/API, 11/11 kiểm thử hooks, research và topic-skills, 32/32 backend, typecheck 8/8. Lint trả 0 với 18 cảnh báo và 228 thông tin.

Bước tiếp P1.4 thử phản biện lời kể trên cùng hồ sơ, khóa phiên bản và kiểm tra giả định với phản ví dụ. Chưa tự động cấp quyền gọi dịch vụ.

## P1.2 · Phân tích ý tưởng và bằng chứng ngoại tuyến

Đã thêm [bước nghiên cứu](EDITORIAL_WORKFLOW.md) trước hook. Chạy `pnpm preview:research` để xem tình huống hai chuyến xe giả định. API nội bộ tạo hướng dẫn theo chủ đề, tìm đoạn theo từ trong kho cấp sẵn, kiểm tra liên kết câu hỏi, luận điểm, nguồn, phản chứng và bản duyệt độc lập. Phần duyệt kịch bản kiểm tra đúng mã luận điểm cho từng câu trả lời.

Đạt local build contracts và API, 6 bài research, 1 bài topic-skills, 32/32 backend, 8/8 typecheck. Lint trả 0 còn 18 cảnh báo và 228 thông tin. Chưa chạy CI, thu thập web, gọi model, lưu hồ sơ nghiên cứu vào DB hoặc gắn vào UI Studio. runId trong ví dụ là giả định.

Tiếp theo P1.3 thử ba hook khác góc kể từ cùng hồ sơ đã duyệt. Kiểm tra lời hứa, hình đầu và khả năng trả lời dựa trên nguồn. Chỉ cho phép dùng tập luận điểm đã duyệt. Trước khi nối runtime cần lấy định danh từ máy chủ, lưu hồ sơ theo workspace và gắn với lượt thật.

## P1.1 · Lịch sử lượt tạo trong Studio

Gateway lưu StudioRun khi chuẩn bị gửi tác vụ văn bản hoặc hình ảnh có itemId. Xác minh skillRef nếu có. Ghi dấu vân tay HMAC của yêu cầu thực gửi, không ghi prompt hoặc kết quả vào bảng này. Dùng lại runId sau khi mất cache trả 409. Xem [quy tắc và giới hạn](../AI_GATEWAY.md).

Đã kiểm tra local với migration 202612290021_studio_runs trên ns_video_test, chạy lại không còn migration chờ và chạy đủ 22 migration trên PostgreSQL 16 trống tạm thời. Đạt Docker build, typecheck 8/8, backend 32/32, topic-skills, studio-history, ai-adapters, ai-quota, OpenAPI, Chrome --skills-knowledge và --studio-v3. Lint trả 0 với 18 cảnh báo, 228 thông tin. Phản hồi AI giả lập. Chưa triển khai stack đang dùng, chưa chạy CI.

Tiếp theo thử P1.2 với nguồn mẫu cách ly, liên kết chứng cứ và nhận xét với từng lượt trước khi xem xét nguồn thật. Bản ghi STARTED gián đoạn cần quy trình đối soát, không tự gửi lại.

## Skill theo chủ đề · P0 cho luồng viết từ ý tưởng

Xem [thiết kế lựa chọn, đánh giá và quay lui](SKILL_EVOLUTION.md). Đã tích hợp cho lệnh creative ở chế độ topic. Bảy mẫu có production.packId phiên bản 1. API dùng topicRoute từ contracts để ghép chỉ dẫn theo chủ đề, cách kể, hook và phân cảnh. Studio lưu sequence.route cùng bản phân cảnh. Mẫu Kiến thức giữ cấu trúc bốn phần khi sửa lời. Dữ liệu cũ thiếu mã dùng quy tắc cũ. Không đổi mặc định kênh hoặc chạy AI thật.

Kiểm tra local ngày 29/12/2026 đạt build contracts và API, typecheck 8/8, pnpm test 32/32, kiểm thử riêng tests/integration/topic-skills.test.mjs với fetch giả lập 1/1, check_contracts và check_pack. Lint trả 0 với 18 cảnh báo và 225 thông tin. Chưa đánh giá đầu ra model thật.

Đã kiểm tra trên Chrome headless, API và PostgreSQL ns_video_test với Docker image thử riêng. Đạt --skills, --skills-knowledge, --studio-v3 và --sequence của tests/integration/ai-browser.mjs. Mẫu sửa giữ ghim v1 qua v2 và nhân bản. Sau bỏ ghim, dự án giữ bản chụp v1. Tạo từ chủ đề với phản hồi AI giả lập, lưu bản phân cảnh thứ hai và mở lại đủ 4 phần, 8 cảnh, 18 khung. Kiểm tra quyền, xung đột và mã phiên bản lạ. Đã thêm --skills-knowledge vào test:studio. Chưa chạy toàn bộ test:studio hoặc cập nhật stack đang sử dụng.

Lịch sử phía máy chủ được bổ sung tại P1.1. Chưa có tự nâng phiên bản.

## Quy trình phản biện trước khi dựng · Thiết kế và kiểm tra ngoại tuyến

Đã lưu [phân công và hướng dẫn biên tập](EDITORIAL_WORKFLOW.md), EditorialDraft và editorialDecision trong packages/contracts/src/editorial.ts. Chưa gắn vào luồng Studio. Không thay giao diện, gọi CLI, tìm nguồn thực tế hoặc tiêu hạn mức. Đạt 30/30 bài pnpm test gồm 4 bài mới, 8/8 tác vụ typecheck. Tiếp theo cần thử runner cách ly với nguồn mẫu và phiên bản bất biến, kiểm tra quyền, giới hạn lượt và khả năng chạy tiếp khi mất kết nối trước khi thử với nhà cung cấp thật. Không tự mở quyền GPT có phí cho tự động hóa.

## 29/12/2026 · Quy tắc dùng chung và xóa dự án Studio

Đã gỡ mẫu bầu trời trên giao diện. Các chỉ dẫn được cải tiến trong skill để phân biệt hiện tượng, lịch sử, khái niệm, so sánh và quy trình. Dữ liệu mẫu chuyển sang tests/fixtures. Không thêm giao diện theo chủ đề. Bản lưu cũ không bị sửa. Chưa đánh giá chất lượng đầu ra của model thật trong lượt này.

Thùng rác Studio hỗ trợ xóa mềm và khôi phục theo quyền kênh. Không hủy lịch, xóa bài hoặc tài nguyên. Đã triển khai local migration 202612290020_studio_trash, đối soát 4 dự án và 15 bản phân cảnh, không dự án nào vào thùng rác. Ba dịch vụ healthy. Đã đạt 26 unit, 8 tác vụ typecheck, ai-adapters, --knowledge, --trash, test:studio, OpenAPI, kiểm tra migration từ schema trống trong giao dịch rollback và DB thử có dữ liệu. Cụm thử đã dừng. Chưa chạy CI hoặc phát hành.

## 29/12/2026 · Cải tiến Kiến thức và AI tự chọn

Đã bỏ bối cảnh bàn thí nghiệm bắt buộc. Kiến thức mới chia chủ đề thành Quan sát, Giải thích, Đối chiếu và Kết luận. Từ chủ đề có 10–24 khung cho bộ này. Bản cũ giữ nguyên, chọn lại Kiến thức, lưu rồi Viết lại từ chủ đề nếu cần. Mở dự án bầu trời và bấm Xem mẫu Kiến thức để đọc bản 8 cảnh, 18 khung, khoảng 87 giây. Mẫu và tài liệu tham khảo trong [Skill Engine](../SKILL_ENGINE.md). Không ghi đè nội dung đã lưu.

Đạt 26 unit, 8 tác vụ typecheck, ai-adapters, --knowledge, test:studio, story-images, Docker build và kiểm tra tài liệu. Đã cập nhật web, API, worker local. Cụm thử đã dừng. Chưa gọi AI, Flow, ElevenLabs thật hoặc xuất video từ bản mẫu. Bước kế tiếp là đánh giá phản hồi thật sau khi chủ dự án xác nhận gửi trong Studio.

## 29/12/2026 · Thử từng model trong Cài đặt AI

Mở /workspaces/{workspaceId}/ai?tab=probe. Owner/Admin xác nhận từng lượt thử văn bản. Local có 46 ID OpenAI đủ điều kiện gửi thử có phí trên phiên bản khóa hiện tại và 6 Gemini FREE_ONLY. Đây là quyền thử, chưa có xác nhận hoạt động thật. GPT chưa được sử dụng cho kịch bản. Không tự gửi hoặc thử hàng loạt. Kết quả chỉ giữ trong mục đang mở.

Đã chạy 25 unit, 8 tác vụ typecheck, Docker build, ai-quota.mjs, ai-browser.mjs --probe, --board --example --prompt và --studio-v3 với dịch vụ giả lập. Đã kiểm tra OpenAPI, fixture, 3 chiều rộng, xác nhận, chống gửi lặp và thông báo lỗi. Bản local đã cập nhật, web/API/worker healthy, cụm thử đã dừng. Chưa chạy CI hay gọi nhà cung cấp thật trong thay đổi này.

## 29/12/2026 · Kịch bản từ ý tưởng với Gemini và OpenAI

Đã đối chiếu nhật ký Gemini của workspace local, cùng khóa chỉ được kiểm tra lại. Đồng bộ sáu model đã duyệt từ v2 sang v3. Từ nay kiểm tra lại cùng khóa giữ revision, thay hoặc gỡ khóa tăng revision. Sau 24 giờ bấm Kiểm tra kết nối. GPT có danh sách model, chưa có quyền FREE_ONLY. Không đổi khóa hoặc mở thêm model.

Đã dùng hết một lượt thật được phép qua adapter Gemini 3.8 Flash với chủ đề Hiệu ứng Mandela. HTTP 503, chưa có kịch bản thật. Không tự gửi lại. Studio tạm dừng model Gemini lỗi UNAVAILABLE hoặc WAITING_QUOTA 60 giây. Người dùng bấm lại và xác nhận model trước mỗi lượt. Cần kiểm chứng chất lượng phản hồi thật khi người dùng chủ động gửi.

Đạt 25 unit, typecheck 8/8, Docker build, ai-adapters.mjs, ai-quota.mjs, kiểm tra Gateway 503 giả lập với Redis thử và Chrome --studio-v3 đổi model sau xác nhận, lưu và tải lại. --board --example --prompt đạt trước bản bổ sung xử lý 503. Không gọi OpenAI thật. Không đổi DB, chưa chạy CI.

## 29/12/2026 · Nghe thử trước khi lưu và phân cảnh theo chủ đề

Một lượt thử thật đã xác nhận gói ElevenLabs Free, giọng professional trả HTTP 402 payment_required. Chưa có âm thanh thật, không đổi giọng đã lưu. Owner/Admin chọn Kiểm tra kết nối, chọn giọng Có sẵn rồi Nghe thử tiếng Việt trước khi lưu. Không tự thử lại bằng khóa thật.

Studio tách Từ chủ đề (AI viết lời, 4–24 khung theo nội dung) và Đã có kịch bản (giữ lời). Bản một khung hoàn chỉnh có lời 2–500 ký tự có thể mở rộng sau khi xác nhận. Lưu bản cũ trước. Kiểm tra tiếp chất lượng lời và góc máy bằng chủ đề thật khi có yêu cầu.

Local đạt 25/25 unit, 8/8 typecheck, Biome các tệp sửa, OpenAPI, story-images, Docker build, Chrome test:studio, --flow-files, --eleven với mock. Phản hồi AI mẫu 3 cảnh 6 khung đã lưu và tải lại. Không gọi model viết thật. Đã cập nhật web, API và worker local, cả ba healthy, 4 URL HTTP 200. Cụm thử đã dừng. Không có migration mới, chưa chạy CI hoặc phát hành.

## 29/12/2026 · Ba cách kể về hiệu ứng Mandela

Đã thêm Kiến thức, nâng cấp Bí ẩn và Giải thích hiện tượng. Mỗi hướng có 6 cảnh Mandela biên soạn sẵn. Đạt 24/24 unit, 8/8 typecheck, Docker build, Chrome test:studio, Flow giả lập, kiểm tra bố cục và giải mã đủ 3 MP4 720×1280, 60 giây, 12 fps. Đã cập nhật web local và dừng cụm thử. Bản xem thử đồ họa không có âm thanh. Chưa kiểm tra chất lượng Flow và ElevenLabs thật.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

Sáu bộ skill có quy tắc sản xuất, mẫu workspace lưu qua migration 019 và chép vào bản phân cảnh. Đã kiểm tra local 23/23 unit, typecheck 8/8, Biome mức lỗi, Docker build, migration với dữ liệu cũ và rollback savepoint, hợp đồng, pnpm test:studio, --flow-files, --clips và --eleven giả lập. Chưa kiểm chứng chất lượng bằng AI thật. Không dùng credit hoặc tự đăng.

## 29/12/2026 · Thư viện Video Skills

Đã triển khai trang Video Skills, API theo workspace, migration 018, lưu bản bất biến, nhân bản và ghim phiên bản theo kênh. Đã sửa lỗi nhận nhầm bản sao trùng prompt bằng skills.source. Kiểm thử local đạt 22/22 unit, typecheck 8/8, Biome mức lỗi, Docker build, Chrome Studio và nhánh --skills, kiểm tra hợp đồng. Hai yêu cầu đồng thời cùng số phiên bản trả 200 và 409. Đã thử migration trên cụm thử cũ và chuỗi migration mới trong schema riêng, rollback savepoint giữ dữ liệu mẫu. Chưa chạy CI hoặc phát hành.

## 29/12/2026 · Bộ skill video theo ngữ cảnh

Đã tách sáu mẫu trong board/video-skills, sao chép ba chỉ dẫn vào từng video và dùng chung bộ chọn cho hai chế độ. API và bản xem trước dùng cùng sequenceSystem. Đã đạt 22/22 unit, typecheck 8/8, Biome mức lỗi, Docker build, story-images, pnpm test:studio, bộ tệp Flow, kiểm tra tài liệu và hợp đồng. Chrome đã thử đổi cả sáu bộ, hủy ghi đè, lưu, tải lại, gửi chỉ dẫn Bí ẩn khi chia cảnh và Kể chuyện khi viết kịch bản với API giả lập. Chưa đo chất lượng AI thật.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

Hồ sơ series lưu tối đa ba thẻ nhân vật, nhận diện và trang phục. Timeline tự tìm tên, cho chọn riêng từng shot hoặc cảnh không người và đổi địa điểm. Tương thích JSON cũ. Xem [cách dùng](VIDEO_STUDIO_V3.md).

Local đạt 21/21 unit, typecheck, Biome mức lỗi, Docker build, kiểm tra contracts và tài liệu. Chrome test:studio cùng dữ liệu Flow giả lập kiểm tra lưu, tải lại, quyền, responsive và khôi phục. Lần đầu chạy clips đóng trình duyệt khi còn tải media, đã thêm bước chờ route và chạy lại đạt clips và long (MP4 70,201 giây). Web, API, worker ns-p1-takeover healthy, Studio và cầu nối trả 200. Cụm thử đã dừng. Chưa kiểm chứng độ đồng nhất bằng ảnh thật, chưa chạy CI hoặc phát hành.

## 29/12/2026 · S13 · Clip từ ảnh đã duyệt

Timeline linh hoạt đã nối gflow-cli qua cầu nối local. Duyệt ảnh rồi tạo từng clip có xác nhận hoặc tạo các clip thiếu với trần 0 credit. Cho phép dừng sau clip hiện tại. Kiểm thử dùng phản hồi Flow giả lập và tệp có sẵn. Chưa tạo clip mới trên Google hoặc thử khóa ElevenLabs thật. Build, typecheck 8/8, unit 20/20, 3 bài thử cầu nối offline và Chrome --clips qua. Bài --ten xuất MP4 600 giây, 18.000 khung, H264/AAC/mov_text, 968.346 byte với 9 ảnh màu đơn giản. API chặn 600.001 ms. Chưa đo tải với 10 phút toàn clip chuyển động. pnpm test:studio, --flow-files, Biome theo phạm vi và check_pack/check_contracts đều qua. Đã cập nhật riêng web ns-p1-takeover. Studio, API ready và cầu nối gflow-1 trả HTTP 200. Đã dừng ns-video-test. Chưa chạy CI.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Mở /workspaces/{workspaceId}/ai?tab=speech bằng Owner hoặc Admin. Dán khóa ElevenLabs, kết nối, chọn giọng, nghe thử rồi lưu. Trong phân cảnh linh hoạt dùng Tạo giọng AI từng shot hoặc tạo cho các shot còn thiếu. Xác nhận trước khi gửi lời đọc, giữ tab mở. Mỗi kết quả cập nhật thời lượng và lưu một revision. Không tự đăng. Build và typecheck 8/8, pnpm test 20/20, test:studio, story-images, --flow-files, --gemini và --eleven đã qua. Ba kích thước giao diện giọng. Web/API local đã cập nhật, HTTP 200. Chưa chạy CI. Lần thử thật ngày 29/12 trả 402 với giọng professional. Cần nghe thử chất lượng tiếng Việt trước khi tạo hàng loạt.

## 29/12/2026 · S11–S12 · Xuất MP4 linh hoạt local

Mở Ảnh phân cảnh, chọn shot đã có ảnh để thêm clip MP4 tùy chọn. Duyệt hết ảnh, lưu rồi xác nhận Xuất MP4. Có thể quay lại bản đã lưu để tải. Clip 3–10 giây, bỏ tiếng gốc. Shot thiếu clip dùng ảnh tĩnh sau xác nhận. Bản dựng tối đa 10 phút, có phụ đề mềm và giọng tải lên. Chưa tạo clip Flow tự động cho timeline linh hoạt hay đưa MP4 dài vào lịch đăng. Kiểm chứng local với Node 24, Docker, Chrome và ns_video_test. pnpm test 20/20, typecheck 8/8, build, story-images, test:studio, film-browser 60 giây và ai-browser --flow-cli --gallery --long với ảnh thử và --flow-files. FFprobe xác nhận 70,201 giây, H264/AAC/mov_text. Kiểm đoạn có tiếng, im lặng, clip chuyển động và giữ khung cuối, thứ tự phụ đề, chống trùng, sai phạm vi và bản cũ. Restart -t 1 riêng worker thử ở 10%, Redis ghi stalled và completed sau khi dựng lại. Migration 017 qua DB thử có sẵn, schema mới và rollback transaction. Local ns-p1-takeover đã cập nhật web/API/worker, HTTPS 200. Không chạy CI, AI thật hoặc đăng thật.

## 29/12/2026 · S10 · Đồng bộ bản thu local

Timeline linh hoạt cho phép thêm, thay và gỡ bản thu mỗi shot. Lưu phân cảnh để giữ liên kết. API đo PCM, kiểm tra phạm vi và thời lượng khi lưu và xuất manifest. Chưa có TTS tự động. Tiếp theo S11 gắn clip theo shot và S12 dựng dài. Kiểm chứng local 20/20 test, typecheck 8/8, story-images, test:studio với MP3 5922 ms, gallery --flow-files và film-browser 60 giây H264/AAC. Cập nhật locator theo V3 để kiểm tra riêng tiêu đề, phiên bản và trạng thái duyệt. Migration 016 qua DB thử đã có dữ liệu và schema mới trong transaction có rollback. Web/API ns-p1-takeover đã cập nhật, HTTPS 200. Không chạy AI thật, chưa CI.

## 29/12/2026 · Studio V3 và S09 · Local

Web và API local đã cập nhật. Studio V3 có trang dự án, nhập văn bản, trợ lý theo trạng thái, timeline, chỉnh lời và duyệt theo trang. S09 kiểm quyền, ảnh, phiên bản và xuất JSON. Đạt 20/20 bài test, typecheck 8/8, build Docker, story-images, pnpm test:studio, --gallery --flow-files, OpenAPI và check_pack. Campaign-browser đạt với giao diện V3 trước khi bổ sung endpoint S09. Chrome kiểm tra ba kích thước và hai theme. Tải manifest 9 shot, kiểm tra bản cũ, chưa duyệt đủ và sai workspace trên DB riêng. Lint còn 12 cảnh báo. HTTPS Studio và ready 200, gflow-1 phản hồi 200. AI và Flow dùng phản hồi thử, không tiêu credit, không đăng bài.

## 29/12/2026 · Video Studio v3 · Chờ duyệt

[Thiết kế và prototype](VIDEO_STUDIO_V3.md) tách khỏi ứng dụng. Đã thử trên Chrome desktop, tablet và điện thoại giả lập, sáng và tối, sửa lời, duyệt ảnh và mở bản dựng mẫu. Chưa thay đổi source sản phẩm, chưa kết nối AI, Flow hay đăng thật trong bản thử.

## 29/12/2026 · Tách Studio và AI, chuẩn bị tiếp tục

Đã chuyển 23 tệp từ management sang studio và ai. Tách image-queue.ts khỏi gallery, cập nhật import, liên kết, kiểm tra phụ thuộc và hướng dẫn [tiếp tục](CURRENT.md). A09 có thêm lệnh test:studio, chưa bao gồm toàn bộ các suite hệ thống.

Đạt local với 19/19 bài pnpm test, 8/8 tác vụ typecheck, story-images, build Docker, pnpm test:studio và bài --flow-cli --gallery --studio-layout --flow-files. Kiểm tra tài liệu và hợp đồng đạt. Lint không có lỗi, còn 12 cảnh báo và 111 thông báo. Cập nhật riêng web ns-p1-takeover. Workspace, provider, Playground, Studio, API ready trả HTTP 200, dịch vụ local phản hồi gflow-1. Đã dừng cụm test riêng. Không thực hiện migration trên dữ liệu sử dụng, không tạo ảnh thật, chưa kiểm tra CI hoặc phát hành.

Giới hạn sáu cảnh còn tại packages/contracts/src/video.ts, apps/api/src/modules/planner/story.repository.ts và apps/worker/src/jobs/render-film.ts. S09 cần giữ tương thích với cả ba vị trí. Cụm cũ ns-p1-local chưa xử lý.

## 29/12/2026 · S07–S08 · Ảnh phân cảnh

Local đạt build Docker, typecheck API/web, Biome trên source thay đổi, 18 bài backend và 3 bài dịch vụ Flow. Chrome trên DB thử đạt --sequence, --board --example --prompt, --flow-cli --gallery --studio-layout và --flow-cli --flow-files --studio-layout. 9 shot, 3 chiều rộng, hai theme, hủy, dừng sau một ảnh, lỗi giá, giữ ảnh, tiếp tục, tạo lại, khôi phục và duyệt. Dùng tệp có sẵn với bridge giả lập. Sau cập nhật, Studio và ready HTTP 200, bridge thật check trả 200 gflow-1. Chưa tạo ảnh thật hoặc render dài.

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

Đã lưu hồ sơ series theo tập, đọc lại theo kênh, bổ sung hướng dẫn AI nối cảnh và prompt ảnh trong timeline JSON v2. Local đạt build Docker, typecheck web/API, 18/18 test backend, OpenAPI, Chrome --sequence và --board --example --prompt trên DB thử. Kiểm tra hồ sơ giữa các tập và cách ly kênh. Ba đường dẫn web, ready và Studio trả HTTP 200. AI giả lập, chưa kiểm chứng hình thật hoặc render dài.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

Đã triển khai timeline chương → cảnh → cú máy, tách/gộp, chỉnh thời lượng, xem thử lời kể, lưu phiên bản và xuất JSON. Kiểm tra local đạt typecheck API/web, build Docker, 17/17 test backend (gồm 80 cú máy), Chrome trên DB riêng với 36 cú máy, thử dừng rồi tiếp tục đủ 324 từ, kiểm thử hồi quy bản 6 cảnh và Flow. Phản hồi AI giả lập. Web, Studio và API ready trả HTTP 200 sau cập nhật local. Chưa kiểm tra nhà cung cấp thật, chưa xuất video dài.

## AI-06 · 29/12/2026 · Ảnh theo mạch kể

Đạo diễn AI dựa vào bài và lời kể để xác định hành động, chi tiết nối cảnh và trạng thái đạo cụ. Mặc định ưu tiên ảnh đời thường nếu không có yêu cầu mỹ thuật riêng. Trong Ảnh và Flow, chỉnh toàn bộ mô tả ở Chi tiết ảnh Flow, sửa nhận dạng chung tại Phong cách và góc máy, kiểm tra Xem prompt ảnh gửi sang Flow. Viết lại mô tả ngắn bằng AI thay cả phần chi tiết sau xác nhận. Dữ liệu lưu cũ vẫn dùng hai trường 135 và 500 ký tự. Chỉ khi chọn gửi kèm lời đọc, Flow mới nhận thêm lời cảnh hiện tại và cảnh liền trước có sẵn. Không lưu lựa chọn chia sẻ vào kế hoạch. Lượt tự động mới sau duyệt mặc định tắt chia sẻ.

Đã kiểm tra bằng Node 24 với `node tests/integration/story-images.mjs` và ai-browser.mjs trên DB riêng với các bộ cờ `--board --example --prompt`, `--flow-image`, `--flow-cli --flow-files --studio-layout`. Đạt 72 tổ hợp phong cách và góc máy, kiểm tra dữ liệu gửi, viết lại không sót đuôi, hàng đợi, duyệt ảnh và từ chối video. Dùng phản hồi thử, chưa đánh giá chất lượng hình thật từ prompt mới. Không có ảnh tham chiếu để khóa nhận dạng giữa các lượt.

## 29/12 · Cửa sổ Google Flow
Đã kiểm tra auth status cho ns-check thành công. Đặt GFLOW_CLI_BROWSER_WINDOW_POSITION=48,48 trong generate.py và bản chạy riêng, thay mặc định ngoài màn hình. Ba test_service đạt. Chrome dùng hồ sơ tạm ở about:blank hiện đúng 48,48. Chưa tạo lại ảnh thật. Khi không có tác vụ, dùng PowerShell `.\scripts\open-flow.ps1` để mở hồ sơ thủ công, đóng cửa sổ đó trước khi tạo trong Studio. Script đã kiểm tra cú pháp, chưa chạy với phiên thật.

## 29/12/2026 · AI-06 · Video Studio

Kịch bản mới cho nhập ý tưởng ngay trên màn hình chính. Đổi chủ đề sẽ bỏ chọn gửi kèm bài gốc. Khi đã có lời đọc, sửa chủ đề trong Chỉnh chi tiết. Bước Ảnh và Flow đặt 6 ảnh cạnh bảng chỉnh cảnh trên desktop, xếp dọc ở màn hình hẹp. Mở Phong cách và góc máy hoặc Chuyển động khi cần. Duyệt ảnh để xem chỉ dẫn chuyển động ngay trước khi gửi video. Xuất theo lịch được thu gọn. Không thay đổi API hoặc quyền chi credit.

Kiểm thử local với DB riêng, Docker build, typecheck web và Biome đạt. Chạy `node --env-file=.local/video-e2e/.env tests/integration/ai-browser.mjs` lần lượt với `--board --example --prompt`, `--flow-image` và `--flow-cli --flow-files --studio-layout`. Cờ prompt dùng dữ liệu từ example. Kiểm tra bàn phím, chuyển qua lại, giữ ý tưởng, duyệt, chỉnh, hoàn tác và hủy gửi. Ảnh kiểm tra 390, 820, 1440 px sáng/tối ở `.local/studio-ui/`. Dùng phản hồi thử cùng PNG và MP4 có sẵn, chưa kiểm chứng phiên Google thật xuyên suốt. Lưu bản nháp trước khi tải lại.

## 29/12/2026 · G03–G06 · Google Flow local

G03 đã tạo và tải sáu ảnh cà phê bằng Nano Banana 3, mỗi lần x1 với báo giá 0 credit, PNG 756 × 1344. G04 đã dùng ảnh 4 tạo đúng một video Veo 3.1 Lite, báo giá 10 trong giới hạn 50 credit được duyệt một lần. MP4 H.264/AAC 720 × 1280, 8 giây. Không đối soát số dư. File local trong `.local/g03-2912/coffee.zip`.

G05 đã cập nhật web local. Trong Video Studio mở Ảnh và Flow, kiểm tra nhãn Google Flow · gflow-cli. G06 đã bỏ yêu cầu cài extension khi dịch vụ sẵn sàng. Vẫn giữ tiện ích dự phòng. Không chạy nền hoàn toàn, Chrome có thể hiện cửa sổ.

Đã kiểm tra riêng CLI thật và Studio bằng Playwright với phản hồi giả lập trả lại sáu PNG và MP4 thật. Chrome truy cập dịch vụ HTTPS được, yêu cầu thiếu phiên nhận 403. Chưa chạy xuyên suốt từ Studio đăng nhập đến Google thật. Lần tiếp theo kiểm chứng một cảnh 0 credit qua Studio khi được phép. Không dùng lại ngân sách G04. Chưa gỡ tiện ích hoặc triển khai production.

## 28/12 ? Th? t?o ?nh th?t b?ng gflow-cli

Th? th?t ??ng m?t ?nh b?ng gflow-cli 0.124.0 tr?n Windows, Chrome hi?n th?, ui_automation, h? s? Google ri?ng trong LocalAppData. ?? th?m ki?m tra gi? ngay tr??c b??c g?i trong tr?nh ch?y th? ri?ng do MAX_CREDITS l? tr?n video. Ch? cho ph?p x1 v? b?o gi? 0, ch?n l?n g?i th? hai. T?i kho?n ?? ??ng nh?p ? h? s? th?, kh?ng ??a phi?n v?o repository. Kh?ng d?ng venv c? trong workspace.

Y?u c?u Nano Banana 3 ?p 2K d?ng tr??c khi g?i v? kh?ng t?m th?y b? ch?n ?? ph?n gi?i. B? t?y ch?n ??, CLI t? g?i, ch? v? t?i PNG 756 ? 1344, ??ng 9:16. B?n sao .local/flow-trial/gflow-nano3-one.png c? SHA-256 kh?p v? ?? xem tr?c ti?p. C? d?u sao ? g?c d??i. Kh?ng ki?m to?n s? d? sau l??t th?.

Ngo?i tuy?n ch?y python infra/flow-trial/verify_six.py tr?n Docker nextsocial-flow:trial, c?n 6 fixture .local/flow-trial/scene-01.png ??n scene-06.png. ??t 6 kh?a ?nh ?a d?ng, 6 kh?a video theo hash ?nh m?u v? l?i ch?a ??ng nh?p kh?ng t? th? l?i. ?? ki?m tra ri?ng kh?a video Veo Lite v?i PNG th?t. Ch?a t?o video, ch?a ch?y 6 ?nh th?t b?ng CLI, ch?a t?ch h?p Studio hay x?c nh?n ch? ?? kh?ng c?a s?. Gi? extension cho ??n khi ki?m ch?ng ?? lu?ng.

## 28/12 · Nhận ảnh thật và hỗ trợ gửi trên Windows 1.8.3

Thử trên Chrome thật với tiện ích 1.8.2. Studio đã có ảnh 1 nên chạy một lần cho 5 cảnh còn thiếu, giữ nguyên ảnh đầu. Cấp quyền chạy tiện ích cho tab Flow. Lệnh click trong tiện ích không tạo tác vụ ở cả 5 cảnh. Sau khi xác nhận prompt chưa được xử lý, đã dùng Windows UI Automation Invoke cho từng cảnh 2–6. Flow bắt đầu tạo, tiện ích nhận từng ảnh và chuyển cảnh, Studio hiện đủ 6 ảnh. Chưa lưu bản dựng, không tạo video. Chưa kiểm chứng một lượt 6 ảnh mới tự động từ đầu hoặc số credit thực trừ. Bản 1.8.3 đạt Biome, flow-extension.mjs với trang thử (tín hiệu xác nhận, tách thao tác Windows khỏi click tự động) và flow-windows.ps1 -CheckOnly. Chưa thử cả công cụ mới và tiện ích mới cùng nhau trên tài khoản thật.

## 28/12 · Google Flow 1.8.2 và prompt nhiều dòng

Thử trực tiếp qua Windows Accessibility trên Google Flow sau khi dừng tự điền. Prompt cảnh 1 khớp khi chuẩn hóa khoảng trắng. Đã gửi một lần, Hình ảnh x1, 2K, 9:16, giao diện báo 0 tín dụng. Tải PNG 1530 × 2720 và đối chiếu SHA-256 bản lưu local. Chưa gắn ảnh vào cảnh. Biome và flow-extension.mjs đạt trên Chromium với fixture nhiều dòng và ảnh có mô tả tách riêng, từ chối mô tả khác. Chưa kiểm chứng tiện ích mới tự gửi và nhận trên tài khoản thật.

## 28/12 · Flow 1.8.1 đọc bảng cài đặt ảnh

Đã kiểm tra cấu trúc bảng cài đặt trên tab Flow còn mở qua Windows Accessibility. Tab tác vụ cũ đã đóng. Biome và flow-extension.mjs đạt trên Chromium với trang thử bỏ qua lần mở đầu, nhãn Hình ảnh có biểu tượng ẩn và x1 dùng aria-labelledby. Chưa kiểm chứng tiện ích trên lượt thật, không gửi prompt hoặc tiêu credit.

## 28/12 · Flow 1.8.0 từ trang chủ tiếng Việt

Đã đọc nhãn và loại điều khiển thật qua Windows Accessibility trên Chrome, tạo một dự án trống và bật lại tác nhân sau kiểm tra. Không gửi prompt hoặc tiêu credit. Biome và flow-extension.mjs đạt với Chromium và trang thử tiếng Việt, cả khi bảng nổi ẩn vùng soạn, hồi quy chặn x4, video, không gửi lặp, dừng, trả ảnh. Chưa kiểm chứng tiện ích 1.8.0 gửi và nhận ảnh thật. Nếu kẹt, ghi nhận bước cuối trong Studio.

## 28/12 · Ảnh bằng credit Flow 1.7.0

Lưu bản dựng, tải lại NextSocial · Google Flow 1.7.0 ở chrome://extensions rồi tải lại Studio. Trong Ảnh và Flow, bấm Tạo … ảnh bằng credit Flow cho các cảnh còn thiếu hoặc Tạo lại ảnh cảnh … bằng credit Flow cho một cảnh. Mỗi lần bấm chỉ cấp quyền cho các cảnh đó, tối đa 6 ảnh, mỗi cảnh một lần gửi x1. Chi phí theo model trên Flow, không đặt trần số credit và không tự mua. Dừng tạo ảnh không thu hồi yêu cầu đã gửi. Video vẫn cần xác nhận. AI Gateway giữ FREE_ONLY.

Đã build Docker và chạy ai-browser.mjs --flow-image trên DB thử, kiểm tra nút credit, dừng, giữ ảnh cũ. Chromium chạy flow-extension.mjs với trang giả lập, chặn x4 và video, hai yêu cầu cùng tab, tự nhận ảnh, không gửi lặp sau reload, dừng và hồi quy luồng miễn phí. Biome không có lỗi. Local web HTTPS đã cập nhật, Studio và ready trả HTTP 200. Chưa kiểm chứng Google Flow thật, chưa tiêu credit.

## 28/12 · Khôi phục tab Flow 1.6.0

Flow 1.6.0 khởi động sớm và tự thử lại sau 6 giây nếu thiếu xác nhận. Bấm N để khởi động lại bảng trong tab đã ghép. Chromium local nạp tiện ích thật với trang thử chặn mạng ngoài. tests/integration/flow-extension.mjs đạt khi giả lập mất lần nhận cảnh đầu tiên, tự phục hồi cùng tab, khôi phục hai lần chỉ có một bảng, điền ô tiếng Việt, bỏ qua ô tìm kiếm và mũi tên chưa rõ phí, nhận ảnh và video, hủy cảnh. Biome đạt trên 5 tệp. Chưa xác nhận DOM Google Flow thật.

## 28/12 · Duyệt ảnh trước khi tạo video

Đã bổ sung lưới duyệt sáu ảnh trong Studio, chỉnh và hoàn tác, tạo lại từng cảnh có xem trước, bước xác nhận bộ ảnh và tự nhận ảnh sau thao tác tạo thủ công được nhận diện. Kiểm thử local với trang Flow mô phỏng và DB ns_video_test. Chưa xác minh giao diện hoặc kết quả trên tài khoản Google thật.

## 28/12 · Tự động nhận ảnh Google Flow

Đã thêm hàng đợi ảnh Flow vào Đạo diễn AI và Ảnh và Flow. Chỉ chạy theo lựa chọn cho một lượt. Đã qua lint, typecheck, 15 test đơn vị, build, ai-adapters, quota, Chrome sáu cảnh, dừng và giữ ảnh cũ, Chromium với tiện ích 1.4.0 trên trang giả lập. Chưa gọi Google Flow thật hay dùng credit.

## 28/12 · OpenAI trong Video Studio

Bổ sung ưu tiên GPT-5.4 theo tác vụ, hiển thị điều kiện trong Nhà cung cấp AI và kiểm tra nút theo từng tác vụ. Không sửa khóa, hạn mức hay chế độ FREE_ONLY. Lint, typecheck, 15 test đơn vị, build và ai-adapters ngoại tuyến đạt. Chrome xác nhận ba trạng thái khóa OpenAI, luồng duyệt và Flow giả lập. ai-quota, contracts và pack đạt. Bản local đã cập nhật, 6 dịch vụ healthy, chỉ 6 model Gemini đủ điều kiện. Không gọi OpenAI thật.

## 28/12 · Chọn model tự động trong Video Studio

Bỏ chọn model ở Đạo diễn AI, bảng phân cảnh, bài và từng cảnh. studioModel trong contracts dùng danh mục và hạn mức do gateway cung cấp. Đọc lại trước khi xin xác nhận. Giữ nguyên schema, lịch sử và đường dẫn API. Lint, typecheck, 15 test đơn vị, build, ai-adapters, ai-quota và Chrome --board --example --prompt, --flow-image đã đạt local. Dùng phản hồi AI giả lập và DB ns_video_test, chưa thử với nhà cung cấp thật.

## 28/12 · Đạo diễn AI trong Video Studio

Thêm Đạo diễn AI cho Video Studio. Chọn cách kể, tạo sáu cảnh qua một yêu cầu creative/story đã xác nhận, xem lời đọc kèm chỉ dẫn và điểm cần kiểm tra. Khi viết lại, gửi kèm lời đọc hiện tại và giữ danh sách ý để phát hiện phần bỏ sót. Duyệt chung cần đủ sáu cảnh hợp lệ, không còn ý thiếu đối chiếu và có nguồn cho các cảnh cần kiểm chứng. Vẫn có chế độ biên tập từng trường. Không thay đổi API, migration hay chính sách chi phí. Đã chạy lint, typecheck, test, build, các bộ kiểm thử adapter, quota, Chrome với API AI và tiện ích Flow giả lập trên ns_video_test. Chưa đánh giá chất lượng model thật. Chrome film-browser đã xuất MP4 H.264/AAC 60 giây, giữ 5 cảnh khi lỗi cảnh 5 và kiểm tra duyệt lại. Cập nhật web, API và worker local. Sáu dịch vụ healthy, 16 migration, 2/2 liên kết còn khớp, 3 bản phân cảnh, simulation, FREE_ONLY. Kiểm tra contracts và pack đạt.

## 28/12 · Studio ba bước và nội dung còn thiếu

Kịch bản, Ảnh và Flow, Dựng video. Mỗi cảnh mở riêng, có trích đoạn bài gốc tùy chọn, danh sách ý, câu đối chiếu và gợi ý bổ sung khi viết lại. Mẫu Mandela 6 cảnh chuyển từ câu đố sang ví dụ, định nghĩa, cơ chế, giới hạn và cách kiểm tra. Đã qua lint (còn gợi ý), typecheck, 15 test, build, adapter giả, quota, Chrome trên ns_video_test với --board --example --prompt và --flow-image. Kiểm tra sáng và tối 390, 820, 1440 px cùng phím Enter và Escape. Chưa gọi AI thật, chưa đánh giá độ chính xác bằng nguồn ngoài, chưa chạy CI.

## 28/12 · Prompt Video Studio v2

Nâng cấp AI-16/17. Viết nhanh 6 cảnh, 5 hướng kể kèm đề xuất, quy chuẩn hình ảnh, góc máy Flow theo storyboard, prompt chuyển động, âm thanh và nội dung theo nền tảng. Xem và xác nhận prompt trước khi gửi. Đã qua lint, typecheck, 15 test, build, OpenAPI, adapter và quota offline, Chrome --board --example --prompt và --flow-image trên DB thử. Chưa đo chất lượng bằng API thật, chưa tạo tài nguyên thật.

## 28/12 · Studio và Playground chỉ dùng API

Studio dùng STUDIO_API_ENABLED trong compose.ai.yaml. Gateway yêu cầu model API nằm trong danh sách cho phép, FREE_ONLY, hạn mức và xác nhận trước khi gửi. Không có đường gọi suy luận local. Các dịch vụ cũ thuộc profile legacy-local, đã dừng. Giữ file model và lịch sử để tránh mất dữ liệu. Các mục mô tả chạy Qwen, LCM hoặc Piper bên dưới chỉ còn giá trị lịch sử.

Ưu tiên Gemini 3.5 Flash Lite khi chưa chọn API. Giữ các lựa chọn API đã lưu. Nếu khóa hết thời hạn kiểm tra 24 giờ, vào Nhà cung cấp AI để kiểm tra lại. Khi thiếu API ảnh, dùng Google Flow hoặc tải ảnh. Giọng đọc dùng tệp. Kiểm tra chất lượng phân cảnh bằng mẫu Mandela trên API đã chọn, không so sánh model local.

Đã kiểm tra 6 model Gemini trong danh sách cho phép và cấu hình mặc định trên stack thật local. 6 dịch vụ healthy. Lint, typecheck, build, 15 test, Chrome --board --example và --flow-image, adapter giả, quota và chặn model cũ đã qua. Chưa gọi API thật.

## 28/12 · AI-16 và AI-17 · Bản thử local

- Có bảng phân cảnh riêng theo bài, lịch sử và so sánh, lưu cạnh tranh, model và chỉ dẫn theo ba tác vụ, dữ kiện, nguồn, khóa và duyệt, ảnh gốc SHA-256 và cắt 9:16. Mẫu Mandela 6 cảnh biên soạn sẵn tách khỏi kết quả model. Chỉ chuyển bản đã duyệt 6 × 10 giây sang nháp cũ.
- Qwen3 1.7B local khi chỉ có chủ đề từng hiểu sai thành câu chuyện đoàn kết. Lần thử có dữ kiện sau khi sửa schema cho 3 hướng trong 13,4 giây và 3 cảnh trong 44,4 giây. Lời đã ra tiếng Việt nhưng có hướng mâu thuẫn, ảnh và chuyển động vẫn có tiếng Việt, vali đổi màu sai ý. Chưa đạt chất lượng tự động. Chưa đo token, ảnh thật hoặc video từ mẫu, chưa kiểm thử đủ dải 3–12 cảnh.
- Qua lint (còn gợi ý style), typecheck, 15 test, build, OpenAPI, kiểm tra tài liệu, adapter offline, quota, Chrome với DB ns_video_test gồm thử quyền workspace, khóa, lưu cạnh tranh, crop, khôi phục, chuyển nháp, mẫu và hồi quy Flow bằng dữ liệu thử. Không dùng credit. Backup pg_dump local trước migration, kiểm tra đọc pg_restore. Chưa diễn tập phục hồi. Stack local 9 healthy, 16 migration, 2 liên kết khớp, 3 PlannedRevision, HTTPS Studio và ready 200. Giữ simulation, FREE_ONLY, đăng thật tắt. Chưa chạy CI hoặc phát hành.

## Rà soát chất lượng Video Studio

Đã đối chiếu giới hạn prompt, model local, chuẩn hóa ảnh, thời lượng cảnh và renderer. [Phương án AI-16 đến AI-19](STUDIO_REDESIGN.md) kèm ví dụ Mandela, kế hoạch giữ bản dựng cũ và tiêu chí so sánh. Chỉ cập nhật tài liệu. Chưa chấm bộ ảnh thật, chưa triển khai hoặc chạy model.

## AI-15 · Tiện ích 1.3.0

Tự tìm ô prompt ảnh và video, thử gắn khung đầu một lần. Thử với Chromium qua tests/integration/flow-extension.mjs trên trang cục bộ, gồm tải chậm, ô trùng, bảo vệ bản nháp, sửa tay, tải lại trang và nhận ảnh/clip. Chưa xác minh giao diện tài khoản thật. Không bấm Generate.

## 28/12/2026 · AI-15 · Google Flow tạo ảnh

Tiện ích 1.2.0 tách yêu cầu ảnh (chỉ văn bản) và video (ảnh đầu, chuyển động). Studio cho chọn 7 phong cách có sẵn và tự mô tả, 8 góc máy, mô tả chung và chi tiết theo cảnh, lưu trong StudioPlan.flow tùy chọn. Nâng hướng dẫn kịch bản, mô tả, chuyển động và skill nextsocial-video-engine. Đã cập nhật OpenAPI, fixture studio-flow.json và bản local, không migration. 9 dịch vụ healthy, ba kiểm tra HTTPS 200. Giữ FREE_ONLY và simulation.

Đạt lint, typecheck 8/8, test 15/15, build 6/6, adapter và quota. Tiện ích Chromium trên trang thử trả PNG và clip. DB thử riêng với ai-browser --flow-image và --routing kiểm tra lưu cấu hình, giữ prompt chuyển động đã viết, chuyển ảnh thành khung đầu, Qwen, Piper, LCM. film-browser --motion --flow đạt dựng 60 giây, sửa riêng cảnh 5, xác nhận duyệt lại. Chưa sử dụng tài khoản hoặc credit Flow, chưa kiểm chứng chất lượng ảnh thật, chưa chạy CI.

## 28/12/2026 · AI-14 · Bảng Flow 1.1.0

Tái hiện mất bảng khi trang thử thay body và ẩn aside. Đưa bảng ra ngoài body, dùng popover, gắn lại khi bị gỡ, xác nhận về Studio và thêm biểu tượng mở lại. Chromium với tiện ích thật trên trang thử đạt điều hướng SPA, thay body, gỡ bảng, reload, chuyển ảnh, prompt và nhận dữ liệu clip. Biome đạt. Chưa xác nhận nguyên nhân thực tế trên tab người dùng hoặc thử Google thật.

## 28/12/2026 · AI-14 · Google Flow theo cảnh

Đã cập nhật web local và tạo tiện ích Chrome tại tools/flow-bridge. Chuyển JPEG và prompt sau xác nhận, hỗ trợ gắn khung đầu và điền prompt, nhận lại MP4, xem trước, chặn sai cảnh và tài nguyên thay đổi. Người dùng tự cài tiện ích, chọn dự án, kiểm tra chi phí và bấm Generate. Không tự đăng nhập, gọi API trả phí, dùng gflow-cli hoặc đăng video.

Đạt lint 132 file, typecheck 8/8, test 15/15, build 6/6. Chromium nạp tiện ích thực trên trang thử cục bộ, kiểm tra điều hướng SPA và gửi nhận dữ liệu. Chrome với DB riêng và FFmpeg đạt --motion --flow, dùng tín hiệu tiện ích mẫu, clip thử 8 giây, chuẩn hóa 300 khung, thay riêng cảnh 5 và xuất 60 giây H.264/AAC. [Lệnh thử](../engineering/TESTING.md). 9 dịch vụ healthy, Studio/ready/workspaces HTTPS 200. Chưa chạy với trang Flow sau đăng nhập, chưa kiểm chứng credit, thao tác giao diện Google hoặc định dạng MP4 thực tế. Chưa chạy CI hoặc production.

## 28/12/2026 · AI-11, AI-13 · Gemini Free Tier

Chủ dự án xác nhận project nextsocial-ai, bật đúng 6 model ở revision 2, không đổi mặc định. checkedAt 03:29:40 UTC ngày 28/12, hiệu lực 24 giờ. Đã cập nhật local, 9 dịch vụ healthy, HTTPS workspace, ready, playground đều 200. Giữ simulation, FREE_ONLY, callback TikTok. Không đổi DB, không đăng bài.

14 lượt đặt qua adapter và Redis với mô tả thử thuyền thúng Mỹ Khê, gồm cả lỗi. 3.1 Flash Lite có prompt 1,23 giây và script 6 cảnh 6,3 giây. 3.5 Flash Lite có prompt 1,27 giây, kịch bản không thành công, lần thử lại HTTP 503. 3.6 Flash ban đầu timeout, sau điều chỉnh trả prompt 13,94 giây và script 6 cảnh 10,15 giây. Helium trả prompt sau 73,59 giây ở lần hai. 3.8 Flash timeout rồi HTTP 503. Hydrogen hai lần timeout. Bốn prompt thành công giữ địa danh. Không suy rộng từ một đề bài. Không có kết quả ảnh cloud.

Đạt pnpm lint, typecheck, test (15), build, ai-adapters.mjs, ai-quota.mjs và ai-browser.mjs với --gemini (phản hồi mẫu cho quota và dự phòng), --playground, --providers, --routing trên DB test. Lượt Gemini thật chạy qua adapter trong container, không dùng Chrome để gửi dữ liệu thật. Khóa đồng thời riêng theo workspace và model cloud. Chưa chạy CI hoặc phát hành production.

## 28/12/2026 · AI-09 đến AI-13 · Playground local

Đã cập nhật API, web và worker local. 9 dịch vụ healthy, HTTPS workspace, ready và playground đều 200. Giữ callback TikTok, 15 migration, 2 liên kết khớp kênh và 3 revision. Không migration mới. FREE_ONLY, simulation, không đăng thật.

- Lint, typecheck, 15 test, build, OpenAPI và fixture đạt. Adapter ba nhà cung cấp và hai giao thức ảnh thử ngoại tuyến. Kiểm tra quota, replay và chặn giá chưa biết đạt.
- Chrome DB riêng đạt playground, providers và routing. Kiểm tra tắt model, xung đột phiên bản, chặn cloud, kịch bản, caption, chuyển động, prompt ảnh, giọng đọc và ảnh.
- Hai lần tạo ảnh local mất 17,2 và 11,7 giây sau khi có prompt. Qwen 1.7B dịch Mỹ Khê thành American River. Qwen 0.6B từng đổi thành Mekong River. Ảnh mẫu đầu là thuyền dài trên sông, sai yêu cầu thuyền thúng ở biển.
- Chưa chạy cloud thật, chưa cho phép chi phí khác 0 và chưa so sánh chất lượng cloud. Chưa kiểm tra CI hay phát hành production.

## 28/12/2026 · AI-08 quản lý nhà cung cấp và lưu cấu hình theo bài

Đã thêm trang quản lý khóa theo workspace, mã hóa, kiểm tra danh sách model có xác nhận, hạn mức và token theo giờ, lưu prompt và lựa chọn theo cảnh. Xem [hướng dẫn](../AI_GATEWAY.md). Ba adapter cloud đã thử ngoại tuyến với dữ liệu mẫu. Chưa gửi yêu cầu đến tài khoản thật. Chưa xác nhận giá hay khả năng tạo nội dung cloud thực tế.

Đạt lint, typecheck, 15 unit, build, 7 tích hợp, T04/T09, ai-adapters, Chrome ai-browser --providers và --routing trên DB thử riêng. T05/T06 film-browser --motion đạt khi chạy lại sau khi hết giới hạn đăng nhập 429. Đã thử restore backup và migration trên bản sao PostgreSQL cách ly. Đã ngắt mạng thử, tắt stack thử. Local 15 migration, 9/9 dịch vụ healthy, 2 liên kết khớp kênh và 3 revision như trước cập nhật. Workspace và readiness 200. API có khóa chủ, danh sách cho phép cloud trống, simulation và FREE_ONLY, đăng thật tắt. Chưa chạy CI.


## 28/12/2026 · AI-07 chọn model theo tác vụ

Đã bật hai Qwen3 Q8 (1.7B, 0.6B), DreamShaper và Piper local. SHA-256 tệp 0.6B khớp manifest. [Studio](../AI_GATEWAY.md) cho đổi model từng tác vụ, mặc định workspace theo phiên bản, tùy chỉnh bài và cảnh trong tab. Có viết lại caption, mô tả ảnh và chỉ dẫn chuyển động riêng. Chưa có API cloud hoặc gửi clip tự động.

Local đạt lint, typecheck, 15 unit, build, 7 tích hợp, T04/T09, T05/T06 và [hai ca Chrome Studio](../engineering/TESTING.md). Đã kiểm tra 1.7B viết kịch bản và mô tả, 0.6B tạo caption và chuyển động, Piper đọc cảnh 1, DreamShaper vẽ cảnh 2. Ca đầy đủ biên tập lời và mô tả sau khi nhận kịch bản, tạo 6 giọng và 6 ảnh, duyệt, tải MP4. ffprobe xác nhận 720×1280 H.264 1800 frame 30 fps cùng AAC, 60 giây. Mẫu trong `.local/ai/coffee-4f09d0f3-2e3c-4d96-b827-f03b94d831e8.mp4`. Dùng DB và Redis thử riêng, tạm chia sẻ dịch vụ suy luận qua mạng nội bộ để tiết kiệm RAM. Đã ngắt mạng thử và dừng stack thử. Chưa chạy CI.

Đã khôi phục thử backup và áp dụng SQL trên PostgreSQL cách ly. Bản local ns-p1-takeover có 14 migration, 9/9 healthy, workspace và readiness 200, hai model văn bản health 200. FREE_ONLY, simulation, đăng thật tắt. Audit ghi facebook.disconnect lúc 10:11:36 giờ Việt Nam trước migration AI 10:12:42. Còn YouTube và TikTok khớp kênh trong DB. Không hoàn tác thay đổi liên kết.


## 28/12/2026 · A04 nhập MP4 vào từng cảnh

Đã cập nhật contracts, OpenAPI, Prisma StoryScene.motion, API, web, worker và [hướng dẫn](../VIDEO_ENGINE.md). Kiểm thử local bằng pnpm lint, typecheck, test (15 đạt), build, 7 kiểm thử tích hợp và `node --env-file=.local/video-e2e/.env tests/integration/film-browser.mjs` cả mặc định và thêm `--motion` trên ns-video-test. Chrome T05/T06 với MP4 tổng hợp 8 giây ở cảnh 5, bỏ tiếng, 300 frame, từ chối tệp sai và workspace khác, lưu lặp, giữ năm checkpoint, duyệt lại, xuất H.264/AAC 60 giây. Sai khác RGB trung bình mẫu giây 42 và nguồn giây 2 là 0,080 trên 255. Chưa thử tệp thật từ Flow, sáu MP4 cùng lúc hay CI.

Đã khôi phục thử bản sao local trong PostgreSQL 16 cách ly rồi áp dụng SQL. Đã cập nhật ns-p1-takeover, 13 migration, 8 dịch vụ healthy, HTTPS workspace và readiness 200, 3/3 liên kết khớp kênh trong DB, 3 revision như trước. FREE_ONLY, simulation, đăng thật tắt. Chưa kiểm tra token với nhà cung cấp.

## 28/12/2026 · Bản thử Google Flow ngoại tuyến

Đã dựng [bản thử cách ly](../../reports/GFLOW-SECURITY.md) trên Docker. Đã kiểm 12 yêu cầu từ 6 ảnh bằng request-key, Omni 10 giây và Veo Lite 8 giây. Chrome thử 390/768/1440 px, đổi model, tải PNG, nút sao chép và xem MP4. Chưa kiểm đăng nhập, chi phí thực, tạo clip cloud hoặc tự đồng bộ về NextSocial. Không thay đổi dịch vụ chính.

## 28/12/2026 · Rà soát gflow-cli

[Đánh giá 0.124.0](../../reports/GFLOW-SECURITY.md) ghi rủi ro ACL Windows, phụ thuộc và lưu dữ liệu. Chưa đăng nhập, chưa dùng credit. Không thay đổi runtime NextSocial.

## 28/12/2026 · Thiết kế chọn model và clip theo cảnh

Đã ghi yêu cầu [chọn model](../AI_GATEWAY.md), đối chiếu Google Flow và Gemini API, mô tả cách nhập hoặc tạo [clip từng cảnh](../VIDEO_ENGINE.md). Chỉ cập nhật tài liệu. Chưa gọi API Google, chưa thay đổi runtime.

## 28/12/2026 · AI-01 đến AI-06 trên máy local

Đã ưu tiên [Studio AI local](../AI_GATEWAY.md) trước A05. Tích hợp Qwen3 1.7B, LCM DreamShaper v7 INT8 và Piper VAIS 1000 trong mạng Docker nội bộ. Gateway NestJS áp dụng FREE_ONLY và hạn mức theo workspace, mặc định 60 lượt mỗi giờ UTC. Một lần tạo kịch bản và đủ 6 ảnh, 6 bản đọc dùng 13 lượt. Chưa có lựa chọn nhà cung cấp trong UI, quản lý khóa cloud, sổ chi phí trả phí hoặc tích hợp NextAI.

- Lint 122 file, typecheck 8/8, build 6/6, test 15/15. Docker build, kiểm tra OpenAPI, fixture và tài liệu đạt. Bộ Node tích hợp trên ns_video_test đạt 7/7. [Hướng dẫn thử](../engineering/TESTING.md) ghi các lệnh riêng cho AI. Redis thật kiểm hai yêu cầu tranh lượt cuối, chống lặp, giá chưa biết, hết hạn mức. Dùng fetch thay thế cho 429 và JSON sai. Thử lại A04 thủ công T05–T06 đạt.
- Chrome trên DB riêng đã gọi các model CPU, thử nháp, hashtag, sửa từng lời và mô tả ảnh, lưu caption, kiểm yêu cầu lặp, sai workspace và sai phiên bản, duyệt, đặt lịch và tải MP4. Mẫu cuối trong `.local/ai/coffee.mp4` có lời, mô tả ảnh và caption đã sửa bằng kịch bản thử. `studio.png` và `sheet.jpg` cùng thư mục. ffprobe xác nhận MP4 3.871.961 byte, H.264 720 × 1280, 1.800 khung hình, AAC và video đều 60 giây, có tín hiệu âm thanh ở sáu cảnh. Mẫu ban đầu có lỗi trình tự pha cà phê và hình lệch chủ đề. Đã thêm trình sửa lời và ràng buộc ký tự cho mô tả ảnh. Người dùng vẫn cần kiểm tra nội dung. Trong lần thử cuối Qwen mất khoảng 47 giây. Dịch vụ media có lúc dùng gần 5 GiB RAM.
- Cụm thử đã dừng. ns-p1-takeover có 8/8 dịch vụ healthy, mạng inference internal, HTTPS workspaces và ready trả 200. Từ API gọi được health Qwen và nhận RIFF từ Piper. Yêu cầu studio-ai không có phiên trả 401. Trước và sau cập nhật có 12 migration, 3 revision và 3/3 liên kết khớp kênh. Không ghi mẫu vào DB làm việc. Chưa chạy CI, chưa xác thực lại quyền trên nền tảng, chưa đăng thật. Giữ nguyên URI TikTok cũ trong API, tunnel tạm hiện không chạy.

## A04 · 25/12/2026 · Video Studio 60 giây

Đã cập nhật web, API và worker của `ns-p1-takeover`. [Hướng dẫn](../VIDEO_ENGINE.md) và [hợp đồng](../API_SPEC.md) mô tả cách dùng mẫu cà phê sữa đá, thay tệp từng cảnh, duyệt lại và xuất theo kênh. Nguồn ảnh tự vẽ, giọng tiếng Việt eSpeak NG có sẵn. Không gọi AI hoặc mạng xã hội thật, không tạo dữ liệu mẫu trong workspace đang dùng. Giữ FREE_ONLY, simulation, khóa đăng thật và callback TikTok tạm.

- Trên `ns_video_test` chạy 11 migration đầu trong schema tạm, chèn bản chữ cũ, chạy migration `202612250011_storyboard`, rollback về savepoint rồi áp dụng lại. Một bản cũ giữ caption và danh sách cảnh rỗng. Rollback schema thử. Đã kiểm tra đọc bản sao trước khi cập nhật local ở `$PGDATA/nextsocial-before-film-1798198436.dump` bằng pg_restore. Chưa thử phục hồi toàn bộ cụm.
- Kiểm thử [T05–T06](../../tests/integration/film-browser.mjs) trên Chrome và worker thật trong Docker. Cố ý làm sai checksum giọng cảnh 5, nhận đúng số cảnh lỗi. Năm clip đã xong giữ nguyên cả checksum và xmin sau retry. Sửa ảnh, tệp giọng và phụ đề cảnh 5 qua UI tạo một khóa mới, 5 khóa còn lại giữ nguyên. Lưu lặp không tăng phiên bản. Sai quyền sử dụng, sai định dạng hoặc quá thời lượng trả 422. Ngoài workspace trả 403. Bản cũ bị chặn khi tải nguồn, xuất lại và tải MP4, ghi đè bản cũ trả 409. Lịch mới bị chặn đến khi duyệt lại. Lịch đến hạn tạo MP4 cùng SHA-256 với bản xuất tay và không ghi nhận đăng.
- Đã kiểm tra xem thử chuyển cảnh, thao tác bàn phím, hủy rời bản chưa lưu và chiều rộng 390/768/1440 với hai thiết lập màu trình duyệt. Sửa khóa React trùng giữa Studio và thư viện, giới hạn bộ đệm giải mã JPEG đúng căn hàng FFmpeg. Bằng chứng local trong `.local/a04/` gồm `studio.png`, `sheet.png` và `coffee.mp4`. ffprobe đo 60,000 giây cho cả H.264 và AAC, 720 × 1280, 30 fps, 1.800 khung hình. FFmpeg đo có tín hiệu âm thanh trong cả sáu khoảng 10 giây.
- Docker build, `pnpm.cmd lint` (115 file), typecheck 8/8, test 15/15, build 6/6 đạt. Bộ Node tích hợp 7/7 như A01–A03. Chạy thêm `film-browser`, `invitations-browser`, `links-browser`, `campaign-browser`, `video-browser` và `facebook-flow` trên DB thử đều đạt. Cảnh báo pg 8 về truy vấn đồng thời trong fixture OAuth vẫn còn. Chưa chạy CI.
- Cụm local có 12 migration, 6/6 dịch vụ healthy, kênh khớp hồ sơ 3/3 trước và sau cập nhật. HTTPS workspaces, readiness và giọng mẫu trả HTTP 200. Chưa kiểm tra đăng thật, thay đổi quyền trên nền tảng hay chuẩn bị trước 7 ngày. Trạng thái trên đây chỉ xác nhận A04 local.

## A01–A03 · 25/12/2026 · Quản lý kênh OAuth

Đã cập nhật API và web ns-p1-takeover, giữ callback TikTok Web tạm. Migration 202612250010_link_health bổ sung metadata cho FacebookPage và SocialAccount. Trước và sau đổi schema đều 3/3 liên kết khớp Channel. Mã đọc profile trong container xác nhận Facebook, YouTube và TikTok đều SAVED. Không gọi nhà cung cấp thật. HTTPS trả 200 cho workspaces và readiness, 6/6 dịch vụ healthy. Bản sao trước migration nằm trong volume PostgreSQL tại $PGDATA/nextsocial-before-links-1798196862.dump, đã kiểm tra danh mục và đọc được bằng pg_restore. Chưa diễn tập phục hồi toàn bộ cụm.

- Hợp đồng và hướng dẫn ở [quản lý kênh](../engineering/CHANNEL_LINKS.md). Xác thực Owner/Admin, khóa chống trùng, kiểm tra phiên bản, lưu token mới khi gia hạn trong đồng bộ, ngắt cục bộ có xác nhận và audit. Không đồng bộ nền. Không thay đổi quyền đăng.
- Trên ns_video_test đã chạy lại 11 migration SQL trong schema tạm, chèn dữ liệu cũ trước migration 11, rollback về savepoint rồi áp dụng lại và xác nhận hai credential mẫu còn nguyên. Schema thử được rollback. Docker build, pnpm.cmd lint (106 file), typecheck 8/8, build 6/6, test 12/12, OpenAPI và kiểm tra tài liệu đạt.
- node --env-file=.local/video-e2e/.env --test --test-concurrency=1 tests/integration/*.test.mjs tests/backend/p1-session-runtime.mjs tests/tiktok-relay.test.mjs đạt 7/7. Chạy node --env-file=.local/video-e2e/.env lần lượt cho tests/integration/{invitations-browser,links-browser,campaign-browser,video-browser,facebook-flow}.mjs đều đạt sau khi chờ giới hạn đăng nhập. Chrome kiểm bảng, sơ đồ, giao diện 3 chiều rộng × 2 theme, hủy và xác nhận ngắt. Provider giả lập kiểm đồng bộ, rotation, chống tranh chấp, khác workspace, thiếu quyền, sai ID, mất mạng dịch vụ và giữ kênh. pg 8.23.1 qua Prisma adapter 7.10.1 phát cảnh báo truy vấn đồng thời trong transaction, cần rà soát trước pg 9.
- Lần chạy đầu trong chuỗi gặp timeout lời mời. Đã thêm kiểm tra status đăng nhập và tái hiện POST session 429. Giữ giới hạn bảo vệ nguyên vẹn. Chưa chạy CI từ xa.

## Rà soát 25/12/2026

Đã đối chiếu 32 mục với 80 ticket lịch sử, PRD, source và runtime. Xem [bảng công việc](TASKS.md) và [báo cáo kiểm thử](../../reports/REVIEW-2026-12-25.md). Ba liên kết có kênh tương ứng, cần thống nhất hiển thị trước khi quản lý vòng đời. Build, lint, typecheck, 12 + 7 kiểm thử, OAuth giả lập, Chrome chiến dịch và video đạt. Chrome lời mời timeout trong chuỗi, chạy riêng đạt. Chưa xác minh đăng thật hoặc CI. Các ghi nhận bên dưới phản ánh thời điểm thực hiện.

## Cập nhật kỹ thuật trước gate · 24/12/2026

P1-C IN_PROGRESS. Các ứng viên P1-01..04-BE đã chuẩn bị cục bộ theo ủy quyền trước chia team. [Bằng chứng tại a03aae7](../../reports/P1.md) gồm clone sạch, Compose 5/5, test 5+3, phục hồi và Chrome 6/6. Trạng thái merge vẫn 0/80. Ghi nhận dưới đây là lịch sử starter.

# Tiến độ tổng

Chưa triển khai app. 32 mục cha / 80 task con (64 FE/BE + 8 C + 8 G), tất cả TODO. Nguồn trạng thái: status.json của từng vai trò; chạy `python3 scripts/team_status.py` để tổng hợp. Tệp này chỉ Tech Lead cập nhật khi đạt gate, không phải nơi claim task. Prototype v2.1 vẫn là mô phỏng.
## Kết quả thực hiện local ngày 25/12/2026

Đã thực hiện và kiểm chứng các hạng mục P1-C, P1-01..04-BE và P1-01..04-FE trên cụm thử ns-p1-takeover theo yêu cầu tạm bỏ qua quy trình Git. [Bằng chứng FE](../../team/dev-01/PROGRESS.md) và [bằng chứng BE](../../team/dev-02/PROGRESS.md). UI tại http://localhost:33009/dashboard và http://localhost:33009/workspaces. Dữ liệu thử được tạo riêng. Registry chính thức vẫn phản ánh trạng thái review và merge. Phạm vi bản hiện tại là Phase 1.
## Cấp tài khoản local ngày 25/12/2026

Đã tạo Owner và workspace NextSocial Local trong cụm ns-p1-takeover. Tài khoản dùng được trên trang workspace của cụm thử. Hướng dẫn và script cấp tài khoản nằm trong [runtime P1](../P1_LOCAL.md). Thông tin đăng nhập lưu trong thư mục .local ngoài phạm vi Git.
## Phase 2 · Danh mục đa kênh local ngày 25/12/2026

P2-C và phần CRUD của P2-01-BE/P2-01-FE đã kiểm chứng local. Từ workspace đã đăng nhập, mở Quản lý kênh để quản lý bốn danh mục. 10 unit/contract test, 5 ca tích hợp, build, lint, typecheck và Chrome mobile đạt. [Hợp đồng và bằng chứng](../../specs/P2_CATALOG.md). P2-02 tiếp theo là adapter và kết nối mô phỏng; chưa triển khai đồng bộ hoặc xuất bản.
## Chuyển sang một người phụ trách · 25/12/2026

Codex tiếp quản toàn bộ dự án. Tách API thành module auth, workspaces, catalog và health. Catalog có controller, service và repository. Web giữ route trong apps/web/app, đưa luồng nghiệp vụ về apps/web/features. Worker tách bootstrap và job owner-check. Không có migration mới trong lượt tổ chức source. Đã build lại Compose, 5 dịch vụ healthy, schema hiện tại up to date. Lint, typecheck, build, 10 unit/contract test, 5 ca tích hợp, Chrome danh mục và 6 tổ hợp kích thước/giao diện dashboard đều đạt. Bước tiếp theo là P2-02 theo [bàn giao](HANDOFF.md).

## P2-02 · Đã kiểm chứng local

Tại Quản lý kênh → Tài khoản mô phỏng, Owner và Admin có thể mô phỏng cấp quyền, hết hạn hoặc từ chối cho Facebook, TikTok và YouTube. API ghi trạng thái, scope, audit và kết quả idempotency trong cùng giao dịch. Dùng schema hiện có.

Typecheck qua cả 5 package. Docker Compose build và khởi động 5 service healthy. Bộ HTTP tích hợp qua 5/5, gồm kiểm tra cả ba provider, replay, role và capability trên kênh liên kết. Kịch bản Chrome 390px kiểm tra ba kết quả consent Facebook và hồi quy CRUD danh mục. Thực thi sync trong worker thuộc P2-03.

## Điều chỉnh kế hoạch MVP

Gộp công việc còn lại thành hai đợt nghiệp vụ trong [roadmap](ROADMAP.md). Rút đồng bộ giả, đăng giả và gateway AI giả khỏi kế hoạch thực thi. Đợt nội dung và lịch đa kênh được triển khai trước đợt sản xuất video.

## Đợt 1 · Nội dung và lịch đa kênh

Mở workspace → Nội dung và lịch. Nội dung có kênh phụ trách để kiểm quyền. Mỗi lần sửa tạo revision mới. Duyệt gắn với membership và phiên bản. Mỗi lịch tham chiếu revision và kênh đích cùng workspace. Thao tác đặt lịch nhiều kênh lưu trong một giao dịch. Nếu sửa sau duyệt, lịch cũ hiển thị bản đã đặt và yêu cầu duyệt, đặt lại. Đặt lịch thủ công độc lập với quyền kết nối tài khoản ngoài.

Đã kiểm chứng local bằng Docker Compose, Prisma migrate status, typecheck, lint, 11 kiểm thử backend/hợp đồng và 6 kiểm thử tích hợp. Chrome kiểm tra tạo nội dung, duyệt, đặt hai kênh, tải lại rồi sửa sau duyệt. Lịch ở trạng thái chờ xử lý.

## Đợt 2 · Xuất video và caption

Worker BullMQ dựng thẻ chữ từ văn bản đã duyệt bằng FFmpeg. Mỗi cảnh dài 4 giây. ffprobe kiểm H.264, độ phân giải dọc 540×960, số stream, kích thước và thời lượng trước khi mở tải MP4 và TXT. Bản đầu dùng mẫu chữ nền màu, tối đa 30 cảnh. Quyền theo phiên, workspace, kênh, lịch và revision được kiểm tra khi xếp hàng, khi dựng và khi tải. Hai tệp phục vụ đăng thủ công. BullMQ giữ kết quả tạm thời với chính sách dọn theo tuổi và số lượng.

Đã chạy trên DB riêng ns_video_test. 12/12 test backend và contracts, 6/6 test tích hợp. Chrome tải video và caption, kiểm 401 khi thiếu phiên, 404 với revision cũ, dựng lại sau khi sửa một cảnh và so sánh SHA-256 của hai tệp MP4.


## Nghiệm thu mẫu tiếng Việt

Workspace NextSocial Local hiện có 0 kênh hoạt động, 0 nội dung và 0 lịch. Đã chạy mẫu riêng “Một bó rau thơm cho bữa sáng” qua Chrome trên ns_video_test. Kiểm tra ảnh trích ở cả ba cảnh phát hiện DejaVu Sans Mono thiếu glyph. Worker chuyển sang DejaVu Sans. Video H.264 540×960, 12 giây hiển thị đúng dấu ở cả ba cảnh; caption UTF-8 khớp chính xác văn bản nguồn. Bộ hồi quy Chrome về tải MP4, caption, quyền và thay đổi revision đã qua. Tệp bàn giao local nằm trong `.local/acceptance/rau-thom/`. Còn chờ nội dung của chủ workspace để nghiệm thu với dữ liệu thực.

## NS-02, NS-03 và NS-04 · Quản trị đa kênh

Đã bổ sung Tổng quan theo workspace, lọc kênh, tạm dừng và kích hoạt theo lô. Chiến dịch dùng bảng Campaign, CampaignTarget và PlannedItem với phiên bản. POST /api/v1/workspaces/{workspaceId}/planner/batch nhận CampaignCommand trong OpenAPI. Mỗi ngày có một bài dùng chung cho các kênh. Lịch GMT+7 được lưu theo UTC. Quyền, phiên bản, lịch trùng và trạng thái kênh được kiểm tra trong giao dịch. Lịch chờ xử lý và kết quả đăng là hai trạng thái riêng.

Chrome trên ns_video_test đã kiểm tra 30 bài, 3 kênh, 90 lượt, sửa bản thảo, duyệt, chạy lại, từ chối Analyst, rollback cập nhật kênh, lịch ngày/tuần/tháng và Dashboard 3 chiều rộng × 2 theme. Hồi quy xuất MP4, 12 kiểm thử backend và 6 kiểm thử tích hợp đạt. Lint, typecheck, Docker build và kiểm tra hợp đồng đạt. Kết nối nền tảng vẫn ở simulation. Chưa kiểm chứng trực tiếp thao tác sao chép chiến dịch và lọc nhóm/thương hiệu bằng Chrome.

## Giao diện v2.1

Đã đối chiếu khung điều hướng và Tổng quan với reference/NextSocial-AI-v2.1.html bằng ảnh chụp Chrome. Dùng lại đường nét icon và minh họa chiến dịch. Các chỉ số đến từ PlannerView. Biểu đồ hiển thị lịch phân phối thay cho số liệu tăng trưởng mẫu. Copilot chỉ đếm công việc nội bộ. Đã kiểm tra tìm kiếm Ctrl+K tới bài, sơ đồ, hàng chờ duyệt, xem trước cảnh, đổi theme và menu mobile trên DB thử ns_video_test. Hồi quy đăng nhập, phân quyền, chiến dịch 30 × 3 và xuất video đã đạt. Các màn hình chuyên sâu về AI, workflow và phân tích tiếp tục theo backlog.

## NS-05 · Hàng đợi thủ công

Thêm ID ổn định cho lịch cũ và mới, lưu mốc giờ gốc, lỗi, người và thời điểm xác nhận. POST planner/batch nhận move, report, confirm theo slotId, at và version. Owner, Admin và Manager có quyền trên cả hai kênh phụ trách và đích mới được thao tác. Kiểm tra lại bản duyệt trong giao dịch, bảo toàn lịch sử đã xác nhận khi chạy lại chiến dịch. Trạng thái MANUAL_CONFIRMED chỉ phản ánh xác nhận của người dùng.

Chrome với ns_video_test đã kiểm tra ghi lỗi, đổi giờ, xung đột, xác nhận lặp, quyền Analyst và chạy lại chiến dịch vẫn đủ 90 lượt. Đã chạy hồi quy video, typecheck, lint, 12 kiểm thử backend và 6 kiểm thử tích hợp. Còn thiếu tiến trình gửi tự động và đối soát với nền tảng.

## NS-05 · Scheduler local · 25/12/2026

Migration 202612250005_preparation bổ sung thông tin người đặt lịch, số lần thử, thời hạn giữ tác vụ và PreparedVideo. Worker dùng PostgreSQL để nhận lịch đến hạn, giữ tác vụ 180 giây, kiểm tra quyền trước và sau khi dựng. Lỗi tạm thời được thử tối đa 3 lần. MP4 từ nội dung chữ dùng chung theo workspace, bài và phiên bản, tối đa 4.000.000 byte mỗi bản. Chưa tự dọn tệp theo tuổi. Caption lấy từ bản đã duyệt khi tải.

POST planner/batch nhận prepare để bật lịch cũ hoặc thử lại. GET video-exports/scheduled/{id}/{kind} kiểm tra quyền tải theo slotId và trả video hoặc caption. Tệp sẵn sàng vẫn chờ người dùng đăng và xác nhận. Chưa kết nối nền tảng.

Đã kiểm tra Docker build, typecheck, lint, 12 test backend, 6 test tích hợp, OpenAPI và Chrome trên ns_video_test. Chiến dịch 30 × 3 kiểm tra thêm phục hồi tác vụ hết hạn, mất quyền, thử lại, kích hoạt lịch cũ, tải tệp, dùng chung một MP4 cho ba kênh và cập nhật giao diện. Kiểm thử xuất thủ công và thay đổi bản duyệt vẫn đạt. Chưa kiểm thử tải lớn hoặc chạy nhiều worker đồng thời.

## NS-05 · Thư viện video theo lịch · 25/12/2026

Video Studio đọc GET /api/v1/workspaces/{workspaceId}/video-exports/library. DTO VideoLibrary và ví dụ specs/fixtures/video-library.json đi kèm OpenAPI. Dùng octet_length trên PreparedVideo để tính số byte MP4 theo phiên bản, không truyền tệp trong danh sách. Tổng này không bao gồm chi phí lưu trữ PostgreSQL. Dùng lại quyền tải từng lịch và loại kênh trùng trong mỗi phiên bản. Owner/Admin xem cả bản chỉ lưu trữ, Manager/Creator xem các bản có quyền tải, vai trò khác nhận 403. Không đổi schema hay xóa dữ liệu.

Đã chạy pnpm typecheck, lint, test (12), kiểm thử HTTP (6), scripts/check_pack.py, scripts/check_contracts.py và Docker build. Trên ns_video_test, chạy node --env-file=.local/video-e2e/.env tests/integration/campaign-browser.mjs và video-browser.mjs. Chrome kiểm tra thư viện trống, tìm kiếm, bàn phím, lọc lưu trữ, 3 chiều rộng × 2 theme, quyền sau thu hồi, workspace khác, 3 kênh dùng chung 1 MP4 và số byte khớp tệp tải. Danh sách hiện tải toàn bộ metadata theo phạm vi được phép, chưa kiểm thử thư viện lớn.

## NS-05 · Điều phối chiến dịch · 25/12/2026

Migration 202612250006_campaign_pause thêm Campaign.paused mặc định false. POST planner/batch nhận pause, resume, retry. Owner, Admin và Manager có quyền trên các kênh tương ứng được thao tác. Khi dừng, API thu hồi quyền ghi kết quả của lượt đang dựng. Worker kiểm tra trạng thái trước khi nhận và lưu tệp. Thử lại kiểm tra từng slotId thuộc chiến dịch, kênh đích hoạt động, phiên bản được duyệt và lỗi CHECK_ACCESS hoặc RENDER_FAILED. Ghi audit theo số lượt thực sự thay đổi. Giao diện tự cập nhật lúc có lịch chờ và giữ phiên bản gốc khi người dùng đang sửa.

Đã chạy Docker build, pnpm typecheck, lint, test (12), scripts/check_pack.py và scripts/check_contracts.py. HTTP (6), video-browser.mjs và campaign-browser.mjs chạy với .local/video-e2e/.env trên ns_video_test. Chrome kiểm tra 90 lượt, dừng qua chu kỳ quét, giải phóng lượt bị giữ, tiếp tục xử lý 3 lịch đến hạn, thử lại 2 trong 4 lỗi theo kênh rồi thử lại phần còn lại, kiểm tra audit khi lặp và từ chối Analyst. Chưa kiểm thử cạnh tranh giữa nhiều worker hoặc ngắt đúng lúc FFmpeg đang chạy.

## Vận hành workspace · 25/12/2026

PlannerView trả campaignPaused theo từng lịch để người chỉ có quyền một phần kênh thấy trạng thái mà không cần đọc thông tin toàn chiến dịch. Cập nhật Tổng quan, lịch, Video Studio, Trung tâm đăng bài và chặn prepare lúc tạm dừng. Màn hình Vận hành hiển thị thông báo trong ứng dụng theo quyền. GET và POST planner/operations dành cho Owner/Admin. Dùng lại Membership, ChannelGrant và AuditEvent. Ghi thay đổi quyền trong một giao dịch, gửi lại cùng lệnh không tạo thêm sự kiện. Giới hạn 100 sự kiện mới nhất. Ba nền tảng dùng dữ liệu kết nối local. Chưa cấp OAuth thật, gửi thông báo ngoài ứng dụng, mời tài khoản hoặc đổi vai trò.

Đã chạy Docker build, pnpm typecheck, lint, test (12), scripts/check_pack.py, scripts/check_contracts.py và 6 test HTTP. Trên ns_video_test chạy node --env-file=.local/video-e2e/.env tests/integration/campaign-browser.mjs và video-browser.mjs. Chrome kiểm tra 82 lịch tạm dừng, 4 lỗi, 4 xác nhận, trạng thái Tổng quan, cấp và thu hồi theo kênh, lệnh lặp, nhật ký, từ chối Analyst, workspace khác, kênh thiếu kết nối và 3 chiều rộng × 2 theme. Không có migration mới.

Đã lặp lại campaign-browser.mjs với docker compose --env-file .local/video-e2e/.env -p ns-video-test up -d --scale worker=2 --wait. Cả hai worker healthy, kiểm tra 90 lịch, 1 bản lưu MP4 cho 3 kênh, tạm dừng, tiếp tục, retry và audit đều đạt. Đây là kiểm tra chức năng, chưa đo tải hoặc chứng minh FFmpeg chỉ chạy một lần khi nhiều worker cùng dựng một phiên bản.

## Mời thành viên, vai trò và phân trang · 25/12/2026

Migration 202612250007_invitations bổ sung Invitation, ràng buộc email duy nhất trong workspace và chỉ mục theo workspace, thời gian, id sự kiện. Kiểm tra prisma migrate diff trên ns_video_test trả về rỗng. POST planner/operations nhận invite, cancel, role. Mã ngẫu nhiên 32 byte chỉ trả một lần, DB lưu digest. POST invitations/accept tạo membership và tiêu thụ mã trong cùng giao dịch. Không tự đăng nhập hoặc cấp kênh. Người dùng cũ phải xác nhận mật khẩu và giữ nguyên thông tin đăng nhập. GET planner/operations nhận cursor, trả nextCursor, mỗi trang tối đa 100 sự kiện. Cập nhật OpenAPI và fixture operations.

Đã chạy Docker build, pnpm typecheck, lint, test (12), kiểm thử HTTP (6), scripts/check_pack.py, scripts/check_contracts.py. Chạy node --env-file=.local/video-e2e/.env tests/integration/invitations-browser.mjs với Chrome và DB ns_video_test, kiểm tra 105 sự kiện, tài khoản mới và cũ, hết hạn, hủy, dùng lại, đổi vai trò và không cho mời OWNER. Cập nhật bộ chọn nhãn chính xác cho mật khẩu đăng nhập. Hồi quy dashboard 6 bố cục, chuyển workspace và video-browser.mjs đạt.

Đã chạy lại campaign-browser.mjs đạt 90 lịch. Chạy node --env-file=.local/video-e2e/.env tests/integration/worker-interruption.mjs khi cụm ns-video-test có một worker và không có tác vụ khác. Bài kiểm thử ngắt worker thử nghiệm lúc FFmpeg đang chạy, khởi động lại và chờ hết thời hạn 180 giây thật. Sau 192 giây từ lúc bắt đầu đo, lịch hoàn tất ở lần thứ hai, không giữ tác vụ, không xác nhận đăng, chỉ có một MP4 trong DB. Không dùng script này trên cụm đang phục vụ người dùng.

## Chuẩn bị OAuth

GET planner/operations mở rộng OperationsView bằng trạng thái cấu hình OAuth cho Facebook Page, YouTube và TikTok. Compose đưa thông tin ứng dụng vào API. Vận hành hiển thị quyền dự kiến riêng với quyền mô phỏng. Kiểm tra định dạng callback tại API. DTO loại bỏ giá trị Client ID, Client Secret và URL callback. Chưa thêm endpoint callback, đổi token hoặc gọi API mạng xã hội. Không có migration mới.

Nguồn đối chiếu quyền dự kiến gồm [Meta Page Videos](https://developers.facebook.com/docs/graph-api/reference/page/videos/), [Google OAuth cho ứng dụng web](https://developers.google.com/identity/protocols/oauth2/web-server), [YouTube videos.insert](https://developers.google.com/youtube/v3/docs/videos/insert), [TikTok Login Kit](https://developers.tiktok.com/doc/login-kit-web/) và [TikTok Direct Post](https://developers.tiktok.com/doc/content-posting-api-get-started/).

Đã chạy Docker build, typecheck, lint, 12 test backend, 6 test HTTP, node --test tests/backend/oauth-readiness.mjs, check_pack.py và check_contracts.py. Chrome trên ns_video_test kiểm tra quyền và nhãn OAuth của ba nền tảng trong campaign-browser.mjs.

## Callback Facebook local

POST /api/v1/workspaces/{workspaceId}/oauth/facebook/start kiểm tra phiên, Owner/Admin và nguồn yêu cầu. GET /api/v1/oauth/facebook/callback tiêu thụ state bằng Redis GETDEL và kiểm tra lại quyền trên phiên và workspace đã lưu. Cookie ràng buộc riêng cho callback, TTL 600 giây. Màn hình Vận hành có phép thử từ chối cấp quyền nội bộ. Callback trả DENIED hoặc CODE_RECEIVED. Chưa đổi code thành token, liệt kê Page hoặc gọi Meta.

Đã kiểm tra Docker build, typecheck, lint, hợp đồng OpenAPI, 12 test backend, 6 test HTTP và Chrome trên ns_video_test. Ca kiểm tra gồm từ chối qua UI, nhận code thử, cookie sai, phát lại, thu hồi vai trò và state hết hạn. Test thời hạn xác nhận TTL lúc tạo rồi rút ngắn TTL trên đúng khóa thử.

## Liên kết Facebook Page

Migration 202612250008_facebook thêm bảng FacebookPage. Mở rộng OAuth bằng connect, pages và select. Dùng Graph v27.0, đổi code lấy token ngắn hạn, đổi tiếp sang token dài hạn, duyệt tối đa 20 trang kết quả me/accounts và lọc CREATE_CONTENT. Mã hóa AES-256-GCM trong Redis cho danh sách tạm và PostgreSQL cho token Page. Kiểm tra lại quyền khi lưu và ghi audit facebook.link. Chức năng kết nối mặc định tắt. Tham khảo [Facebook Login](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/), [token dài hạn](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived/) và [Pages API](https://developers.facebook.com/docs/pages-api/getting-started/).

Docker build, typecheck, lint, 12 test backend, 6 test HTTP, Chrome campaign-browser.mjs, check_pack.py và check_contracts.py đạt. Prisma migrate diff rỗng trên ns_video_test. Chạy pnpm --filter @ns/api build rồi node --env-file=.local/video-e2e/.env tests/integration/facebook-flow.mjs. NestJS, PostgreSQL, Redis chạy thật với phản hồi Meta thay thế trong tiến trình test. Đã kiểm tra chuyển hướng, đổi mã, phân trang, lọc Page, từ chối chọn sai hoặc chọn lại, lưu kênh và giải mã đúng ngữ cảnh. Chưa xác minh tài khoản hay quyền Meta thật, gia hạn tự động, ngắt liên kết hoặc đăng bài.

## OAuth YouTube và TikTok

Migration 202612250009_social_accounts bổ sung SocialAccount theo workspace, provider và externalId. Luồng connect, callback, accounts, select dùng Redis có thời hạn, cookie callback và kiểm tra vai trò khi lưu. Google dùng PKCE S256 và offline access. TikTok đối chiếu open_id. Dữ liệu chờ chọn, access token và refresh token được mã hóa. API lưu expiresAt và ghi audit khi gắn kênh. Tài liệu tham chiếu gồm [Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [YouTube channels.list](https://developers.google.com/youtube/v3/docs/channels/list), [TikTok Login Kit](https://developers.tiktok.com/doc/login-kit-web/) và [TikTok token](https://developers.tiktok.com/docs/en/oauth-get-a-user-access-token).

Đã chạy pnpm typecheck, lint, test, Docker build, check_pack.py, check_contracts.py, prisma migrate diff trên ns_video_test và 6 test HTTP. Chạy pnpm --filter @ns/api build rồi node --env-file=.local/video-e2e/.env tests/integration/facebook-flow.mjs. Bài thử bao gồm cả ba nền tảng với phản hồi nhà cung cấp thay thế trong tiến trình Nest. Kiểm tra callback dùng một lần, tài khoản ngoài danh sách, chọn đồng thời và giải mã theo đúng workspace. Chưa thử trên tài khoản thật hoặc triển khai gia hạn tự động.

## HTTPS localhost cho Facebook

Bổ sung compose.local-https.yaml, scripts/localhost-https.mjs và trình khởi động Bat-Facebook-Local.cmd. Đã tạo chứng chỉ localhost, cấu hình App ID và khóa mã hóa riêng. Đã thử HTTPS trên ns-video-test, curl kiểm chứng chứng chỉ với --cacert và Chrome dùng khóa công khai của chứng chỉ thử để đăng nhập và kiểm tra callback từ chối. Compose config của ns-p1-takeover hợp lệ. Đã dừng cụm thử. Chờ người dùng xác nhận tin cậy chứng chỉ và nhập App Secret. Chưa kiểm chứng OAuth với Meta thật.


## Giao diện liên kết · 25/12/2026

P2-02-FE · Vận hành tự đưa tiêu điểm đến nền tảng sau OAuth, phân biệt cấp quyền, chọn kênh, lưu liên kết và lỗi. Docker Compose build api (pnpm build), pnpm.cmd lint, pnpm.cmd typecheck và node --env-file=.local/video-e2e/.env tests/integration/campaign-browser.mjs đều đạt local. Chrome dùng API Facebook giả lập trên ns_video_test, thử Tab/Enter, tải lại, hủy, thiếu quyền, lỗi và hết phiên, 390/820/1440 px với hai chế độ màu. Đã cập nhật riêng web ns-p1-takeover, HTTPS /workspaces trả 200.


## Facebook Page · 25/12/2026

P2-02-BE/FE nhận CREATE_CONTENT và PROFILE_PLUS_CREATE_CONTENT. Docker build, pnpm.cmd lint, pnpm.cmd typecheck và node --env-file=.local/video-e2e/.env với tests/integration/facebook-flow.mjs và tests/integration/campaign-browser.mjs đạt trên DB thử, phản hồi Meta giả lập. API và web local đã cập nhật, HTTPS /workspaces và /api/v1/ready trả 200.


## YouTube và TikTok local · 25/12/2026

P2-02 · HTTPS local đặt OAUTH_LINK_ONLY=true cho YouTube và TikTok. Docker build, pnpm.cmd lint, pnpm.cmd typecheck, node --env-file=.local/video-e2e/.env tests/integration/facebook-flow.mjs đạt với provider giả lập. PowerShell thử lưu và cập nhật hai file bằng fixture, kiểm tra giữ khóa YouTube và docker compose config -q. API local ready 200, Facebook bật. Chưa thử OAuth thật hoặc nhập tương tác.


## TikTok PKCE · 25/12/2026

P2-02-BE · TikTok localhost và 127.0.0.1 dùng PKCE S256 dạng hex, gửi code_verifier khi đổi mã. YouTube vẫn dùng base64url. Docker build, pnpm.cmd lint, pnpm.cmd typecheck và node --env-file=.local/video-e2e/.env tests/integration/facebook-flow.mjs đạt với phản hồi giả lập cho ba nền tảng. Đã cập nhật API local, HTTPS ready 200.


## TikTok Web · 25/12/2026

Quick Tunnel TikTok Web theo đồng ý của chủ dự án. node --test tests/tiktok-relay.test.mjs và pnpm.cmd lint đạt. Callback công khai trả 303 về localhost với state giả và access_denied. /workspaces và /api/v1/ready qua tunnel trả 404, API HTTPS local ready 200. Chưa kiểm tra đăng nhập thật.


## Chẩn đoán TikTok · 25/12/2026

TikTok Web đặt Content-Type form khi đổi mã. Phân loại lỗi, chỉ chuyển mã cố định sang giao diện. Docker build, pnpm.cmd lint, pnpm.cmd typecheck, node --env-file=.local/video-e2e/.env với tests/integration/facebook-flow.mjs và tests/integration/campaign-browser.mjs đạt local, TikTok giả lập. API và web đã cập nhật, ready 200, tunnel cũ trả 303 với dữ liệu giả.
