import { z } from "zod";
import { words } from "./sequence.js";

const line = z.string().trim().min(3).max(300);
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
export const HookAngle = z.enum([
	"PREDICT",
	"PARADOX",
	"CHOICE",
	"VISUAL",
	"BOUNDARY",
]);
const take = z.strictObject({
	angle: HookAngle,
	opening: line.refine((s) => words(s).length <= 35),
	frame: z.string().trim().min(3).max(480),
	clue: line,
});
export const HookSet = z.strictObject({
	questionId: id,
	claimIds: z
		.array(id)
		.min(1)
		.max(12)
		.refine((ids) => new Set(ids).size === ids.length),
	promise: line,
	payoff: line.refine((s) => words(s).length <= 35),
	scenario: z
		.strictObject({
			change: line,
			heldFixed: line,
			reasoning: line,
			uncertainty: line,
		})
		.optional(),
	takes: z.array(take).min(3).max(5),
});
export type HookSet = z.infer<typeof HookSet>;
export const HookBallot = z.strictObject({
	round: z.uuid(),
	votes: z
		.array(
			z.strictObject({
				card: z.uuid(),
				expectation: line,
				prediction: line,
				factual: z.boolean(),
				honestFrame: z.boolean(),
				answerable: z.boolean(),
				clearMuted: z.boolean(),
				clearAudio: z.boolean(),
				naturalClue: z.boolean(),
				reason: line,
			}),
		)
		.max(5),
});
export type HookBallot = z.infer<typeof HookBallot>;

export function hookBrief(
	topic: string,
	whatIf = /(?:^|[^\p{L}])(?:what if|nếu|giả sử|giả như|giả dụ|thử tưởng tượng|giả định)(?!\p{L})/iu.test(
		topic.normalize("NFC"),
	),
	compact = false,
) {
	return {
		version: "hook@1",
		whatIf,
		angles: {
			PREDICT: "Mời người xem dự đoán một kết quả có thể đối chiếu.",
			PARADOX: "Đặt hai chi tiết có vẻ trái nhau trong cùng bối cảnh.",
			CHOICE:
				"Để người xem đứng trước lựa chọn của nhân vật và thấy cái giá của lựa chọn.",
			VISUAL:
				"Mở bằng hành động đọc được khi tắt tiếng. Lời kể thêm câu hỏi còn thiếu.",
			BOUNDARY:
				"Tìm điều kiện khiến trực giác ngừng đúng. Chỉ dùng con số có căn cứ.",
		},
		instructions: [
			compact
				? "Thử ba góc mở cho cùng một lời hứa. Chỉ phát triển hình và manh mối cho câu được chọn."
				: "Viết 3–5 hướng mở thật sự khác nhau cho cùng câu hỏi chính, cùng lời hứa và câu chốt. Chỉ dùng luận điểm đã duyệt. Mỗi hướng có một câu đọc tiếng Việt, một khung dọc 9:16 tiếng Anh, một manh mối kế tiếp. Không đọc tiêu đề, không kéo dài để giấu câu trả lời.",
			...(whatIf
				? [
						"Xác định mốc thực tế. Chỉ đổi một điều, nêu điều giữ nguyên và giới hạn thời gian. Ghi rõ giả định ngay câu đầu bằng lời tự nhiên. Hình giả định phải đọc được là minh họa.",
						"Nối thay đổi với hệ quả đầu tiên qua cơ chế có căn cứ. Phân biệt điều suy ra được với nhánh còn bất định. Nếu thiếu dữ kiện, trả lời bằng giới hạn đó. Không bịa xác suất hoặc tái dựng như tư liệu.",
						"Câu chốt quay lại vật thể hoặc lựa chọn ban đầu và trả lời có điều kiện. Tránh lặp cùng một mẫu câu ở mọi phương án.",
					]
				: []),
		].join(" "),
	};
}
