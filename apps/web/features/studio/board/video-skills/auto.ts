export default {
	production: {
		packId: "auto@1" as const,
		cast: "Giữ nét nhận diện khi nhân vật xuất hiện lại.",
		setting: "Địa điểm có thật trong câu chuyện, ánh sáng tự nhiên.",
		camera: "Đổi cỡ cảnh theo ý mới của lời kể.",
		motion: "Máy ổn định, chủ thể di chuyển nhẹ theo hành động.",
		delivery: "Câu ngắn, giọng tự nhiên, rõ ý.",
		pace: 4,
	} as const,
	name: "AI tự chọn",
	direction: "Chọn góc kể phù hợp nhất với bài và người xem.",
	ideas:
		"Tạo năm góc kể riêng biệt, mỗi góc có một hình ảnh cụ thể và lý do để xem đến cuối. Giữ đúng dữ kiện.",
	story:
		"Xác định điều người xem cần hiểu hoặc làm được. Mở bằng một hành động cụ thể có kết quả đáng chú ý. Cung cấp vừa đủ bối cảnh, nối từng cảnh bằng nguyên nhân, quyết định hoặc hệ quả. Với câu hỏi, giải thích cơ chế qua điều quan sát được rồi đối chiếu một trường hợp khác. Với câu chuyện, cho thấy lựa chọn làm thay đổi tình thế. Với hướng dẫn, nêu điều kiện, thao tác, dấu hiệu thành công và cách sửa lỗi. Kết bằng kết quả ngay tại bối cảnh mở đầu. Kiểm tra mọi câu hỏi đều được trả lời. Không bịa nguồn, số liệu hay kết luận vượt quá bằng chứng.",
	shot: "Giữ lời đọc và chủ thể. Viết khung hình dọc với điểm nhìn rõ, tiền cảnh, ánh sáng, chất liệu và hành động minh họa chính xác câu thoại. Tránh lặp góc liền kề. Chỉ một chuyển động máy.",
};
