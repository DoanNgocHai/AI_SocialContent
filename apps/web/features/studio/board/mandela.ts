// Each beat pairs an editorial claim with a reproducible first frame and a single action.
const frames = {
	hidden: [
		"Úp ảnh",
		"A face-down white-bordered print centered on walnut, two empty places on opposite sides.",
		"Locked overhead",
		"Move gently toward the sealed edge of the print.",
	],
	one: [
		"Một người nhớ",
		"A teal sleeve at left holds one red square above a walnut desk. The print lies face down.",
		"Side close-up",
		"Lower the red card onto the left side of the table.",
	],
	two: [
		"Hai lời kể",
		"Close crop of a red card and a teal sleeve at left, a rust sleeve holds a second red card at right. The print is outside the frame.",
		"High wide shot",
		"Set the second card down on the right, leaving the print hidden.",
	],
	turn: [
		"Đối chiếu ảnh",
		"An original photo of a mustard yellow suitcase with a brown handle on a station bench.",
		"Overhead close-up",
		"Shift focus from the edge of the print to the yellow suitcase.",
	],
	source: [
		"Kiểm tra nguồn",
		"A hand in teal holds a film sleeve above the matching station photo of a mustard yellow suitcase on a bench.",
		"Low insert",
		"Slide the sleeve next to the print and stop.",
	],
	detail: [
		"Tách chi tiết",
		"A macro view of the mustard yellow suitcase with a brown handle in a white-bordered station photo, a red card beside its edge.",
		"Macro",
		"Follow the white border separating the red card from the yellow case.",
	],
	talk: [
		"Một gợi ý chung",
		"A third hand offers a single red swatch between a teal sleeve on the left and a rust sleeve on the right. A print is face down.",
		"Eye level",
		"Pass the single swatch slowly between both observers.",
	],
	independent: [
		"Hai câu trả lời riêng",
		"A simple standing divider splits a walnut desk. A teal sleeve on the left and a rust sleeve on the right each hold a face-down card.",
		"Balanced overhead",
		"Slide the divider up between the two cards.",
	],
	different: [
		"Hai đáp án khác nhau",
		"One red square at left and one blue square at right beside the station print of a mustard yellow suitcase.",
		"Top down",
		"Slide the blue card beside the red card without overlapping.",
	],
	check: [
		"Kiểm tra lại",
		"A teal sleeve and hand holds a loupe above the mustard yellow suitcase in the original print, a red and a blue card at the outer edges.",
		"Tight insert",
		"Slide the lens across the yellow case and hold.",
	],
};
export type FrameId = keyof typeof frames;
function example(title: string, beats: [FrameId, string, string][]) {
	return {
		title,
		shots: beats.map(([frame, point, narration]) => {
			const [reveal, scene, camera, motion] = frames[frame];
			return {
				frame,
				point,
				purpose: point,
				narration,
				reveal,
				camera,
				visual:
					"Vertical 9:16 documentary reenactment, walnut table, soft left window light. " +
					camera +
					". " +
					scene +
					" No lettering or watermark.",
				motion,
				transition: "Cắt theo hướng nhìn",
			};
		}),
	};
}
export const examples = {
	"Bí ẩn": example("Hai lời kể và một bức ảnh", [
		[
			"hidden",
			"Câu hỏi mở",
			"Nếu hai người kể cùng một chuyện, bạn có dám đoán màu chiếc vali trước khi lật ảnh?",
		],
		[
			"one",
			"Ký ức của Lan",
			"Hãy hình dung một chuyến đi hư cấu. Lan chọn thẻ đỏ, màu cô nhớ của chiếc vali.",
		],
		[
			"two",
			"Manh mối thứ hai",
			"Minh cũng chọn màu đỏ. Đến đây, bạn sẽ đặt cược vào màu nào?",
		],
		[
			"turn",
			"Chi tiết bất ngờ",
			"Lật ảnh lên xem. Chiếc vali trên ghế lại màu vàng. Hai tấm thẻ đỏ vẫn nằm đó.",
		],
		[
			"detail",
			"Gọi tên hiện tượng",
			"Nhiều người cùng nhớ sai một chi tiết theo cùng một cách. Đó là hiệu ứng Mandela.",
		],
		[
			"source",
			"Giới hạn của bằng chứng",
			"Ảnh gốc giúp kiểm tra màu vali. Còn vì sao họ cùng nhớ sai, chỉ bức ảnh thì chưa đủ.",
		],
	]),
	"Kiến thức": example("Khi nào gọi là hiệu ứng Mandela?", [
		[
			"one",
			"Câu đố mở",
			"Giả sử Lan nhớ chiếc vali màu đỏ. Nếu cô nhớ sai, đó đã là hiệu ứng Mandela chưa?",
		],
		[
			"turn",
			"Phản ví dụ",
			"Ảnh cho thấy vali màu vàng. Chỉ biết một người nhớ sai thì chưa đủ để gọi như vậy.",
		],
		[
			"two",
			"Đổi một điều kiện",
			"Giờ thêm Minh vào ví dụ. Anh ấy cũng nhớ đúng màu đỏ mà Lan vừa chọn.",
		],
		[
			"detail",
			"Dấu hiệu nhận biết",
			"Hiệu ứng Mandela chỉ việc nhiều người cùng nhớ sai một chi tiết theo cùng một cách.",
		],
		[
			"different",
			"Tự kiểm tra",
			"Thử đổi đáp án của Minh thành màu xanh. Cả hai vẫn sai. Vậy còn giống nhau ở đâu?",
		],
		[
			"check",
			"Đáp án",
			"Họ nhớ sai hai màu khác nhau. Điều cần tìm là cùng một lỗi nhớ, chứ chỉ đếm số người sai thì chưa đủ.",
		],
	]),
	"Giải thích hiện tượng": example("Hai ký ức có thật sự độc lập?", [
		[
			"turn",
			"Quan sát",
			"Trong ví dụ giả định này, vì sao cả Lan lẫn Minh nhớ vali đỏ khi ảnh cho thấy màu vàng?",
		],
		[
			"detail",
			"Điều đã biết",
			"Kiểu nhớ sai giống nhau ấy gọi là hiệu ứng Mandela. Tên gọi chưa giải thích được nguyên nhân.",
		],
		[
			"talk",
			"Giả thuyết",
			"Thử hình dung trước khi hỏi, một người bạn đã kể cho cả hai nghe về chiếc vali đỏ.",
		],
		[
			"two",
			"Cơ chế có thể xảy ra",
			"Khi hồi tưởng, họ có thể nhầm chi tiết nghe kể với điều mình từng thấy ở sân ga.",
		],
		[
			"independent",
			"Cách kiểm tra giả thuyết",
			"Nếu cả hai đã ghi màu đỏ riêng từ trước câu chuyện ấy, lời gợi ý đến quá muộn.",
		],
		[
			"source",
			"Kết luận có giới hạn",
			"Muốn hiểu vì sao họ nhớ sai, ngoài ảnh gốc còn cần biết họ đã nghe gì, vào lúc nào.",
		],
	]),
};
export function mandelaFor(name?: string) {
	return name && Object.hasOwn(examples, name)
		? examples[name as keyof typeof examples]
		: undefined;
}
