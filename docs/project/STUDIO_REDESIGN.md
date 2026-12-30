# Kế hoạch thiết kế lại Video Studio

Đề xuất để chủ dự án xem xét. Chưa thay đổi runtime, dữ liệu, quyền gọi dịch vụ hoặc lịch đăng. Phạm vi đầu tiên là video dọc tiếng Việt khoảng 60 giây. Bản dựng cũ phải mở, sửa và xuất được.

## Quyết định đề xuất

Ưu tiên làm rõ câu chuyện và duyệt hình ở kích thước nhỏ trước khi tốn công làm clip. Dùng hai lượt viết chính, một lượt chọn ý và một lượt triển khai phương án đã chọn. Có thể gộp khi người dùng đã đưa kịch bản. Phần tra cứu cần nguồn và quyền riêng. Không tách mỗi vai trò sáng tạo thành một dịch vụ hoặc một lượt gọi AI.

Mỗi bước trả bản nháp có thể sửa. Người dùng giữ được phần tốt, khóa câu thoại hoặc ảnh và yêu cầu sửa đúng điểm yếu. Chỉ phần phụ thuộc thay đổi mới bị đánh dấu cần xem lại. Không tạo lại toàn bộ khi sửa một prompt.

## Bằng chứng từ source

| Điểm đang có | Hệ quả cần kiểm tra | Thay đổi |
|---|---|---|
| [Hợp đồng AI](../../packages/contracts/src/ai.ts) và [lệnh sinh](../../apps/api/src/modules/ai/local.ts) trả caption, sáu cặp lời thoại và prompt ảnh ngắn. Kiểm tra trùng chủ yếu dựa trên lời thoại. | Sáu câu khác nhau vẫn có thể cho sáu ảnh cùng ý. | Mỗi cảnh phải chỉ rõ người xem thấy gì mới, vai trò và chuyển động có lý do. |
| [Chỉ dẫn ảnh](../../apps/web/features/studio/flow/scene-direction.ts) gán sáu góc theo vị trí. Prompt gốc tối đa 135 ký tự. Flow có phần bổ sung dài hơn. | Góc máy mặc định có thể mâu thuẫn với mô tả, ví dụ vừa cận mắt vừa nhìn toàn cảnh từ trên cao. | Chọn góc theo vật thể và thông tin cần đọc. Chỉ giữ một chỉ dẫn góc máy sau khi hợp nhất. |
| [Ảnh local](../../infra/ai/media.py) dùng 320 × 512, 4 bước và seed ngẫu nhiên. API thêm phong cách minh họa cố định. [Studio](../../apps/web/features/studio/media/studio-media.ts) cắt giữa và chuẩn hóa 720 × 1280. | Chi tiết nhỏ dễ mất, hình có thể khác phong cách đã chọn. Phóng lớn không phục hồi chi tiết. | So sánh ảnh gốc với ảnh sau cắt. Giữ bản gốc, cho điều chỉnh điểm cắt, phân biệt ảnh xem thử và ảnh xuất. |
| [Film](../../packages/contracts/src/video.ts) cố định 6 × 10 giây. [Chuẩn hóa clip](../../apps/api/src/modules/planner/motion.ts) kéo dài bằng khung cuối, [worker](../../apps/worker/src/jobs/render-film.ts) áp một kiểu zoom cho ảnh tĩnh. | Clip 4 giây có thể đứng hình thêm 6 giây. Người xem thấy cảnh lặp dù ảnh khác. | Lập thời gian theo lời đọc và clip thật, chọn cắt hoặc đổi ảnh có chủ đích. |

Không thấy revision có chữ Mandela trong tiêu đề hoặc nội dung của workspace khi kiểm tra chỉ đọc. Chưa có bộ ảnh đã lưu để chấm trực tiếp. Các nhận xét chất lượng dưới đây là giả thuyết để thử, không phải kết quả đánh giá ảnh thật.

## Hành trình người dùng

1. **Ý tưởng**. Nhập chủ đề, chọn người xem, mục tiêu, thời lượng và phong cách nếu cần. Hiển thị giả định để sửa nhanh. AI đề xuất ba hướng khác nhau về cách kể, ghi câu mở đầu, điều người xem nhận được và chi phí hình dự kiến theo số ảnh, số clip. Chọn một hướng.
2. **Kịch bản**. Viết lời đọc liền mạch trước. Tách thông tin cần nguồn khỏi hư cấu minh họa. Mỗi khẳng định cần kiểm chứng có nguồn và đoạn hỗ trợ hoặc nhãn chưa xác minh. Không tự bịa nguồn. Đo lời đọc thử trước khi chốt thời lượng. Phân biệt đoạn kể với số lần cắt hình.
3. **Bảng phân cảnh**. Hiện đồng thời lời đọc, hình dự kiến, thời gian, mục đích, chuyển động và cách chuyển sang cảnh sau. Đánh dấu cảnh có thể dựng từ cùng tài nguyên bằng cắt cận, đồ họa, chữ hoặc ghép. Không bắt mọi cảnh dùng video sinh bởi AI.
4. **Duyệt hình**. Duyệt một khung hình chủ đạo. Thử thêm một cảnh khó và một cảnh có cùng nhân vật hoặc đạo cụ. So sánh cạnh nhau, thay riêng ảnh chưa đạt. Mỗi biến thể ghi rõ thay đổi, ví dụ đổi vị trí camera nhưng giữ áo, ánh sáng và đạo cụ. Không tự gọi Flow nhiều lần.
5. **Dựng nháp**. Phát ảnh tĩnh, lời đọc, phụ đề và nhịp cắt trước. Khi người dùng chọn cảnh cần chuyển động mới đưa sang Flow. Xem trước vùng an toàn 9:16. Sửa cảnh, duyệt bản dựng, xuất. Giữ cách ly quyền duyệt và đăng hiện có.

## Ví dụ nghiệm thu • Hiệu ứng Mandela

Ba hướng đề xuất là trò chơi tìm chi tiết, đối thoại giữa hai người nhớ khác nhau và câu chuyện tìm lại ảnh gốc. Chọn trò chơi để kiểm tra khả năng giữ chính xác một chi tiết. Đạo cụ là chiếc vali xanh có khóa đồng và một nhãn tròn màu vàng, trên bàn gỗ cạnh cửa sổ. Đây là tình huống hư cấu. Một người nhớ sai chưa đủ kết luận về ký ức tập thể. Phần giải thích cần nguồn trước khi xuất bản.

| Thời gian dự kiến | Lời dẫn hoặc mục đích | Hình và thao tác dựng |
|---|---|---|
| 0–3 giây | “Nhìn kỹ chiếc vali này nhé.” | Ảnh A toàn chiếc vali. Nhãn vàng nhìn rõ. Không nhấn mạnh màu bằng lời. |
| 3–7 | “Đừng tua lại. Bạn nhớ nhãn dán màu gì?” | Cắt sang bàn trống cùng ánh sáng. Để thời gian trả lời. |
| 7–12 | “Bạn chọn vàng hay đỏ?” | Hai mẫu màu do Studio vẽ, không sinh chữ bằng AI. |
| 12–18 | “Cùng xem lại khung hình đầu.” | Dùng lại đúng ảnh A. Cắt vào nhãn, hiện viền đánh dấu. |
| 18–26 | “Nếu bạn nhớ nhầm, vậy đã là hiệu ứng Mandela chưa?” | Từ một thẻ trả lời chuyển sang nhiều thẻ. Không hiển thị số liệu giả. |
| 26–36 | Phân biệt một ký ức cá nhân với một chi tiết sai được nhiều người cùng nhớ. | Minh họa bằng nhóm thẻ, có nhãn minh họa. Kiểm chứng định nghĩa trước khi thu. |
| 36–44 | Đưa ví dụ có nguồn đã duyệt. | Hình tư liệu có quyền sử dụng hoặc đồ họa tự dựng. Không có nguồn thì thay bằng câu hỏi giả định rõ ràng. |
| 44–53 | Đối chiếu điều được nhớ với bằng chứng. | Hai khung so sánh đồng tỷ lệ. Tên, ngày và nguồn do Studio chèn. |
| 53–60 | “Bạn từng nhớ giống người khác rồi cùng phát hiện mình sai ở chi tiết nào?” | Trở lại vali ở góc rộng, khép vòng câu chuyện. |

Đây là phác thảo nhịp, chưa phải lời thu hoàn chỉnh. Điều chỉnh sau khi đo giọng. Ví dụ khác nhau ở thông tin khán giả nhận được, không chỉ ở góc máy. Dùng lại hình khi cần đối chiếu là có chủ đích.

**Prompt thử khung A**

> Portrait 9:16, realistic editorial photograph. A worn teal hard-shell suitcase lies flat on an oak table, brass latches facing the camera. One plain yellow circular sticker sits near the upper right corner of the lid. Three-quarter view from slightly above. Soft morning light from a window on the left. Keep the entire suitcase and sticker sharp and unobstructed. Leave the lower fifth clear. No lettering, logos or other stickers.

Nếu model không giữ đúng nhãn, tạo vali trơn rồi gắn nhãn bằng lớp đồ họa của Studio. Không tạo lại ảnh riêng cho màn tiết lộ. Đối chiếu vùng nhãn ở ảnh mở và ảnh kết bằng cùng mã tài nguyên. Không đưa dữ liệu riêng tư vào prompt.

## Trình tự triển khai một người

### AI-16 • P0 • Đo bản cũ và thử kịch bản mới

- Lưu các đầu vào thử được phép sử dụng, model, phiên bản prompt, thời gian, token, số lần thử lại và hình đầu ra. Phân biệt lỗi kịch bản, prompt, model hình và lỗi khi cắt hoặc dựng. Nếu chưa có tài nguyên, ghi thiếu và không suy diễn.
- Thêm bản nháp storyboard riêng cho bài và workspace, chưa ghi đè Film. Tối thiểu gồm mã cảnh ổn định, mục đích, lời đọc, điều mới xuất hiện, nguồn nếu cần, tài nguyên dùng lại, góc máy, prompt ảnh, chuyển động, thời lượng dự kiến và trạng thái duyệt. Cập nhật contracts, OpenAPI, fixture, API, quyền và thử xung đột phiên bản.
- Màn hình đầu tiên hiển thị toàn bộ cảnh và nút sửa riêng, khóa, so sánh, khôi phục. Trước khi renderer mới sẵn sàng, cho xem bảng nhịp tự do. Chỉ xuất qua renderer cũ nếu thật sự tương thích 6 × 10 giây. Không âm thầm ép 9 cảnh thành 6.

### AI-17 • P0 • Hình ảnh và skill chỉnh được

- Tạo ba skill ban đầu cho định hướng, kịch bản và chỉ đạo hình ảnh. Trong giao diện, người có quyền chọn model, sửa chỉ dẫn, xem biến đầu vào, chạy thử, so sánh, lưu phiên bản và quay lại. Schema, quyền công cụ, quota và điều kiện gửi cloud do server quyết định. Chỉnh skill không thể tự cấp quyền.
- Ghi lại phiên bản skill và model của từng kết quả. Đổi một prompt không ảnh hưởng bản đã duyệt. Ví dụ sửa màu vali chỉ đánh dấu các cảnh dùng vali, giữ lời đọc. Sửa câu thoại đánh dấu giọng, phụ đề, timing và những cảnh lệch ý cần kiểm tra.
- Lưu tài nguyên gốc riêng, liên kết bằng mã và hash thay vì nhúng tất cả tệp lớn vào phản hồi. Bảng ảnh có phóng to, xem trước cắt dọc, so sánh bản A/B và khóa bản đạt. Hiển thị prompt cuối cùng thực sự gửi tới từng model. Không mặc định thêm minh họa nếu người dùng chọn ảnh tài liệu.
- Cho AI tham chiếu ảnh đã duyệt khi adapter hỗ trợ và người dùng cho phép. Nếu chỉ dùng văn bản thì ghi rõ không bảo đảm nhân vật đồng nhất. Trường hợp cần chính xác tuyệt đối thì dùng lại ảnh gốc hoặc lớp đồ họa.

### AI-18 • P1 • Thời lượng linh hoạt

- Thiết kế manifest phiên bản 2 theo thời gian thực, không nhân chỉ số cảnh với 10 giây. Tính mốc cắt theo khung hình và giọng đọc. Phụ đề có nhiều đoạn theo thời gian. Không cắt mất từ cuối câu.
- Thay đồng bộ contracts, kiểm tra API, vùng lưu clip, preview web, trộn tiếng, cache worker và kiểm tra ffprobe. Khóa cache gồm hash nguồn, điểm cắt, độ dài, crop, phụ đề, âm thanh và phiên bản renderer. Cho phép đọc song song v1/v2. Không đổi dữ liệu lịch sử.
- Clip ngắn được xử lý bằng cắt cảnh sớm, ảnh bổ sung hoặc đề xuất tạo lại. Chỉ giữ đứng khung cuối khi người dựng chọn. Kiểm thử dựng lại một cảnh, lịch cũ, quyền duyệt và phục hồi sau lỗi.

### AI-19 • P2 • Tự động hóa có điều kiện

Chỉ mở theo lô sau khi các mẫu đạt tiêu chí và xác định cách kiểm soát credit. Giữ thao tác duyệt Flow hiện có. Không tự chuyển sang model trả phí, dùng credit hay đăng bài. P3 gồm thư viện phong cách chia sẻ và tối ưu đa nền tảng sau khi chất lượng cốt lõi đạt.

## Cách quyết định có thay bản cũ hay không

Chạy cùng đề bài trên hai phiên bản với ba nhóm thử là Mandela, pha cà phê phin và giới thiệu một sản phẩm có ảnh tham chiếu. So sánh prompt cũ/mới trên cùng model, seed nếu hỗ trợ và cùng số lần tạo. Sau đó cố định prompt để so model. Đánh giá ảnh gốc, ảnh sau cắt và phim riêng. Không kết luận model tốt hơn chỉ từ một lần thử.

| Tiêu chí | Ngưỡng đề xuất cho bản thử |
|---|---|
| Kể chuyện | Người xem trả lời được câu hỏi mở đầu sau khi xem. Mỗi cảnh có vai trò riêng. |
| Khớp lời và hình | Duyệt từng cảnh. Không có hành động, địa danh, nhân vật hoặc chi tiết quan trọng sai. |
| Liên tục | Không đổi đạo cụ chủ chốt ngoài chủ ý. Ảnh hồi tưởng cần đối chiếu dùng chung nguồn. |
| Chất lượng thị giác | Chấm thang 1–5 cho bố cục, đúng ý, tính liên tục, đa dạng có mục đích và nhịp. Trung bình ít nhất 4, không mục nào dưới 3, bản mới phải tốt hơn bản cũ trên ít nhất 2/3 đề bài. |
| Chi phí sửa | Ghi số ảnh dùng được ngay lần đầu, số lượt tạo lại và thời gian sửa. So sánh với bản cũ trên cùng ngân sách. |
| Kỹ thuật | Không đứng hình ngoài chủ ý, không lời bị cắt. Tổng thời gian lệch tối đa một khung hình so với manifest. Bản cũ xuất được, không mất dữ liệu hoặc quyền duyệt. |

Lỗi nghiêm trọng về sự thật, quyền ảnh hoặc sai chủ thể chặn duyệt dù điểm trung bình cao. Các ngưỡng là đề xuất, chưa đo thực tế. Bước đầu chỉ triển khai bản nháp và bảng so sánh trên bài mẫu. Tạm hoãn tự động sinh hàng loạt và mở rộng số model.

## Trạng thái 28/12

AI-16 và AI-17 có bản tích hợp đầu tiên. Mỗi snapshot giữ kỹ năng, model và các cảnh. Nguồn gốc lưu theo lần sinh gần nhất của cảnh. Hình được tải lên riêng, chọn bản và cắt dọc khi chuyển nháp. Chưa có đối chiếu chất lượng đầy đủ, tự lần theo thay đổi đạo cụ, hoặc tự động gửi ảnh tham chiếu. Chưa chuyển renderer sang AI-18.
