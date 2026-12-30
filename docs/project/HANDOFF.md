# Điểm tiếp tục · NextSocial AI

Xem [bàn giao Tép cập nhật ngày 31/12](TEP_HANDOFF.md) để mở lại cảnh Mướp có giọng, phân biệt các bản MP4 và tiếp tục kiểm tra TEP-12 đến TEP-16.

## 31/12/2026 · TEP-14 đến TEP-16 · Cảnh nói 10 giây

Mở .local/tep-test/muop-rig/studio-vi.mp4 hoặc muop-vi.mp4. Để chỉnh, vào Studio 33006, mở Mướp đã duyệt, chọn Góc nhìn và biểu cảm → Khẩu hình và xuất MP4. Có thể dùng voice.wav trong cùng thư mục. Xem [hướng dẫn dựng](../VIDEO_ENGINE.md). Kiểm tra tiếp mức tự nhiên của miệng, ưu tiên nhân vật thứ hai có ảnh thật và cảnh được AI viết. Đây là xuất một cảnh riêng, chưa thay thế quy trình ghép tập. Chỉ động tác đổi bằng tay được nhớ theo khung. Bản thu thử, hiệu chỉnh miệng và việc duyệt nằm trong phiên xem thử.

## 30/12/2026 · TEP-12 và TEP-13 · Thử chuyển động hai chân

Xem .local/tep-test/muop-rig/shared.html và shared.mp4. Tái lập theo [Video Engine](../VIDEO_ENGINE.md). Mướp giữ lớp vẽ riêng. Robot kiểm thử đi qua bộ tách lớp tự động. Với nhân vật mới, duyệt bảng rồi kiểm tra vai, mắt, khuỷu, bàn tay và phụ kiện ở biên độ lớn. Chưa có bảng thật thứ hai. Chưa mở góc nghiêng, khẩu hình hoặc đưa hành động vào tập. Không tự gửi ảnh mới tới Flow.

## 30/12/2026 · TEP-12 · Dùng lại quy tắc tạo nhân vật 2D

Studio 33006 đã dùng quy tắc mới. Khi có yêu cầu nhân vật mới, theo nextsocial-video-engine và character-skill.ts. Kiểm tra ảnh gốc rồi bảng sáu ô với người dùng. Chỉ dùng biped-motion.ts nếu cấu tạo phù hợp, cần lớp vẽ và vị trí khớp riêng trước khi mở thử. Chưa có tự nhận diện khớp. Chờ đánh giá chuyển động Mướp v2 và chất lượng ảnh tiếp theo. Không phát sinh lượt Flow trong lần cập nhật này.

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

Sau khi khởi động lại máy chạy `./scripts/start-tep-flow.ps1` với gflow-cli 0.124.0 và hồ sơ ns-check trong thư mục riêng. Cần .local/tep-test/editorial.workspace như phần CLI. Bộ kết nối 127.0.0.1:44413 kiểm tra origin, host, workspace và phiên OWNER tại API 44006. Chỉ nhận yêu cầu ảnh đơn, slot 0, limit 0. Kiểm tra giá 0 credit và x1 hai lần trước khi gửi. Khi lỗi, kiểm tra Flow trước khi thử lại.

Đã chạy một lượt thật theo yêu cầu qua Chrome trên Studio local. Ảnh Mướp toàn thân có kính xanh, khăn vàng và túi đeo chéo. PNG 1530×2720 tại .local/tep-test/muop-flow.png. Đã chọn được mẫu, chưa lưu vào dự án. Đạt typecheck web, build Docker và 19 test_service/test_video_batch ngoại tuyến. Chưa chạy CI hay phát hành.

## 30/12/2026 · Studio Tép kết nối Codex và Google Antigravity

Studio 33006 đã kết nối Codex qua ChatGPT và Google Antigravity 1.6.6. Sau khi Docker ns-tep-test chạy, dùng `./scripts/start-tep-cli.ps1` để mở lại dịch vụ tài khoản 44412 và tiến trình điều phối. Xem [hướng dẫn CLI](EDITORIAL_WORKFLOW.md). Claude và Gemini CLI chỉ cài riêng, chưa dùng cho tuyến này.

Đạt local với pnpm cli:doctor, 29 test cli-accounts, editorial-pipeline và studio-cli. Chrome nhận hai tài khoản đã đăng nhập, POST có phiên OWNER trả 200, thiếu phiên trả 401, editorial online và quota both đều true. Không gửi prompt thật, chưa kiểm tra chất lượng đầu ra hay chạy CI. Chưa phát hành.

## 30/12/2026 · TEP-08 · Thiết kế nhân vật 2D

Nhân vật mới dùng làm tham chiếu và định hướng kịch bản. Bộ chuyển động local dựng sẵn vẫn dành riêng cho Tép. Cần kiểm tra chất lượng ảnh với model ảnh được cấu hình và được phép sử dụng. Chưa có bộ chuyển động tự tạo cho nhân vật mới.

## 30/12/2026 · TEP-07 · Chọn phong cách trước chủ đề

Web local 33006 đã cập nhật. Khi kiểm tra, API Studio bật nhưng danh sách model cloud trống. Muốn viết tự động cần model văn bản khả dụng trong Cài đặt AI. Có thể dùng lời kể có sẵn. Phần gợi ý chủ đề theo phong cách còn mở.

## 30/12/2026 · Nghiệm thu TEP-01 đến TEP-06

TEP-01 đến TEP-06 đã đạt phạm vi nghiệm thu local. Xem [bàn giao Tép](TEP_HANDOFF.md) để tái lập bằng --clean. Chưa phát hành, chưa chạy CI. Công việc mở rộng biên kịch và đạo diễn tự động nằm ngoài sáu mục gốc.

## 30/12/2026 · Tép · Nhật Phong

Studio local đã lưu 10 bản thu VieNeu V4 theo quyền chủ dự án. Tập Cốc nước đá ở kênh mô phỏng Tép khám phá · Local. Xem .local/tep-test/nhat-phong/tep-nhat-phong.mp4 và timing.html cùng thư mục. Không tạo lại giọng khi chỉnh hình. Đã dựng lại các cảnh 1, 2, 3, 6 và 9 theo khoảng nghỉ sau dấu câu. Ưu tiên nghe lại cảnh 6 ở chữ “mà”. Chưa đăng bài.

## 30/12/2026 · Khoảng lặng đầu cảnh Tép

Đã sửa scripts/word-subtitles.py và xuất lại tep-karaoke.mp4 bằng Piper. Ở cảnh 3, chữ Tép sáng sau 190 ms, chênh với Studio giảm từ 200 xuống 10 ms. 131 mốc còn lại giữ nguyên. Báo cáo timing.html tách cảnh 7 và 8 chỉ có lời dẫn. Còn 17/107 mốc chênh trên 100 ms khi có Tép, 20/132 toàn tập. Rà chữ “thử” cảnh 3 trước khi chỉnh thêm. Chưa sử dụng token VieNeu.

## 30/12/2026 · TEP-06 · Đối chiếu khẩu hình và karaoke

Đối chiếu 132 tiếng của 10 cảnh Piper. Chênh lệch tuyệt đối giữa khung đầu Studio gán cho mỗi tiếng và mốc bắt đầu tô sáng Whisper có trung vị 67 ms, P90 120 ms, 21 mốc trên 100 ms. Lớn nhất 287 ms ở chữ “thử” cảnh 3. Chưa có mốc chuẩn thủ công. Xem .local/tep-test/timing.html cùng thư mục với tep-karaoke.mp4. Ưu tiên rà cảnh 3 và cảnh 8 trước khi điều chỉnh thời gian.

## 30/12/2026 · TEP-06 · Khẩu hình tiếng Việt

Đã triển khai khẩu hình theo lời và nhịp nhấn trên web Docker. Xem .local/tep-test/tep-karaoke.mp4 và ảnh cận .local/tep-test/speech.jpg. Dựng lại clip sau khi đổi lời hoặc bản thu. Giữ cấu hình VieNeu của chủ dự án. Không tự dùng token. Còn đánh giá sai lệch thời gian thực tế từng tiếng.

## 30/12/2026 · Cấu hình giọng đọc Studio local

Compose Tép cho phép API đọc .local/tep-test/vault.env nếu có. Đã tạo STUDIO_VAULT_KEY riêng, giới hạn quyền tệp, bật STUDIO_API_ENABLED với STUDIO_AI_LIMIT=60 và giữ FREE_ONLY. Giữ tệp này để giải mã cấu hình sau khi khởi động lại. Không đưa vào Git. Kiểm tra qua Owner local cho kết quả vault=true và GET studio-ai/speech trả 200. Chủ dự án tự nhập khóa ở Cài đặt AI → Giọng đọc. Chưa gọi nhà cung cấp hoặc sử dụng hạn mức.

## 30/12/2026 · TEP-06 · Tép 2D theo lời đọc

[TEP-06](TEP_HANDOFF.md) đã xuất .local/tep-test/tep-vi.mp4 qua Studio, API, PostgreSQL ns_video_test, Redis và worker. Cả 5 dịch vụ healthy sau khi khởi động lại Docker Desktop. Chạy node scripts/tep-test.mjs vietnamese để kiểm tra lại với WAV đã chuẩn bị. Đã nghiệm thu karaoke tiếng Việt bằng Whisper small trên Docker. Worker thử đang dùng image ns-tep-worker:karaoke. Xem .local/tep-test/tep-karaoke.mp4 và chạy node scripts/tep-test.mjs karaoke để lặp lại. Còn đo sai lệch mốc từng từ. Không gửi sang Flow.

## 30/12/2026 · Chọn nguồn Tép

[Hướng dẫn](TEP_HANDOFF.md) phân biệt clip thư viện và ảnh mới do Flow tạo. Docker 33006 là bản thử local. Đã đăng nhập hồ sơ riêng của CLI, chưa nối HTTPS 44409/44410 cho web trên máy này. Lượt kiểm tra thật dừng ở báo giá 10 credit, người dùng chỉ cho phép 0 credit. Không tự gửi lại. Muốn so sánh chất lượng có thể dùng clip Flow gốc do chủ dự án cung cấp. Còn kiểm tra căn lời tiếng Việt và chất lượng sau khi ghép.

## 30/12/2026 · Đã chạy Tép trên Docker

TEP-01 đã chạy trên máy này với Docker Desktop và DB thử riêng. TEP-05 đạt luồng web, hai tab, dừng và tiếp tục, xuất hai MP4 qua worker. Xem [lệnh nghiệm thu](TEP_HANDOFF.md). Điểm tiếp theo là căn lời tiếng Việt bằng Whisper small trong worker karaoke và kiểm tra từ sáng trực tiếp trên MP4. Bản thử hiện tại giữ phụ đề rời. Không cần Flow thật.

## 30/12/2026 · Tép 18 clip

Đã triển khai TEP-02–04 và bản thử TEP-06. TEP-01 và TEP-05 còn nghiệm thu trên stack riêng. Xem [lệnh và giới hạn](TEP_HANDOFF.md). Docker chưa cài. Chạy node scripts/tep-test.mjs up rồi test khi có Docker. Sau đó thử căn lời tiếng Việt với model Whisper small và worker karaoke theo [kiểm thử V13](../engineering/TESTING.md). Không cần tài khoản Flow thật.

## 30/12/2026 · Sau kiểm tra clone sạch 6efe501

Tài nguyên Tép đạt trên clone sạch. [TEP-01](TEP_HANDOFF.md) còn phần tạo môi trường thử riêng với Node 24, pnpm 10.34.10, Compose và ns_video_test, build contracts, chạy lại sequence, shot-plan, --tep và --tep-mixed. Tiếp theo TEP-02 tách logic và thử ba chủ đề. Xem [kết quả rà soát](PROGRESS.md).

## 30/12/2026 · Bàn giao cho người tiếp nhận

Đọc [TEP-01–06](TEP_HANDOFF.md). Chưa gán cá nhân. Bắt đầu bằng kiểm tra tài nguyên trên clone sạch, sau đó chuẩn hóa môi trường thử.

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

Khi được phép thử thật, đo từ ảnh 1 đến ảnh 3 trên cùng lô, kiểm tra x1, giá 0, ảnh tham chiếu và thời gian đóng Chrome. Giữ API voice-key-db4570c6, chỉ đổi web và cầu nối local.

## 30/12/2026 · V08 · Duyệt mạch kể từng cảnh

Thay đổi nằm ở host Windows. Web và API giữ nguyên voice-key-db4570c6. Kịch bản cũ và tài nguyên không tự thay đổi. Lượt sau kiểm tra chất lượng chuyển cảnh và ví dụ với đề tài thực khi có xác nhận. Xem [quy trình](EDITORIAL_WORKFLOW.md).

## 30/12/2026 · S14 · Khóa API VieNeu

Bản local voice-key-db4570c6 trả HTTP 200, API và web healthy. Cấu hình cũ trong .local/p1-takeover/editorial-backup-20261230105444.yaml. Khi quay lại lưu ý bản cũ không đọc được trường vieNeuBalance. Không đổi migration. Owner nhập khóa trực tiếp theo [hướng dẫn](../UI_UX.md). Chỉ dùng token khi Owner/Admin xác nhận từng lượt hoặc lô trong Studio. Chưa thử khóa thật.

## 30/12/2026 · S14 · Giọng đọc VieNeu

Bản local hiện tại là nextsocial-studio:vieneu-f54b945e. Web và API healthy, HTTPS trả 200, host biên tập còn heartbeat. Bản cấu hình trước là .local/p1-takeover/editorial-backup-20261230104557.yaml. Khi quay về bản cũ cần xử lý cấu hình giọng có trường vieNeu và skill có ID tiền tố vieneu: trước. Không đổi DB schema.

Đã phát mẫu công khai qua trang Cài đặt AI. Chưa xác nhận tổng hợp thật do quỹ chung bị giới hạn. Khi thử lại chỉ gửi sau xác nhận qua Studio và giữ FREE_ONLY. Xem [định tuyến](../AI_GATEWAY.md) và [API](../API_SPEC.md).

## 30/12/2026 · Studio V04–V07 đang chạy trên máy local

Web và API dùng nextsocial-studio:v07-43ef8953, bộ điều phối Windows đã khởi động lại khi không có lượt đang chạy. HTTPS của Studio và API trả 200. Redis có heartbeat. Cầu nối gflow-2 đang chạy tại cổng 44410. Bản cấu hình trước nằm ở .local/p1-takeover/editorial-backup-20261230102418.yaml. Không có migration mới. Chưa chạy CI hay phát hành production.

Xem [kịch bản thử và hạn chế](EDITORIAL_WORKFLOW.md) và [cách dùng](VIDEO_STUDIO_V3.md). Đã sử dụng hết phạm vi thử được duyệt gồm ba lượt viết, ba lượt phản biện, hai ảnh giá 0 credit và một câu ElevenLabs Free. Không tự động chạy tiếp. Lần sau nên thử một cảnh đổi tư thế sau khi kiểm tra lại kịch bản. Cảnh chỉ thấy tay sẽ bỏ qua ảnh chân dung nếu được nhận diện. Chưa thử lại thay đổi đó với tài khoản thật.

## 30/12/2026 · A03 đã trả bản nháp trên local

Web và API dùng cùng ảnh nextsocial-studio:draft-ab9a3698 đã qua kiểm thử. Bộ điều phối Windows đã khởi động lại khi hàng đợi trống. Studio và API ready qua HTTPS trả 200. Redis nhận heartbeat mới. Migration cuối là 202612290021_studio_runs. Giữ nguyên năm lượt INSUFFICIENT. Lượt NO_SUPPORT cũ không còn lời kể trong checkpoint. Người dùng có thể giữ nguyên chủ đề và xác nhận viết lại. [Cách nhận và chỉnh bản nháp](EDITORIAL_WORKFLOW.md).

Đã chạy lại build, lint, typecheck, backend, CLI, pipeline, DB thử, kiểm tra tài liệu và OpenAPI. Chrome dùng phản hồi mẫu cho cả lượt đạt và lượt chưa đủ bằng chứng, gồm mở lại đúng dự án để nhận bản nháp. Chưa sử dụng tài khoản AI thật trong lần cập nhật này. Lần tiếp theo cần kiểm tra chất lượng thực sau khi Owner xác nhận gửi.

Cấu hình trước cập nhật nằm ở `.local/p1-takeover/editorial-backup-20261230095754.yaml`, ghim shots-977c8f8f. Nếu cần quay lại, đợi hàng đợi trống, sao lưu các bản có draftReview, khôi phục đồng bộ mã host, contracts và ảnh API/web tương ứng. Bản cũ không đọc được trường draftReview. Giữ volume PostgreSQL và Redis.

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

Trong Studio mở bản 60 giây, Chỉnh chi tiết, chọn một trong ba bộ rồi mở Thử mẫu Hiệu ứng Mandela và Xem trước. Bản dựng trong .local/mandela. Cần chọn cách kể và xem lại trước khi dùng dịch vụ thật. Các mẫu workspace đã lưu giữ nguyên. S16 vẫn chờ.

## 29/12/2026 · Quy tắc sản xuất theo mẫu

Xem [hướng dẫn](VIDEO_STUDIO_V3.md). Mẫu cũ cần lưu bản mới và ghim cho kênh để dùng quy tắc mới. Thử giọng thật và chất lượng hình cần quyền riêng. S16 về chuyển MP4 sang duyệt và lên lịch vẫn chờ.

## 29/12/2026 · Thư viện Video Skills

Mở AI → Video Skills, tạo từ mẫu, lưu và ghim cho kênh. Xem [hướng dẫn](../SKILL_ENGINE.md). Bản đã lưu giữ prompt khi thay mặc định. Owner và Admin quản lý. Manager và Creator dùng thư viện chung. Kiểm tra lại chất lượng đầu ra khi được phép dùng AI thật. S16 vẫn chờ.

## 29/12/2026 · Bộ skill video theo ngữ cảnh

Xem [quản lý mẫu](../SKILL_ENGINE.md). Các chỉnh sửa trên giao diện lưu theo từng video. Nếu cần dùng mẫu tùy chỉnh chung cho nhiều video, bước mở rộng là thư viện theo workspace có phiên bản. S16 về MP4 và duyệt vẫn đang chờ.

## 29/12/2026 · S15 · Nhân vật và bối cảnh theo shot

Mở Hồ sơ series trong timeline linh hoạt, lưu nhân vật cùng tập, kiểm tra Prompt ảnh hoàn chỉnh và dùng lại hồ sơ ở tập khác cùng kênh. Cần xem lại mô tả cũ khi đổi người hoặc địa điểm. Chưa gọi Flow thật để đánh giá khuôn mặt. Bước đề xuất S16 chuyển bản MP4 đã chọn sang duyệt và lịch nội dung, không tự đăng.

## 29/12/2026 · S13 · Clip từ ảnh đã duyệt

Timeline linh hoạt đã nối gflow-cli qua cầu nối local. Duyệt ảnh rồi tạo từng clip có xác nhận hoặc tạo các clip thiếu với trần 0 credit. Cho phép dừng sau clip hiện tại. Kiểm thử dùng phản hồi Flow giả lập và tệp có sẵn. Chưa tạo clip mới trên Google hoặc thử khóa ElevenLabs thật.

## 29/12/2026 · S14 · Cài đặt AI và ElevenLabs

Mở /workspaces/{workspaceId}/ai?tab=speech bằng Owner hoặc Admin. Dán khóa ElevenLabs, kết nối, chọn giọng, nghe thử rồi lưu. Trong phân cảnh linh hoạt dùng Tạo giọng AI từng shot hoặc tạo cho các shot còn thiếu. Xác nhận trước khi gửi lời đọc, giữ tab mở. Mỗi kết quả cập nhật thời lượng và lưu một revision. Không tự đăng. Lần thử thật ngày 29/12 trả 402 với giọng professional. Cần nghe thử chất lượng tiếng Việt trước khi tạo hàng loạt.

## 29/12/2026 · S11–S12 · Xuất MP4 linh hoạt local

Mở Ảnh phân cảnh, chọn shot đã có ảnh để thêm clip MP4 tùy chọn. Duyệt hết ảnh, lưu rồi xác nhận Xuất MP4. Có thể quay lại bản đã lưu để tải. Clip 3–10 giây, bỏ tiếng gốc. Shot thiếu clip dùng ảnh tĩnh sau xác nhận. Bản dựng tối đa 10 phút, có phụ đề mềm và giọng tải lên. Chưa tạo clip Flow tự động cho timeline linh hoạt hay đưa MP4 dài vào lịch đăng.

## 29/12/2026 · S10 · Đồng bộ bản thu local

Timeline linh hoạt cho phép thêm, thay và gỡ bản thu mỗi shot. Lưu phân cảnh để giữ liên kết. API đo PCM, kiểm tra phạm vi và thời lượng khi lưu và xuất manifest. Chưa có TTS tự động. Tiếp theo S11 gắn clip theo shot và S12 dựng dài.

## 29/12/2026 · Studio V3 và S09 · Local

Studio V3 đã chạy local. Từ Dự án chọn Lời kể có sẵn hoặc nhập tệp văn bản, phân cảnh, tạo và duyệt ảnh, lưu rồi tải danh sách cảnh đã duyệt. S09 trả JSON kiểm tra trên server theo revision. Tiếp theo S10 đo thời lượng giọng đọc. Chưa có render dài. Giữ kiểm quyền và kiểm lại phiên bản khi giao worker.

## 29/12/2026 · Video Studio v3 · Chờ duyệt

[Thiết kế và prototype](VIDEO_STUDIO_V3.md) tách khỏi ứng dụng. Đã thử trên Chrome desktop, tablet và điện thoại giả lập, sáng và tối, sửa lời, duyệt ảnh và mở bản dựng mẫu. Chưa thay đổi source sản phẩm, chưa kết nối AI, Flow hay đăng thật trong bản thử.

## Cấu trúc hiện tại · 29/12/2026

Xem [trạng thái và thứ tự tiếp tục](CURRENT.md) trước các ghi chú lịch sử. Mã Studio đã chuyển sang apps/web/features/studio, cấu hình nhà cung cấp vào apps/web/features/ai. Chạy [bộ hồi quy Studio](../engineering/TESTING.md) sau khi sửa. Ưu tiên S09 chuẩn bị bản dựng từ các ảnh đã duyệt.

## Lịch sử triển khai

## 29/12/2026 · S07–S08 · Ảnh phân cảnh

Local đã cập nhật. Mở Kịch bản → Phân cảnh linh hoạt → Ảnh phân cảnh. Kiểm tra 1 ảnh thật với xác nhận của chủ dự án trước khi chạy cả loạt. Cần kiểm chứng phiên Google, độ nhất quán và chất lượng ảnh. Sau đó nối ảnh duyệt với clip và đồng bộ lời đọc.

## 29/12/2026 · S04–S06 · Hồ sơ series và prompt ảnh

Đã cập nhật web và API local. Mở Phân cảnh linh hoạt → Hồ sơ series → Mẫu · Chuyện sau giờ làm. Lưu phân cảnh, mở tập mới cùng kênh và chọn Dùng lại từ kênh. Bản đã lưu giữ hồ sơ riêng. S07 tiếp tục tối giản trải nghiệm duyệt nhiều shot. S08 cần chuyển imagePrompt sang Flow và kiểm tra ảnh thật khi được phép.

## 29/12/2026 · S01–S03 · Phân cảnh linh hoạt

Video Studio → Kịch bản → Phân cảnh linh hoạt. Dán lời kể, chọn Chia nhanh trên máy hoặc Phân cảnh bằng AI, kiểm tra và Lưu phân cảnh trước khi tải lại. Nếu AI dừng, lưu phần đã chia và chọn Tiếp tục phân cảnh bằng AI khi mở lại. Có thể tải timeline JSON. Web và API local đã cập nhật.

Đề xuất S04 tiếp theo. Lưu hồ sơ nhân vật, bối cảnh và phong cách theo series để giữ nhất quán qua nhiều tập. Hàng đợi Flow, đồng bộ giọng đọc và xuất MP4 cho timeline dài còn chờ triển khai.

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

Trên máy Windows đã chuẩn bị, `scripts/start-local-https.ps1` gọi `scripts/start-gflow.ps1` khi có venv riêng trong `%LOCALAPPDATA%\NextSocial-Flow-Check`. Yêu cầu thư mục có ACL riêng, gflow-cli 0.124.0 và hồ sơ ns-check đăng nhập sẵn. Không tự cài CLI hoặc sao chép phiên Google. Dùng https://localhost:44409, tải lại Studio sau khi dịch vụ sẵn sàng. Nếu tiến trình đã chạy, lệnh khởi động không nạp lại mã mới.

Ảnh chạy tuần tự theo cảnh, chỉ gửi khi đọc được giá 0 và x1. Duyệt bộ ảnh trước khi gửi từng clip. Video mặc định 0, có thể chọn trần 10, 20 hoặc 50 credit và xác nhận từng lần. Dừng hàng đợi không thu hồi yêu cầu Google đã nhận. Kiểm tra Flow trước khi thử lại.

## 28/12 ? Th? t?o ?nh th?t b?ng gflow-cli

Th? th?t ??ng m?t ?nh b?ng gflow-cli 0.124.0 tr?n Windows, Chrome hi?n th?, ui_automation, h? s? Google ri?ng trong LocalAppData. ?? th?m ki?m tra gi? ngay tr??c b??c g?i trong tr?nh ch?y th? ri?ng do MAX_CREDITS l? tr?n video. Ch? cho ph?p x1 v? b?o gi? 0, ch?n l?n g?i th? hai. T?i kho?n ?? ??ng nh?p ? h? s? th?, kh?ng ??a phi?n v?o repository. Kh?ng d?ng venv c? trong workspace.

Y?u c?u Nano Banana 3 ?p 2K d?ng tr??c khi g?i v? kh?ng t?m th?y b? ch?n ?? ph?n gi?i. B? t?y ch?n ??, CLI t? g?i, ch? v? t?i PNG 756 ? 1344, ??ng 9:16. B?n sao .local/flow-trial/gflow-nano3-one.png c? SHA-256 kh?p v? ?? xem tr?c ti?p. C? d?u sao ? g?c d??i. Kh?ng ki?m to?n s? d? sau l??t th?.

Ngo?i tuy?n ch?y python infra/flow-trial/verify_six.py tr?n Docker nextsocial-flow:trial, c?n 6 fixture .local/flow-trial/scene-01.png ??n scene-06.png. ??t 6 kh?a ?nh ?a d?ng, 6 kh?a video theo hash ?nh m?u v? l?i ch?a ??ng nh?p kh?ng t? th? l?i. ?? ki?m tra ri?ng kh?a video Veo Lite v?i PNG th?t. Ch?a t?o video, ch?a ch?y 6 ?nh th?t b?ng CLI, ch?a t?ch h?p Studio hay x?c nh?n ch? ?? kh?ng c?a s?. Gi? extension cho ??n khi ki?m ch?ng ?? lu?ng.

## 28/12 · Nhận ảnh thật và hỗ trợ gửi trên Windows 1.8.3

Giữ Studio đang mở cho đến khi lưu bản dựng. Lưu chỉ dẫn không lưu bộ ảnh. Lần chạy mới cần tải lại tiện ích 1.8.3 và Studio. Ghim N, cho phép tiện ích trên flow.google.com. Trên Windows, chạy `powershell.exe -File .\tools\flow-bridge\flow-windows.ps1` từ gốc dự án trước khi chọn Tạo … ảnh bằng credit Flow. Giữ tab dự án Google Flow tiếng Việt ở phía trước. Công cụ đọc điều khiển Chrome qua Windows UI Automation, chọn Gửi qua Windows rồi bấm Bắt đầu tạo khi tiện ích xác nhận điều kiện, tối đa một lần mỗi cảnh trong cùng lượt và cùng dự án. Không chạy hai bản song song. Ctrl+C thoát công cụ, Dừng tạo ảnh trong Studio dừng hàng đợi. Nếu không thấy quyền hoặc tín hiệu, kiểm tra Flow trước khi thao tác thêm. Không tự mua credit.

Thử trên Chrome thật với tiện ích 1.8.2. Studio đã có ảnh 1 nên chạy một lần cho 5 cảnh còn thiếu, giữ nguyên ảnh đầu. Cấp quyền chạy tiện ích cho tab Flow. Lệnh click trong tiện ích không tạo tác vụ ở cả 5 cảnh. Sau khi xác nhận prompt chưa được xử lý, đã dùng Windows UI Automation Invoke cho từng cảnh 2–6. Flow bắt đầu tạo, tiện ích nhận từng ảnh và chuyển cảnh, Studio hiện đủ 6 ảnh. Chưa lưu bản dựng, không tạo video. Chưa kiểm chứng một lượt 6 ảnh mới tự động từ đầu hoặc số credit thực trừ. Bản 1.8.3 đạt Biome, flow-extension.mjs với trang thử (tín hiệu xác nhận, tách thao tác Windows khỏi click tự động) và flow-windows.ps1 -CheckOnly. Chưa thử cả công cụ mới và tiện ích mới cùng nhau trên tài khoản thật.

## 28/12 · Google Flow 1.8.2 và prompt nhiều dòng

Tiện ích 1.8.2 giữ ranh giới dòng trong ProseMirror khi so khớp prompt, dừng khi nội dung khác thay vì mở lại cài đặt. Hỗ trợ ảnh có nhãn chung khi chỉ có một ảnh dọc mới và một mô tả mới khớp trong cùng danh sách Flow. Lưu bản dựng trước khi tải lại tiện ích và Studio. Thử trực tiếp qua Windows Accessibility trên Google Flow sau khi dừng tự điền. Prompt cảnh 1 khớp khi chuẩn hóa khoảng trắng. Đã gửi một lần, Hình ảnh x1, 2K, 9:16, giao diện báo 0 tín dụng. Tải PNG 1530 × 2720 và đối chiếu SHA-256 bản lưu local. Chưa gắn ảnh vào cảnh. Biome và flow-extension.mjs đạt trên Chromium với fixture nhiều dòng và ảnh có mô tả tách riêng, từ chối mô tả khác. Chưa kiểm chứng tiện ích mới tự gửi và nhận trên tài khoản thật.

## 28/12 · Flow 1.8.1 đọc bảng cài đặt ảnh

Lưu bản dựng, tải lại tiện ích 1.8.1 trong chrome://extensions và tải lại Studio. Khi dùng credit Flow, tiện ích thử mở cài đặt tối đa ba lần, cách nhau ít nhất 2,4 giây. Nếu quá ba lần, mở cài đặt cạnh Tác nhân Flow trong cùng tab để tiếp tục. Khi bảng đã hiện, kiểm tra dòng trạng thái trong Studio để biết lựa chọn còn thiếu. Không tự gửi lại lệnh tạo ảnh. Đã kiểm tra cấu trúc bảng cài đặt trên tab Flow còn mở qua Windows Accessibility. Tab tác vụ cũ đã đóng. Biome và flow-extension.mjs đạt trên Chromium với trang thử bỏ qua lần mở đầu, nhãn Hình ảnh có biểu tượng ẩn và x1 dùng aria-labelledby. Chưa kiểm chứng tiện ích trên lượt thật, không gửi prompt hoặc tiêu credit.

## 28/12 · Flow 1.8.0 từ trang chủ tiếng Việt

Lưu bản dựng trước khi tải lại tiện ích NextSocial · Google Flow 1.8.0 và trang Studio. Chọn Tạo … ảnh bằng credit Flow. Giữ tab do tiện ích mở ở phía trước. Bản này tìm Dự án mới, tắt Tác nhân Flow khi đang bật, mở bảng cài đặt, chọn Hình ảnh, x1 và 9:16, điền ProseMirror, kiểm tra nút Bắt đầu tạo và báo bước hiện tại về Studio. Không chuyển quyền này cho nút 0 credit hoặc video. Đã đọc nhãn và loại điều khiển thật qua Windows Accessibility trên Chrome, tạo một dự án trống và bật lại tác nhân sau kiểm tra. Không gửi prompt hoặc tiêu credit. Biome và flow-extension.mjs đạt với Chromium và trang thử tiếng Việt, cả khi bảng nổi ẩn vùng soạn, hồi quy chặn x4, video, không gửi lặp, dừng, trả ảnh. Chưa kiểm chứng tiện ích 1.8.0 gửi và nhận ảnh thật. Nếu kẹt, ghi nhận bước cuối trong Studio.

## 28/12 · Ảnh bằng credit Flow 1.7.0

Lưu bản dựng, tải lại NextSocial · Google Flow 1.7.0 ở chrome://extensions rồi tải lại Studio. Trong Ảnh và Flow, bấm Tạo … ảnh bằng credit Flow cho các cảnh còn thiếu hoặc Tạo lại ảnh cảnh … bằng credit Flow cho một cảnh. Mỗi lần bấm chỉ cấp quyền cho các cảnh đó, tối đa 6 ảnh, mỗi cảnh một lần gửi x1. Chi phí theo model trên Flow, không đặt trần số credit và không tự mua. Dừng tạo ảnh không thu hồi yêu cầu đã gửi. Video vẫn cần xác nhận. AI Gateway giữ FREE_ONLY.

Dùng lại tab Flow trong cùng lượt credit. Nếu trang chủ chỉ có mũi tên, mở dự án ngay trong tab đã ghép. Tiện ích tìm và chọn các tùy chọn Ảnh, x1, 9:16 nếu nhận diện được. Chỉ gửi khi xác nhận đủ ba lựa chọn, prompt khớp và một nút gửi hợp lệ. Không gửi lại sau reload. Chỉ tự lấy một ảnh dọc mới khớp prompt trong alt hoặc data-prompt, nếu không khớp dùng Lấy ảnh về Studio. Chưa thử trên tài khoản thật.

## 28/12 · Khôi phục tab Flow 1.6.0

Lưu bản dựng trước khi tải lại. Trong chrome://extensions, tải lại NextSocial · Google Flow từ tools/flow-bridge, kiểm tra phiên bản 1.6.0 và quyền trên flow.google.com, sau đó tải lại Studio. Gửi một cảnh mới. Nếu bảng chưa hiện sau 6 giây, bấm N ngay tại tab Flow đó. OK nghĩa là bảng đã hiện, ! báo không khởi động được, ? báo tab thiếu phiên hoặc đã hết hạn. Chưa thử trên tài khoản thật.

## 28/12 · Duyệt ảnh trước khi tạo video

Lưu nháp trước khi tải lại tiện ích NextSocial 1.6.0 và trang Studio. Vào Ảnh và Flow, chọn gửi các mô tả còn thiếu hoặc bật tự nhận một lượt khi duyệt kịch bản. Chọn ảnh để chỉnh khung, thay tệp hoặc tạo lại riêng cảnh đó. Đủ sáu ảnh thì chọn Dùng bộ ảnh này → Tạo video. Thao tác này chỉ chuyển bước. Gửi từng video riêng. Dữ liệu ảnh đang ở bản nháp trên trang, cần lưu bản dựng để giữ sau khi tải lại.

## 28/12 · Tự động nhận ảnh Google Flow

Lưu nháp, tải lại tiện ích NextSocial 1.4.0 trên chrome://extensions rồi tải lại Studio. Bật Cho phép một lượt khi duyệt 6 cảnh. Hoặc vào Ảnh và Flow để gửi các mô tả còn thiếu ảnh một lần. Không tự bấm tạo video. Cần kiểm tra giao diện Flow thực tế, đặc biệt tên nút tạo ảnh, chi phí và cách nhận diện kết quả. Không bật dịch vụ tính phí.

## 28/12 · OpenAI trong Video Studio

Mở Nhà cung cấp AI → OpenAI để xem phân công và điều kiện FREE_ONLY. Cả ba model GPT-5.4, mini, nano đã được phát hiện nhưng bị khóa. Tiếp tục dùng Gemini. Chưa cho phép trả phí, chưa gửi yêu cầu sinh nội dung thật.

## 28/12 · Chọn model tự động trong Video Studio

Mở Video Studio và chọn tác vụ. Không cần đặt model theo bài hay cảnh. Chọn Lưu chỉ dẫn của bài để giữ prompt và cấu hình Flow. Có thể kiểm tra hoặc tắt model trong AI Playground. Nếu hết hạn mức giữa lúc xác nhận và gửi, thử lại để Studio chọn lại. Bước tiếp theo là đánh giá chất lượng trên các bài đã được phép gửi.

## 28/12 · Đạo diễn AI trong Video Studio

Bài chưa dựng mở thẳng Đạo diễn AI với quyền biên tập. Bài có bản dựng mở bước cuối, chọn Kịch bản để quay lại. Mặc định dùng bài gốc khi chủ đề trùng tiêu đề. Mở mục bài gốc để bỏ gửi kèm, hoặc Chỉnh chi tiết để tự chọn trích đoạn, model, ý bắt buộc và nguồn riêng. Kiểm tra dữ liệu trước khi gửi. Sau khi nhận bản nháp, chọn từng dòng để xem hình và chuyển động, yêu cầu bổ sung ý thiếu, hoặc hoàn tác lần viết gần nhất trước khi lưu hay vào chỉnh chi tiết. Chỉ xác nhận nguồn chung nếu đã đối chiếu với bài gốc. Duyệt sẽ lưu phân cảnh và chuyển sang Ảnh và Flow. Bước này chưa tạo ảnh, xuất MP4 hoặc đăng bài. Tiếp theo cần đánh giá chất lượng đầu ra bằng bài thật khi được phép và thu gọn bước chọn tài nguyên.

## 28/12 · Rút gọn Studio và đối chiếu nội dung

Vào Video Studio, chọn bài và **Tạo video 60 giây**. Bản đã dựng mở ở Dựng video. Chọn Kịch bản để sửa. Nhập Ý cần có, mỗi dòng một ý, hoặc để AI đề xuất. Có thể chọn trích đoạn bài gốc khi lên ý tưởng và viết cảnh. Kiểm tra trích đoạn trong hộp thoại trước khi gửi. Mở từng dòng để sửa, gắn lại câu đối chiếu rồi lưu phân cảnh. Cảnh đã duyệt và khóa được giữ khi viết lại. Chuyển sang dựng mở Ảnh và Flow. Tiếp theo cần đánh giá chất lượng trên các bài thực tế sau khi được phép gửi API.

## 28/12 · Prompt Video Studio v2

Trong Video Studio mở Bảng phân cảnh, nhập chủ đề và bấm **Đề xuất 5 hướng kể**. Kiểm tra dữ liệu và prompt trong hộp thoại. Có thể bỏ qua bước này và bấm **Viết phân cảnh**. Hướng kể tự nhập được giữ đến khi chọn phương án khác. Xem quy chuẩn hình ảnh, gợi ý đăng bài và nguồn cần kiểm chứng. Bước tiếp theo là kiểm định chất lượng bằng Gemini với chủ đề Mandela. Chỉ gửi khi người dùng xác nhận. Chưa có tra cứu nguồn tự động.

## 28/12 · Studio và Playground chỉ dùng API

Studio dùng STUDIO_API_ENABLED trong compose.ai.yaml. Gateway yêu cầu model API nằm trong danh sách cho phép, FREE_ONLY, hạn mức và xác nhận trước khi gửi. Không có đường gọi suy luận local. Các dịch vụ cũ thuộc profile legacy-local, đã dừng. Giữ file model và lịch sử để tránh mất dữ liệu. Các mục mô tả chạy Qwen, LCM hoặc Piper bên dưới chỉ còn giá trị lịch sử.

Ưu tiên Gemini 3.5 Flash Lite khi chưa chọn API. Giữ các lựa chọn API đã lưu. Nếu khóa hết thời hạn kiểm tra 24 giờ, vào Nhà cung cấp AI để kiểm tra lại. Khi thiếu API ảnh, dùng Google Flow hoặc tải ảnh. Giọng đọc dùng tệp. Kiểm tra chất lượng phân cảnh bằng mẫu Mandela trên API đã chọn, không so sánh model local.

## 28/12 · Phân cảnh trong Video Studio

Mở bài → Sáng tạo với AI và Google Flow → Bảng phân cảnh. Nhập chủ đề, chọn model và chỉ dẫn, đề xuất hướng kể, chọn hoặc viết hướng riêng rồi viết cảnh. Để có mốc so sánh, chọn **Thử mẫu Hiệu ứng Mandela** rồi **Nạp 6 cảnh biên soạn sẵn**. Lưu trước khi thử nhánh khác. Khôi phục tạo phiên bản mới. Duyệt, lưu và chuyển sang dựng để dùng các công cụ ảnh, giọng và Flow hiện có. Lưu prompt và bản dựng riêng. Cần đánh giá mẫu cũ và mới cùng chủ đề, đo tỷ lệ giữ cảnh, độ đúng hình, thời gian, token và lỗi crop trước khi thay luồng nhanh. Chưa có renderer thời lượng tự do.

AI-15 đã thêm bước tạo ảnh từ chữ tại mục 4 trong Studio. Thử nhận ảnh thật và gắn làm khung đầu trong cùng cảnh. Đối chiếu độ nhất quán chủ thể và sự khác nhau của 6 góc máy.

Cần tải lại tiện ích NextSocial · Google Flow 1.3.0 trong Chrome rồi mở phiên mới từ Studio sau khi lưu. Xem [hướng dẫn và trạng thái OK](../VIDEO_ENGINE.md). Chưa thử với tài khoản Google thật.

## AI-14 · Nối Studio với Google Flow

[Hướng dẫn cài tiện ích và dùng theo cảnh](../VIDEO_ENGINE.md). Tiếp theo thử một ảnh có quyền sử dụng với tài khoản Flow do chủ dự án điều khiển. Xác minh thao tác thả ảnh, nhập prompt và lấy clip thực tế. Nếu website chặn, dùng ảnh tải xuống, sao chép prompt và chọn MP4. Không lấy cookie hoặc tự bấm Generate. Giữ FREE_ONLY.

## AI-11 và AI-13 · Gemini Free Tier

Trong Playground chọn riêng Gemini 3.1 Flash Lite cho kịch bản, thử 3.5 Flash Lite cho prompt và đối chiếu với 3.6 Flash. Giữ mặc định local. Sau 24 giờ tính từ khi kiểm tra provider, hoặc sau khi đổi revision, tuyến cloud đóng lại. Xác minh project còn Free Tier và kiểm tra lại phiên bản theo [AI Gateway](../AI_GATEWAY.md) trước khi cập nhật danh sách cho phép. Không chép vault.env vào repo. Chưa tự gia hạn, không mở ảnh cloud, GPT, Claude. Theo dõi HTTP 503 và timeout. Không tự thử lại trên tài khoản người dùng.

## AI-09 đến AI-13 · Thử model (trước khi mở Gemini)

Vào **Nội dung → AI Playground**. Đã có khóa của ba provider trong workspace local, chưa có tuyến cloud được phép. Xem [điều kiện mở khóa](../AI_GATEWAY.md). Chưa thử tạo nội dung qua tài khoản thật. Không đổi khóa hoặc tự thêm STUDIO_VERIFIED_FREE. Tiếp theo kiểm tra bảo toàn địa danh và mô tả hình dáng vật thể khi viết prompt, so sánh với prompt tiếng Anh đã duyệt. Chỉ thử cloud sau khi người dùng cho phép và có bằng chứng chặn chi phí ở nhà cung cấp.

## AI-08 · Nhà cung cấp AI

Đã cập nhật local. Owner/Admin mở **Nhà cung cấp AI**. Xem [cấu hình và giới hạn](../AI_GATEWAY.md). Tại thời điểm bàn giao AI-08 đã có kho khóa, chưa nạp khóa thật, chưa mở tuyến cloud. Không chia sẻ vault.env, không thay khóa chủ khi DB còn bản mã. Kiểm tra kết nối do người dùng chủ động xác nhận, không đưa khóa vào chat. Studio có nút lưu riêng model và prompt theo bài. Bước tiếp theo là kiểm chứng nhà cung cấp được chọn với tài khoản được phép và bảo đảm hạn mức chi bằng 0 trước khi bật tạo nội dung.

## AI-07 · Chọn model theo tác vụ

Vào **Nội dung và lịch → Studio → Sáng tạo với AI local**. Xem [cách chọn model](../AI_GATEWAY.md). Khi nâng cấp từ bản cũ, chạy `python scripts/ai-models.py` để tải bổ sung Qwen3 0.6B trước khi bật compose.ai.yaml. Lưu cấu hình bài và bản dựng riêng trước khi tải lại.

## A04 · MP4 từng cảnh đã bật trên local

Vào https://localhost:44409/workspaces → Nội dung và lịch → Studio. Xem [hướng dẫn](../VIDEO_ENGINE.md). Dùng ảnh làm tài nguyên gốc và nhập clip từ máy. Chưa đăng nhập Google qua CLI hoặc gọi model video. Bước tiếp theo đề xuất thử một tệp Flow do người dùng cung cấp, đo thời gian và bộ nhớ với cả sáu clip, sau đó đánh giá tách tải clip theo cảnh khỏi FilmView. Không tự dùng credits.

## Thử Google Flow ngoại tuyến

Mở `.local/flow-trial/index.html` để xem bản mẫu, không cần khởi động dịch vụ. Xem [sơ đồ cách ly và lệnh thử](../../reports/GFLOW-SECURITY.md). Không có phiên Google trong bản thử. Studio đã hỗ trợ nhập clip MP4 thủ công.

## Kiểm tra trước khi thử Flow

Đọc [báo cáo gflow-cli](../../reports/GFLOW-SECURITY.md) trước khi thử tài khoản. Môi trường hiện tại có quyền ghi rộng. Chưa xác minh an toàn khi chạy với phiên Google thật.

Codex phụ trách toàn bộ dự án. Hướng dẫn vận hành nằm ở [AGENTS.md](../../AGENTS.md), cấu trúc code nằm ở [bản đồ source](../engineering/ARCHITECTURE.md). Các bàn giao của Dev 1 và Dev 2 lưu bằng chứng lịch sử.

## Yêu cầu sau AI local · 28/12/2026

Khi làm màn hình AI, ưu tiên [đổi model theo tác vụ](../AI_GATEWAY.md) và giữ khả năng [tạo clip riêng cho từng cảnh](../VIDEO_ENGINE.md). Đã có chọn model local và nhập MP4. Chỉ nối dịch vụ video khi có quyền và ngân sách. Chưa cho phép gọi dịch vụ tính phí.

## Sau AI local · 28/12/2026

Dùng https://localhost:44409/workspaces và [hướng dẫn Studio AI](../AI_GATEWAY.md). Đã bật `.local/ai/enabled` để launcher HTTPS nạp `compose.ai.yaml`. Không chạy hai bộ model đồng thời trên máy này. Bản ghi [kiểm thử](PROGRESS.md) phân biệt mẫu đã biên tập với nháp do Qwen tạo. Kiểm tra chất lượng với chủ đề thực tế trước khi dùng hàng loạt. A05 vẫn chưa triển khai. Nếu cần kết nối lại TikTok, kiểm tra tunnel tạm và callback mới trước khi thử đăng nhập. Không gọi nền tảng thật nếu chưa có quyền.

## Sau A04 ngày 25/12/2026

Đã triển khai [Studio 60 giây](../VIDEO_ENGINE.md) trên https://localhost:44409/workspaces. Vào **Nội dung và lịch** tạo một nội dung trước khi chọn **Tạo video 60 giây trong Studio**. Dữ liệu bài kiểm thử và mẫu MP4 để riêng khỏi workspace người dùng. [Tiến độ](PROGRESS.md) ghi T05–T06, migration và bản sao trước nâng cấp. Xem [kiểm thử](../engineering/TESTING.md) để chạy lại.

Bước đề xuất tiếp theo là **A05**, chuẩn bị tệp trước 7 ngày và chỉ bù phần thiếu. Bắt đầu từ [scheduler](../../apps/worker/src/jobs/scheduler.ts). Hiện cả truy vấn nhận việc và kiểm tra lại quyền đều căn giờ đến hạn. Cần giữ điều kiện phiên bản, quyền, lease và tạm dừng, tính dung lượng cả clip lẫn MP4, tránh lặp bản dựng nhiều đích. Kiểm thử bằng DB riêng. Chưa thực hiện A05, chưa cho phép đăng thật. Khi dựng lại API giữ nguyên callback TikTok Web tạm.

## Sau A01–A03 ngày 25/12/2026

Ba hồ sơ đã lưu. Owner/Admin mở Kênh đa nền tảng → Quản lý liên kết → Đồng bộ hồ sơ để kiểm tra từng tài khoản theo [hướng dẫn](../engineering/CHANNEL_LINKS.md). Chỉ thao tác đồng bộ mới đọc API bên ngoài. Không tự ngắt liên kết người dùng. Hồ sơ đã xác minh không đảm bảo quyền đăng. Xem [bảng chung](TASKS.md) để đối chiếu trạng thái các phần việc. Giữ callback TikTok Web tạm khi cập nhật API.

## Ghi nhận trước A01–A03 ngày 25/12/2026

Xem [bảng công việc chung](TASKS.md) và [bằng chứng](../../reports/REVIEW-2026-12-25.md). Đề xuất bắt đầu A01. Đọc trạng thái OAuth theo workspace, provider và externalId. Giữ trạng thái tạm dừng, dữ liệu mô phỏng và quyền đăng riêng biệt. Kiểm tra trên DB thử trước khi cập nhật giao diện. Chưa được phép đăng thật.

Dùng https://localhost:44409/workspaces cho OAuth. Khi cần dựng lại API, kiểm tra URI TikTok Web của phiên tạm trước khi chạy launcher. Các mục sau ghi lại từng đợt, gồm cả hướng dẫn cũ.

## Cụm local

- Compose project `ns-p1-takeover` dùng file `.local/p1-takeover/.env`.
- Web ở http://localhost:33009/workspaces. Dùng Owner local đã cấp và chọn NextSocial Local.
- [Tiến độ](PROGRESS.md) ghi kết quả Phase 1 và CRUD Phase 2. Khi chạy test có ghi dữ liệu, dùng dữ liệu thử cô lập.

## Hành trình hai đợt MVP

Đợt 1 đã chạy local. Chọn workspace → Nội dung và lịch, chọn kênh phụ trách, tạo nội dung, duyệt rồi đặt lịch theo phút cho các kênh đích. Sửa nội dung tạo phiên bản mới. Duyệt và đặt lại cùng giờ để cập nhật lịch cho từng kênh.

Đợt 2 đã có luồng xuất thủ công. Tại Lịch đa kênh, mở một lịch chờ xử lý → Xuất video và caption → Dựng video. Tải cả hai tệp trong phiên đăng nhập hiện tại. Để sửa một cảnh, sửa đoạn tương ứng trong bản nội dung, duyệt phiên bản mới rồi đặt lại lịch. Dùng database thử riêng ns_video_test để chạy tests/integration/video-browser.mjs. Mẫu tiếng Việt đã được thử trên DB riêng.

## Quản trị và chiến dịch

Từ Workspace chọn Tổng quan. Dùng Danh mục để nhập thương hiệu, nhóm và kênh. Tại Chiến dịch, chọn 1–90 ngày, giờ Việt Nam và các kênh. Dán mỗi bài một dòng hoặc tạo khung. Xem trước, sửa nội dung, lưu, duyệt toàn bộ rồi lên lịch. Lịch phân phối xem theo ngày, tuần, tháng hoặc toàn bộ. Truy cập Nội dung và lịch để xuất video.

## Giao diện v2.1

Chọn Tổng quan trong workspace để vào giao diện quản trị. Ctrl+K tìm màn hình, tên kênh và tiêu đề bài. Sơ đồ kênh nhóm theo thương hiệu. Chờ duyệt dẫn tới bản thảo. Video Studio cho chọn cảnh và xuất bản dựng của lịch đã duyệt. Copilot hiện tổng hợp số việc cần xử lý từ API nội bộ. Biểu đồ dùng số lịch đã lập trong 7, 14 hoặc 30 ngày tới theo giờ Việt Nam.

## NS-05 · Trung tâm đăng bài

Mở Trung tâm đăng bài trong workspace. Lọc theo kênh và các nhóm Đến hạn, Sắp tới, Cần xử lý, Đã xác nhận. Mở một dòng để đổi giờ Việt Nam, ghi lỗi hoặc xác nhận sau khi đăng thủ công. Thao tác đổi giờ lưu mốc ban đầu để chiến dịch chạy lại vẫn dùng lịch đã sửa. Xác nhận thủ công khóa lịch và lưu membership của người xác nhận. Mốc đến hạn được tính lại sau mỗi 15 giây khi trang đang mở.

## NS-05 · Chuẩn bị tệp khi đến hạn

Lịch mới đã duyệt tự bật chuẩn bị tệp. Với lịch cũ chưa có người đặt, mở dòng tương ứng và chọn **Bật chuẩn bị tệp**. Worker quét mỗi 5 giây khi rảnh. Trung tâm đăng bài tự tải lại dữ liệu sau 8 giây khi còn lịch chờ hoặc đang dựng. Khi thấy **Tệp sẵn sàng**, mở lịch và tải MP4 cùng caption trước khi xác nhận thủ công. Vào **Cần xử lý** để xem nguyên nhân và thử lại sau khi sửa quyền. Lịch tạm dừng chờ kênh hoạt động lại.

## Video Studio · Thư viện video

Mở Video Studio, cuộn tới Thư viện video và chọn Làm mới thư viện sau khi worker dựng xong. Tìm theo tên bài hoặc kênh, mở một dòng để tải MP4 và caption theo kênh. Owner và Admin xem toàn bộ dung lượng MP4 theo lịch và lọc Chỉ lưu trữ để kiểm tra các bản không còn lịch cho phép tải. Manager và Creator chỉ thấy bản được phép tải. Không tính bản xuất tạm trong Redis.

## Chiến dịch · Điều phối dựng video

Chọn Chiến dịch → Tiến độ theo lịch. Thống kê tính theo lượt trên các kênh đích của chiến dịch. Thanh tiến độ cộng tệp sẵn sàng và lượt đã xác nhận thủ công. Chọn kênh để lọc số liệu, mở Cần xử lý và chọn Thử lại lỗi dựng. Chỉ các lỗi quyền và lỗi dựng đủ điều kiện mới được đưa lại vào hàng đợi. Lỗi độ dài cần sửa nội dung, lỗi đăng thủ công xử lý ở Trung tâm đăng bài.

Tạm dừng và tiếp tục áp dụng cho việc tự dựng của tất cả bài thuộc chiến dịch, kể cả lịch đặt thêm cho bài đó. Bộ lọc kênh không thu hẹp phạm vi tạm dừng. Tệp sẵn có vẫn tải được theo quyền. Có thể sửa nội dung và đặt lịch trong khi tạm dừng. Sau khi tiếp tục, worker nhận cả lịch quá hạn.

## Vận hành workspace

Tổng quan dẫn tới Vận hành qua số lượt có lỗi. Mở Vận hành để xem các lịch có lỗi dựng, lỗi thủ công hoặc cần duyệt lại trong phạm vi kênh được cấp. Trung tâm đăng bài có bộ lọc Tạm dừng dựng. Lịch có lỗi ưu tiên nằm trong Cần xử lý. Việc tạm dừng tự động không khóa thao tác thủ công.

Owner và Admin chọn thành viên đang có rồi cấp hoặc thu hồi quyền từng kênh. Quyền quản trị Owner và Admin không chỉnh được từ màn hình này. Tìm nhật ký bằng email, đối tượng hoặc mã hành động như access.grant, access.revoke, campaign.pause. Bấm Làm mới quản trị để đọc sự kiện mới từ người khác. Kiểm tra từng nền tảng ở Cấu hình kết nối local, chỉnh dữ liệu tại Danh mục. Quyền channels:read và videos:publish là tên nội bộ của mô phỏng.

## Thành viên và nhật ký

Owner hoặc Admin mở Vận hành → Mời thành viên, nhập email và chọn MANAGER, CREATOR, REVIEWER hoặc ANALYST. Tạo mã mời, sao chép và chuyển riêng cho người được mời. Mã dùng một lần, có hiệu lực 24 giờ. Nếu mất mã thì hủy và tạo lại. Lời mời local không xác minh quyền sở hữu hộp thư. Không dùng luồng này để mở đăng ký công khai.

Người nhận mở trang Workspace khi chưa đăng nhập → Nhận lời mời workspace, nhập đúng địa chỉ, mã và mật khẩu. Tài khoản mới cần ít nhất 12 ký tự. Tài khoản cũ dùng mật khẩu đang có. Sau khi tham gia, đăng nhập như bình thường. Quản trị viên bấm Làm mới quản trị, chọn thành viên và cấp từng kênh. Đổi vai trò giữ nguyên các kênh đã cấp. Trang trước và Trang sau duyệt nhật ký theo thứ tự mới nhất. Tìm kiếm áp dụng trong trang hiện tại.

## Chuẩn bị OAuth

Owner và Admin mở Vận hành → Chuẩn bị OAuth. Mỗi nền tảng hiển thị trạng thái Client ID hoặc Client Key, Client Secret, định dạng callback và quyền dự kiến. API chỉ trả trạng thái cấu hình. Khai báo biến OAUTH_FACEBOOK_*, OAUTH_YOUTUBE_* và OAUTH_TIKTOK_* trong file env riêng của cụm theo .env.example. Giữ thông tin xác thực ngoài source control. Callback HTTPS được chấp nhận ở bước kiểm tra định dạng. Google còn chấp nhận HTTP trên địa chỉ loopback để thử local.

Tại Vận hành → Chuẩn bị OAuth → Facebook OAuth, chọn Kiểm tra callback local. API bắt đầu yêu cầu theo workspace, đặt cookie HttpOnly SameSite=Lax riêng cho đường callback và lưu state có thời hạn 600 giây trong Redis. Phép thử gửi phản hồi từ chối về API local. Khi nhận code, API hiện trả CODE_RECEIVED và kết thúc yêu cầu. Mã này chỉ biểu thị đã nhận phản hồi hợp lệ về state và phiên, không xác minh code tại Meta.

## Liên kết Facebook Page

Trên máy Windows hiện tại, dùng Bat-Facebook-Local.cmd tại gốc dự án để bật HTTPS local. Đăng ký https://localhost:44409/api/v1/oauth/facebook/callback trên Meta. Tệp dùng chứng chỉ localhost 90 ngày, hỏi trước khi thêm vào kho tin cậy của người dùng Windows và nhận App Secret qua ô nhập ẩn. Cấu hình Facebook lưu ở .local/https/facebook.env có giới hạn quyền thư mục, nạp sau .local/p1-takeover/.env. Giữ riêng tệp này và localhost.key. Dùng https://localhost:44409/workspaces sau khi bật. Để quay về HTTP chạy docker compose --env-file .local/p1-takeover/.env -f compose.yaml -f compose.local-https.yaml -p ns-p1-takeover stop https rồi docker compose --env-file .local/p1-takeover/.env -p ns-p1-takeover up -d --wait. Có thể gỡ chứng chỉ theo dấu vân tay trong certmgr.msc.

### Cấu hình thủ công

Để kiểm thử thật, tạo ứng dụng trên [Meta for Developers](https://developers.facebook.com/apps/), cấu hình Facebook Login và đăng ký chính xác địa chỉ HTTPS của API có đường dẫn /api/v1/oauth/facebook/callback. Trình duyệt phải truy cập API qua cùng hostname HTTPS khi bắt đầu và nhận callback để gửi được cookie. Cấu hình web và API cùng site để cookie phiên SameSite=Strict hoạt động. Giữ URL và query callback ngoài access log của proxy.

Cấu hình riêng tại .local/p1-takeover/.env theo .env.example. OAUTH_FACEBOOK_CLIENT_ID là App ID, OAUTH_FACEBOOK_CLIENT_SECRET là App Secret, OAUTH_FACEBOOK_REDIRECT_URI là địa chỉ đã đăng ký. Tạo OAUTH_FACEBOOK_TOKEN_KEY bằng 32 byte ngẫu nhiên mã hóa hex và sao lưu khóa riêng trước khi lưu liên kết. Chỉ bật OAUTH_FACEBOOK_ENABLED=true khi được phép thử với tài khoản xác định. Áp dụng cấu hình bằng docker compose --env-file .local/p1-takeover/.env -p ns-p1-takeover up -d --wait.

Owner/Admin chọn Vận hành → Facebook Page → Kết nối Facebook, cấp quyền rồi chọn một Page trong 10 phút. Có thể chạy lại để cập nhật liên kết. Mỗi lần chỉ chọn một Page. Kênh cùng mã ngoài được giữ nguyên. Liên kết lưu tại FacebookPage, độc lập với thông tin mô phỏng trong Danh mục. Nếu Page bị thu hồi quyền bên Meta, trạng thái đã lưu chưa phản ánh thay đổi này. Bước tiếp là kiểm chứng bằng Page được chỉ định và bổ sung quản lý vòng đời token. Chưa áp dụng chính sách xóa tự động. Tích hợp OAuth và kiểm chứng đăng thật cần quyền của chủ dự án. Chạy hồi quy với tests/integration/campaign-browser.mjs trên DB ns_video_test.

## Liên kết YouTube và TikTok

Chủ hệ thống cấu hình ứng dụng một lần trên API. Dùng nhóm biến OAUTH_YOUTUBE_* và OAUTH_TIKTOK_* trong file env riêng theo .env.example. CLIENT_ID là Google Client ID hoặc TikTok Client Key. CLIENT_SECRET là bí mật của ứng dụng. TOKEN_KEY là khóa ngẫu nhiên 32 byte hex riêng từng nền tảng, cần sao lưu để đọc các liên kết đã lưu. ENABLED mặc định false. Chỉ bật khi được phép kết nối.

Đăng ký REDIRECT_URI trùng chính xác với nguồn API mà trình duyệt truy cập, nối với đường dẫn bên dưới. Dùng HTTPS cho TikTok. Với YouTube có thể dùng HTTP trên localhost để thử khi có quyền.

- YouTube dùng /api/v1/integrations/youtube/callback và yêu cầu youtube.readonly cùng youtube.upload. Bật YouTube Data API v3 trong dự án Google.
- TikTok dùng /api/v1/integrations/tiktok/callback và yêu cầu user.info.basic cùng video.publish.

Owner hoặc Admin vào Vận hành, chọn nền tảng, cấp quyền rồi chọn một kênh trong 10 phút. Nếu phiên chọn hết hạn, bắt đầu lại. Đã lưu liên kết chỉ xác nhận lưu dữ liệu. Bước tiếp theo là kiểm tra hiệu lực, gia hạn và ngắt liên kết. Cần kiểm chứng với tài khoản được chỉ định trước khi bật nghiệp vụ đăng thật.


## Giao diện liên kết · 25/12/2026

Đã cập nhật web local. Vào Vận hành → Facebook Page, cấp quyền rồi chọn Liên kết Page. Lần kiểm tra cuối có 0 Page trong PostgreSQL local. Cần xác nhận với chủ dự án sau khi chọn Page và tải lại. Nhãn đã lưu không xác nhận hiệu lực token hoặc khả năng đăng bài. Không gọi Meta trong lần chỉnh UI.


## Facebook Page · 25/12/2026

Cần người quản lý Page kết nối lại từ Vận hành để lấy dữ liệu mới. Phiên cũ không lưu lý do lọc. Chưa xác nhận được nguyên nhân thực tế hay thử đăng bài.


## YouTube và TikTok local · 25/12/2026

Dùng Bat-YouTube-TikTok-Local.cmd sau khi cấu hình HTTPS Facebook. Nhập Google Client ID và TikTok Client Key cùng secret tại máy. Enter ở trường ID để giữ nguyên. Hai launcher dùng chung scripts/start-local-https.ps1. File .local/https/{youtube,tiktok}.env chứa secret dạng rõ và khóa mã hóa, cần giữ riêng và không xóa. Đặt ENABLED tương ứng thành false rồi chạy lại launcher và bỏ qua ID nếu cần tắt. Bản HTTPS chỉ xin youtube.readonly và user.info.basic. Cần người dùng thử liên kết qua Vận hành.


## TikTok PKCE · 25/12/2026

Mở phiên Kết nối TikTok mới để kiểm tra với tài khoản thử. Chưa xác nhận đăng nhập TikTok thật. Khi cập nhật API local phải nạp cả youtube.env và tiktok.env như scripts/start-local-https.ps1.


## TikTok Web · 25/12/2026

TikTok Web chạy tạm qua ns-tiktok-tunnel và ns-tiktok-return. Xem URI bằng printenv OAUTH_TIKTOK_REDIRECT_URI trong container api. Biến chỉ ghi đè khi dựng API, không đổi file .env. Không chạy lại launcher trong lúc thử. Dùng Tat-TikTok-Tunnel.cmd để dừng và khôi phục callback local, gỡ URI tạm trong Login Kit. URL thay đổi khi tạo tunnel mới. Cloudflare xử lý code và state, không dùng cho production.


## Chẩn đoán TikTok · 25/12/2026

Chưa biết nguyên nhân phiên TikTok failed cũ. Cần bắt đầu lại từ Kết nối TikTok và đọc thông báo mới. Không gửi URL chứa mã hoặc secret. Chưa xác nhận tài khoản thật.
