// Internal CLI protocol. Keep line numbers stable for evidence and cut anchors.
export function sceneRanges(shots) {
	const ranges = [];
	for (const [i, shot] of shots.entries()) {
		const prev = shots[i - 1];
		if (!prev || prev.chapter !== shot.chapter || prev.scene !== shot.scene) {
			ranges.push({ first: i + 1, last: i + 1 });
		} else ranges.at(-1).last = i + 1;
	}
	return ranges;
}

export const continuityGuide = [
	"Trước khi viết, hình dung một người xem lần đầu. Xác định họ đang biết gì, còn thắc mắc gì và sau video tự kể lại được điều gì. Viết mạch lời liền trước rồi mới chia cảnh. Đọc lại khi tắt hình, thay đại từ mơ hồ bằng tên vật hoặc người, giải nghĩa thuật ngữ ngay lần đầu.",
	"Mỗi cảnh làm trọn một việc. Cho thấy tình huống, điều thay đổi và hệ quả qua các khung trong cảnh. Cảnh tiếp bắt đầu từ kết quả, câu hỏi hoặc hành động còn dang dở của cảnh trước. Nếu bỏ một cảnh mà người xem vẫn hiểu như cũ, gộp hoặc bỏ. Không đọc tên mục, không lặp câu nối theo công thức.",
	"Khi ý khó hiểu, dùng một ví dụ gần gũi xuyên suốt. Nêu rõ ai làm gì với vật nào, người xem cần để ý chi tiết nào, họ dự đoán gì, đối chiếu với điều thực sự thấy rồi giải thích chính xác chi tiết ấy minh họa ý nào. Nếu chỉ là minh họa, nói rõ giới hạn. Đừng lấy ví dụ tưởng tượng làm bằng chứng. Chỉ thêm ví dụ thứ hai khi nó phân biệt hai điều dễ nhầm.",
	"Câu cuối phải trả lời đúng câu mở bằng chi tiết đã xuất hiện. Với truyện, để hành động và hệ quả trả lời, không chèn lời giảng. Kiểm tra thời gian, vị trí, vật cầm và hướng nhìn trước và sau mỗi lần cắt. Đồng bộ lại narration, visual, motion và cuts sau khi sửa.",
].join("\n");

export const reviewGuide = [
	"Duyệt hai lượt trong cùng phản hồi. Đầu tiên chỉ nghe lời từ dòng 1 đến hết. Sau đó đối chiếu hình, hành động và các cuts theo từng dòng. sceneRanges là các đoạn liên tiếp, đánh số từ 1. Trả flow đúng một phần tử cho mỗi đoạn, đúng thứ tự, chép first.",
	"Trong mỗi phần tử ghi bridge là chi tiết cụ thể nối từ cảnh trước (cảnh đầu ghi lời hứa của hook), takeaway là điều mới người xem hiểu hoặc thấy thay đổi cuối cảnh. Ghi example là chi tiết minh họa và nó giải thích điều gì, hoặc chuỗi rỗng nếu cảnh không cần ví dụ. Ví dụ kéo qua nhiều cảnh thì đánh giá cả chuỗi ở chỗ đối chiếu.",
	"Nếu phải tự đoán chủ thể, thiếu bước giải thích, lặp ý, ví dụ không rõ, ví dụ trái hình, chuyển đột ngột hoặc đạo cụ sai trạng thái, ghi line là dòng đầu cần sửa trong đoạn và fix là câu kể thay thế cụ thể cùng hình phải đổi. Cảnh đạt ghi line=0, fix rỗng. Không gắn lỗi chỉ vì một cảnh ngắn.",
	"Cuối cùng viết answer bằng ngôn ngữ một người mới có thể kể lại. Nếu ghép các takeaway chưa thành lời giải cho câu mở hoặc kết truyện chưa hợp lý, ghi lỗi vào cảnh liên quan. Đừng bỏ qua lỗi mạch kể chỉ vì nguồn đúng.",
].join("\n");

export function reviewSchema(base, count) {
	const short = { type: "string", minLength: 3, maxLength: 220 };
	const fields = {
		first: { type: "integer", minimum: 1, maximum: 24 },
		bridge: short,
		takeaway: short,
		example: { type: "string", maxLength: 220 },
		line: { type: "integer", minimum: 0, maximum: 24 },
		fix: { type: "string", maxLength: 400 },
	};
	return {
		...base,
		required: [...base.required, "flow"],
		properties: {
			...base.properties,
			flow: {
				type: "array",
				minItems: count,
				maxItems: count,
				items: {
					type: "object",
					properties: fields,
					required: Object.keys(fields),
					additionalProperties: false,
				},
			},
		},
	};
}
export function reviewFindings(flow, ranges) {
	if (!Array.isArray(flow) || flow.length !== ranges.length) return null;
	const findings = [];
	for (const [i, range] of ranges.entries()) {
		const item = flow[i];
		if (item?.first !== range.first || !Number.isInteger(item.line))
			return null;
		for (const key of ["bridge", "takeaway", "example", "fix"]) {
			const value = item[key];
			if (
				typeof value !== "string" ||
				value.length > (key === "fix" ? 400 : 220)
			)
				return null;
			if ((key === "bridge" || key === "takeaway") && value.trim().length < 3)
				return null;
		}
		const fix = item.fix.trim();
		if (!item.line && !fix) continue;
		if (item.line < range.first || item.line > range.last || fix.length < 4)
			return null;
		findings.push({ kind: "SCRIPT", line: item.line, fix });
	}
	return findings;
}
