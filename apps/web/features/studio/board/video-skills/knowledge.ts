import { knowledgeStory } from "@ns/contracts";
export default {
	name: "Kiến thức",
	direction:
		"Từ điều người xem thấy đến lời giải có thể áp dụng cho một tình huống mới.",
	ideas:
		"Đề xuất năm cách kể cùng chủ đề, mỗi cách có câu hỏi trọng tâm, cảnh thật mở đầu và điều người xem sẽ giải thích được. Thử các hướng quan sát bất ngờ, truy tìm nguyên nhân, dự đoán kết quả, đối chiếu hai trường hợp, theo dấu một thay đổi qua thời gian. Chọn hướng có hình minh họa rõ và ít giả định nhất. Không dựng lời nhân chứng hoặc nguồn nghiên cứu.",
	story: knowledgeStory,
	shot: "Bám đúng câu đang đọc. Chọn địa điểm tự nhiên của hiện tượng. Mở bằng toàn cảnh có dấu mốc, tiến gần tới chi tiết quyết định. Khi mắt thường không thấy cơ chế, chuyển rõ sang minh họa khoa học tối giản đúng tỷ lệ tương đối và hướng tác động, rồi trở lại cùng địa điểm để thấy hệ quả. Với lịch sử, ghi rõ tái dựng trong lời. Không dựng tài liệu giả. Chỉ dùng bàn thí nghiệm nếu chính thao tác là trọng tâm. Chọn hình theo nội dung. So sánh thì giữ cùng góc, lịch sử theo mốc thời gian, quy trình theo trạng thái vật liệu. Mỗi ảnh đứng riêng vẫn nhận ra địa điểm, đối tượng, ánh sáng và trạng thái kế tiếp. Không chữ, không biểu đồ giả. Chuyển động bắt đầu đúng từ ảnh, kết ở chi tiết câu sau cần.",
	production: {
		packId: "knowledge@1" as const,
		cast: "Chỉ đưa người quan sát vào khi góc nhìn hoặc thao tác của họ giúp giải thích. Giữ nhận diện khi trở lại.",
		setting:
			"Bối cảnh đúng địa điểm, thời kỳ và quy mô của chủ đề. Giữ dấu mốc khi quay lại, phân biệt tư liệu với minh họa.",
		camera:
			"Đi từ toàn cảnh đến chi tiết có ý nghĩa. Đối chiếu bằng góc máy tương ứng.",
		motion:
			"Theo đường đi hoặc sự biến đổi của đối tượng. Giữ yên khi cần quan sát khác biệt.",
		delivery:
			"Kể như đang cùng người xem quan sát. Câu ngắn xen câu giải thích, nối ý bằng nguyên nhân và hệ quả. Giải nghĩa từ mới ngay khi dùng.",
		pace: 6,
	},
} as const;
