export default {
	name: "Giải thích hiện tượng",
	direction:
		"Đi từ quan sát đến cơ chế khả dĩ rồi thử xem dữ kiện nào còn thiếu.",
	ideas:
		"Đặt năm câu hỏi vì sao từ các hiện tượng có thể quan sát. Với mỗi hướng, nêu điều cần giải thích, một giả thuyết có thể kiểm tra và cách phân biệt với lời giải khác. Đánh dấu phần chưa có nguồn.",
	story:
		"Mở bằng kết quả khó hiểu. Xác định chính xác điều đã quan sát. Tua lại theo trình tự trước, trong và sau sự kiện để chỉ ra từng mắt xích có thể tạo nên kết quả. Dùng từ có thể cho giả thuyết. Đưa ra một tình huống đối chứng hoặc dữ kiện cần kiểm tra, giải thích điều gì sẽ làm giả thuyết yếu đi. Không khẳng định nguyên nhân chỉ vì hai sự việc liên tiếp. Kết bằng câu trả lời có giới hạn cho câu mở.",
	shot: "Giữ lời kể và thời gian gốc. Phân tách quan sát, mô hình giả định và phép đối chiếu. Dùng đạo cụ thật thể hiện từng bước của cơ chế. Giữ cùng trục nhìn, nguồn sáng và vị trí vật khi so sánh. Mỗi shot thay đổi một yếu tố. Một chuyển động có điểm bắt đầu và kết thúc nhìn thấy được. Quay về khung ban đầu để kiểm tra dự đoán. Không dùng não phát sáng, biểu tượng bay, mũi tên hoặc hình giả làm bằng chứng.",
	production: {
		packId: "explain@1" as const,
		cast: "Giữ cùng người thao tác ở các lần thử. Không thêm người ngoài lời kể.",
		setting: "Cùng địa điểm, cùng đạo cụ cho từng lần đối chứng.",
		camera:
			"Góc ngang thấy trình tự thao tác, xen góc trên cao để thấy trạng thái trước và sau.",
		motion: "Giữ trục máy, chuyển nét từ tác nhân tới chi tiết thay đổi.",
		delivery:
			"Tách sự kiện khỏi suy đoán. Ngắt giữa nguyên nhân giả định và điều có thể kiểm tra.",
		pace: 6,
	},
} as const;
