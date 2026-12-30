# Kiến trúc skill theo chủ đề và cải tiến có kiểm chứng

## P1.6 · Thử đề xuất sửa skill ngoại tuyến

Chạy `pnpm preview:evolution`. [Bộ điều phối](../../apps/api/src/modules/ai/skill-evolution.ts) dùng [hợp đồng nội bộ](../../packages/contracts/src/skill-evolution.ts) và [đầu ra mẫu](../../tests/integration/evolution-preview.mjs). Phiếu P1.5 mẫu cung cấp mã lỗi lặp hình. Hai bản ghi bếp, kết quả tạo và phiếu so sánh đều do bài thử dựng sẵn. Chưa thu thập tự động từ StudioRun, chưa gọi model hoặc ghi thư viện.

1. Bên điều phối phải cấp phạm vi, phiên bản và xác nhận nguyên nhân. Mã lỗi hình chỉ là gợi ý. Lỗi mạng, quota, model, nguồn, yêu cầu kênh và sở thích cá nhân đi riêng. FACT và RIGHTS trả BLOCK kèm mã dự án cần xử lý trong tập thử. Không tự chặn bài đăng trong hệ thống đang chạy.
2. Đề xuất khi lỗi xác nhận lặp trên ít nhất hai chủ đề, hai dự án và hai lượt trong cùng workspace, kênh, lĩnh vực và phiên bản. Dùng bốn quy tắc soạn sẵn cho hook chưa giải đáp, suy diễn, lặp hình hoặc sai nối cảnh. Chỉ nối một chỉ dẫn vào story hoặc shot. Giữ nguyên khi trùng hoặc vượt 800 ký tự. Bản ứng viên và tham chiếu quay lui chỉ ở bộ nhớ.
3. Thử ít nhất hai đề bài mới trong nhóm và một ngoài nhóm. So tên chủ đề chuẩn hóa, chưa nhận diện được mọi cách diễn đạt lại. Hai nhánh nhận cùng đề bài, mã model, dấu vân tay nguồn và cấu hình. Adapter thử cung cấp kết quả giả lập. Trước khi chạy thật cần xác minh cấu hình thực gửi và quyền truy cập nguồn phía máy chủ.
4. Vị trí A/B ngẫu nhiên. Người chấm chỉ nhận mã lượt và thẻ ẩn phiên bản. Phiếu sai lượt, thiếu, lặp, tự duyệt, thẻ bị sửa, mẫu gốc đã đổi, lỗi nghiêm trọng hoặc thua ngoài nhóm đều giữ bản cũ. Hai đầu ra giống nhau được tính hòa. Ngưỡng minWins và maxLosses đặt trước. Cần số thắng lớn hơn số thua. Kết quả cao nhất là MANUAL_REVIEW. Không có thao tác phát hành, thay ghim hay ghi dữ liệu. Bài thử chỉ xác nhận logic, chưa đo hiệu quả thực tế.

P0 đã tích hợp một phần. Các mục tiếp theo mô tả kiến trúc đích. Không tự đổi mặc định kênh, gọi model, xuất bản hoặc cập nhật dự án đang làm. Đọc cùng [quy trình biên tập](EDITORIAL_WORKFLOW.md).

## Phạm vi hiện chạy ở local

Đã tích hợp cho lệnh creative ở chế độ topic. Bảy mẫu có production.packId phiên bản 1. API dùng topicRoute từ contracts để ghép chỉ dẫn theo chủ đề, cách kể, hook và phân cảnh. Studio lưu sequence.route cùng bản phân cảnh. Mẫu Kiến thức giữ cấu trúc bốn phần khi sửa lời. Dữ liệu cũ thiếu mã dùng quy tắc cũ. Không đổi mặc định kênh hoặc chạy AI thật.

Bộ phân loại dùng cụm từ tiếng Việt đã chuẩn hóa, có thể bỏ sót chủ đề hoặc nhầm ngữ cảnh. Nếu thiếu tín hiệu hoặc trùng nhiều nhóm, dùng general. Mẫu chuyên biệt ưu tiên cách kể đã chọn. Với auto, cùng chủ đề động cơ có thể chọn timeline cho lịch sử và procedure cho hướng dẫn. Cấu trúc bốn phần chỉ dùng với knowledge@1 hoặc prompt Kiến thức cũ nhận diện được. Không tự chuyển mẫu tùy chỉnh chưa xác định. Mã và phiên bản lưu trong JSON hiện có. Khi thêm phiên bản cần giữ bộ xử lý cũ.

sequence.route mô tả lần tạo từ chủ đề, có thể còn trên bản chỉnh tay sau đó. Đây là dữ liệu từ client, không dùng làm chứng cứ kiểm toán hoặc quyết định nâng bản. P1.1 đã có [lịch sử từng lượt Studio](../AI_GATEWAY.md). Chưa có theo dõi bản ổn định, phản biện nhiều model hoặc đo hiệu quả thực tế.

## 1. Tách chủ đề, cách kể, công đoạn và nhận diện

Mỗi dự án có một bản kê phiên bản do NextSocial tạo, không do model tự cấp. Ví dụ minh họa, các mã dưới đây chưa có trong DB.

| Lớp | Mã minh họa | Trách nhiệm |
|---|---|---|
| Chung | core@1 | Giữ đề bài, dữ kiện, quyền sử dụng nguồn và yêu cầu ngôn ngữ |
| Chủ đề | science@2 | Kiểm chứng cơ chế, điều kiện, giới hạn của phép minh họa |
| Cách kể | explain@3 | Tổ chức lời kể theo câu hỏi, bằng chứng, cơ chế và kết quả |
| Công đoạn | research@1, hook@4, script@2, storyboard@3, review@2 | Mỗi bước nhận đúng chỉ dẫn và dữ liệu cần thiết |
| Series | channel-style@5 | Nhịp, giọng, nhân vật, địa điểm và định dạng riêng của kênh |

Chỉ chọn một chủ đề chính và một cách kể. Chủ đề phụ chỉ bổ sung yêu cầu kiểm chứng khi thật sự cần. Phân loại theo điều người xem cần hiểu và bằng chứng có thể thu thập. Nếu mơ hồ, dùng bộ chung và ghi giả định. Không rẽ nhánh theo chuỗi tiêu đề. Kênh có thể làm nhiều chủ đề. Lựa chọn rõ ràng của người dùng được ưu tiên trong phạm vi quyền và chính sách. Không để chỉ dẫn mỹ thuật thay đổi dữ kiện.

### Những nhóm cần kiểm tra đầu tiên

| Chủ đề | Câu hỏi biên tập | Lỗi cần ngăn |
|---|---|---|
| Khoa học và kỹ thuật | Biến nào thay đổi, cơ chế nào tạo kết quả, điều kiện nào giới hạn? | Lấy thí nghiệm thay cho hiện tượng, tuyệt đối hóa |
| Lịch sử và tiểu sử | Ai quyết định, trong bối cảnh nào, có tài liệu nào đương thời? | Ghép sai niên đại, bịa hội thoại, nhầm tái dựng với tư liệu |
| Tâm lý và xã hội | Phát hiện áp dụng cho ai, theo phương pháp nào, có cách giải thích khác? | Biến tương quan thành nhân quả, suy rộng từ một cá nhân |
| Địa lý và kinh tế | Mốc thời gian, đơn vị, địa bàn và mẫu số có tương thích? | So sánh khác kỳ, bản đồ và biểu đồ sai tỉ lệ |
| Đời sống và quy trình | Đầu vào, thứ tự, dấu hiệu đạt, lỗi và cách khắc phục là gì? | Thiếu bước hoặc hứa kết quả không có căn cứ |

Một chủ đề có thể dùng nhiều cách kể. Ví dụ cùng một công nghệ, câu hỏi về nguyên lý dùng explain, lịch sử ra đời dùng timeline, hướng dẫn sử dụng dùng procedure. Một cách kể có thể áp dụng trên nhiều chủ đề.

## 2. Định danh và tương thích

Giữ VideoSkillRevision bất biến. Dùng skillId và revision hiện có cho nội dung phiên bản. Bổ sung khóa ổn định cho từng vai trò, ví dụ domain.science, stage.hook. Dùng trường formatId có phiên bản để chọn cấu trúc phản hồi. Không kiểm tra bằng phép so sánh nguyên văn knowledgeStory. Đổi lời hướng dẫn vẫn giữ formatId. Chỉ thay formatId khi thay hợp đồng dữ liệu.

Khi nâng cấp, dùng danh sách đối chiếu phiên bản cũ đã biết một lần. Với mẫu tùy chỉnh chưa rõ nguồn gốc, giữ chế độ cũ. Lưu bản kê từng bước cùng BoardRevision, dấu vân tay prompt đã ghép, cấu hình model, bộ nguồn, phiên bản quy trình và nhận xét. Không ghi khóa, cookie hay nội dung nhạy cảm vào nhật ký. Tách workspace. Phiên bản dự án đang làm giữ nguyên cho tới khi chủ động nâng cấp.

Phân biệt ghim cố định với theo dõi bản ổn định. Ghim hiện có luôn giữ cố định. Thứ tự chọn cho dự án mới là cấu hình cụ thể của dự án, cấu hình theo kênh và chủ đề, mặc định workspace theo chủ đề, cuối cùng là bộ chung. Khi chưa có cơ chế mới, tiếp tục dùng VideoSkillDefault như hiện tại.

## 3. Vòng phản hồi

1. Ghi sự kiện theo runId, workspace, dự án, phiên bản, công đoạn, lý do, cặp trước và sau sửa nếu được phép. Không coi mọi thao tác tạo lại là bằng chứng lỗi prompt.
2. Tách nguyên nhân do nguồn, model, lỗi dịch vụ, giới hạn độ dài, skill, sở thích kênh và thao tác cá nhân. Mất kết nối hoặc hết hạn mức chuyển sang vận hành. Yêu cầu hình riêng của khách hàng chỉ thuộc kênh đó.
3. Lỗi nghiêm trọng về sự thật hoặc quyền sử dụng phải chặn ngay sản phẩm liên quan. Lỗi lặp lại trên nhiều đề tài tạo đề xuất sửa. Xác định phạm vi nhỏ nhất. Chỉ đề xuất sửa lõi chung nếu lỗi lặp trên nhiều nhóm.
4. AI biên tập tạo bản ứng viên kèm giả thuyết, thay đổi, ví dụ thất bại, điều không được làm xấu đi và phiên bản để quay lui. Mỗi thử nghiệm thay một yếu tố. AI khác tìm phản ví dụ.
5. So sánh mù trên cùng đề bài, model, nguồn và điều kiện tạo. Ẩn nhãn phiên bản, đảo thứ tự, cho phép hòa. Tách tập từng dùng để sửa với tập giữ lại chưa cho AI sửa nhìn thấy. Chạy thêm nhóm ngoài phạm vi để phát hiện tác dụng phụ. Nếu đổi model hoặc nguồn thì mở thử nghiệm khác.
6. Chặn ứng viên có lỗi nghiêm trọng mới. Khi chưa đủ bằng chứng, giữ bản đang chạy. Kết quả đánh giá AI chỉ dùng để sàng lọc. Người có quyền duyệt bản thử giới hạn. Không tự thay ghim thủ công hoặc tự đăng để lấy số liệu.
7. Khi đủ dữ liệu, so sánh video cùng nền tảng, kênh, cách kể, nhóm độ dài, tuổi bài và nguồn lưu lượng. Dùng phân bổ ngẫu nhiên nếu triển khai được. Không coi chênh lệch lượt xem của hai video khác chủ đề là bằng chứng nhân quả. Ghi rõ trường hợp thiếu số liệu. Trước khi thử phải đặt chỉ số chính, mức cải thiện tối thiểu, giới hạn suy giảm và điều kiện dừng. Không áp một ngưỡng cố định cho mọi kênh.
8. Sau phê duyệt, chuyển tham chiếu ổn định đúng phạm vi bằng kiểm tra phiên bản trước. Nếu xấu đi, trả tham chiếu về bản trước, giữ đầy đủ lịch sử. Chỉ dùng cho dự án mới theo dõi bản ổn định.

## 4. Đo đúng từng bước

| Thành phần | Trước khi đăng | Sau khi đăng nếu có dữ liệu |
|---|---|---|
| Nghiên cứu | Tỷ lệ luận điểm có nguồn trực tiếp, lỗi nghiêm trọng | Phản hồi đính chính đã xác minh |
| Hook | Người đọc thử diễn đạt đúng lời hứa, có manh mối sớm, không gây hiểu lầm | Giữ chân đầu video và tỷ lệ rời ngay sau mở đầu |
| Kịch bản | Trả lời đủ câu hỏi, thời gian chỉnh lời, ưu tiên mù | Đường giữ chân ở phần giải thích, tỷ lệ xem hết |
| Phân cảnh | Tỷ lệ khung bị loại vì sai nội dung hoặc lặp, lỗi liên tục | Điểm rơi người xem theo thời gian, cần người phân tích nguyên nhân |
| Toàn quy trình | Lượt sửa, thời gian duyệt, chi phí trên bản được duyệt | Lượt lưu, chia sẻ trên lượt xem đủ điều kiện |

Nếu hook tăng giữ chân đầu video nhưng phần sau giảm mạnh hoặc lời hứa không được giải đáp, giữ bản cũ và phân tích tiếp. Nếu chưa có dữ liệu nền tảng, báo hiệu quả biên tập nội bộ riêng. Không tự tạo đánh giá giả.

## 5. Kiểm thử chấp nhận và thứ tự triển khai

- P0. Định danh ổn định, kiểm tra sửa một câu prompt vẫn giữ cấu trúc, tạo lại dự án cũ không đổi phiên bản, cô lập workspace, phân biệt lựa chọn ghim và bản ổn định.
- P0. Ánh xạ bảy mẫu hiện có sang các thành phần và ghi phiên bản khi chạy. Kiểm tra cùng đề tài với hai mục tiêu khác nhau và các đề tài khác nhau cùng mục tiêu.
- P1. Ghi lý do sửa từ thao tác và phản biện sẵn có. Tạo ứng viên, đánh giá mù, kiểm tra phiên bản cũ và mới. Thiếu nguồn hoặc có lỗi nghiêm trọng thì dừng.
- P2. Sau khi có quyền và dữ liệu, kết nối thống kê, thử có kiểm soát trên một phạm vi nhỏ, duyệt phát hành và diễn tập quay lui. Tự động áp dụng chỉ sau khi chủ dự án bật chính sách riêng.
