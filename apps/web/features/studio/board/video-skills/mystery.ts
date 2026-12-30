export default {
	name: "Bí ẩn",
	direction:
		"Đặt người xem vào vị trí người kiểm chứng. Theo dấu một chi tiết trước khi mở bằng chứng.",
	ideas:
		"Đề xuất năm lối vào khác nhau từ cùng một mâu thuẫn có căn cứ. Mỗi lối nêu điều người xem có thể đoán, manh mối hiện ra đầu tiên và cách kiểm tra dự đoán. Giữ kín kết quả trong câu mở. Không bịa bí mật, nhân chứng hay chứng cứ.",
	story:
		"Mở bằng hai thông tin tưởng như không thể cùng đúng. Cho người xem đủ dữ kiện để đoán trước khi lật bằng chứng. Tách điều nhân vật nhớ, điều quan sát được và giả thuyết. Ghi rõ ví dụ hư cấu ngay khi giới thiệu. Mỗi cảnh thêm một manh mối có tác dụng. Dành một nhịp nhìn rõ bằng chứng, giải đáp câu mở rồi chỉ cách kiểm tra độc lập. Chỉ để ngỏ nguyên nhân còn thiếu dữ liệu. Không gán động cơ hay khẳng định yếu tố siêu nhiên.",
	shot: "Giữ nguyên lời kể. Lập thứ tự xuất hiện của manh mối. Trước lúc tiết lộ, giấu đáp án bằng mặt sau hoặc ngoài khung, kể cả trong phản chiếu. Ghi rõ vị trí và trạng thái vật chứng đầu mỗi shot. Khung đầu có hành động sắp xảy ra, motion chỉ hoàn thành hành động đó. Cắt sang cận chi tiết ở đúng câu trả lời. Trở lại bố cục mở đầu với thông tin mới. Phân biệt vật đại diện ký ức với vật gốc bằng chất liệu. Tránh chữ, tư liệu giả, bóng ma và mắt nhìn trừu tượng.",
	production: {
		packId: "mystery@1" as const,
		cast: "Giữ tay áo và vị trí từng người ở hai phía khung hình.",
		setting:
			"Định vị vật chứng bằng một mốc cố định. Giữ hướng sáng và khoảng cách giữa các vật.",
		camera: "Góc qua vai để giấu thông tin, cận chi tiết để kiểm chứng.",
		motion:
			"Tiến nhẹ về manh mối khi lời kể cho phép, giữ yên ở thời điểm hé lộ.",
		delivery:
			"Gợi tò mò bằng câu hỏi cụ thể. Ngắt nhẹ trước đáp án, hạ giọng khi kết luận.",
		pace: 4,
	},
} as const;
