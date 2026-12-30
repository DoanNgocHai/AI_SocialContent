import { z } from "zod";

export const PackId = z.enum([
	"auto@1",
	"knowledge@1",
	"story@1",
	"explain@1",
	"guide@1",
	"mystery@1",
	"product@1",
]);
export type PackId = z.infer<typeof PackId>;
export const TopicRoute = z
	.strictObject({
		packId: PackId,
		formatId: z.enum(["knowledge@1", "shots@1"]),
		domain: z.enum([
			"science",
			"history",
			"psychology",
			"economy",
			"practice",
			"general",
		]),
		narrative: z.enum([
			"explain",
			"timeline",
			"procedure",
			"story",
			"mystery",
			"product",
			"adaptive",
		]),
		revision: z.literal(1),
	})
	.refine(
		(route) =>
			(route.packId === "knowledge@1") === (route.formatId === "knowledge@1"),
	);
export type TopicRoute = z.infer<typeof TopicRoute>;

const domains = {
	science: [
		"vật lý",
		"ánh sáng",
		"dòng điện",
		"nhiệt",
		"động cơ",
		"công nghệ",
		"sinh học",
		"hóa học",
		"khí quyển",
		"tán xạ",
		"pin mặt trời",
	],
	history: [
		"triều đại",
		"chiến tranh",
		"tiểu sử",
		"di sản",
		"đế chế",
		"cổ đại",
	],
	psychology: [
		"trí nhớ",
		"tâm trí",
		"ký ức",
		"tâm lý",
		"nhận thức",
		"hành vi",
		"đám đông",
		"thiên kiến",
		"hồi tưởng",
	],
	economy: [
		"kinh tế",
		"địa lý",
		"dân số",
		"thương mại",
		"lạm phát",
		"xuất khẩu",
		"thu nhập",
	],
	practice: [
		"nấu ăn",
		"pha chế",
		"làm bánh",
		"sửa chữa",
		"trồng cây",
		"vệ sinh",
	],
};
const evidence = {
	science:
		"Nêu biến thay đổi, cơ chế và điều kiện giới hạn. Phân biệt mô hình minh họa với quan sát thật.",
	history:
		"Giữ niên đại, bối cảnh và tác nhân. Phân biệt tư liệu với tái dựng, không bịa lời thoại.",
	psychology:
		"Nêu nhóm được quan sát và cách đo nếu có căn cứ. Xét giải thích khác, tránh suy từ tương quan ra nhân quả.",
	economy:
		"So sánh cùng thời kỳ, địa bàn, đơn vị và mẫu số. Không vẽ bản đồ hoặc biểu đồ thiếu căn cứ.",
	practice:
		"Nêu điều kiện ban đầu, thứ tự thao tác, dấu hiệu đạt và cách sửa lỗi.",
	general:
		"Xác định lĩnh vực từ câu hỏi chính. Với khoa học nêu điều kiện áp dụng, với lịch sử kiểm tra niên đại, với tâm lý phân biệt tương quan và nhân quả, với thống kê kiểm tra mẫu số, với thao tác nêu dấu hiệu đạt. Khi thiếu dữ kiện, nêu giới hạn và phân biệt ví dụ giả định với sự kiện.",
};
const telling = {
	explain:
		"Dẫn từ dấu hiệu quan sát được tới cơ chế, kiểm tra bằng trường hợp khác.",
	timeline: "Theo mốc thời gian, nối bước ngoặt với hệ quả và bối cảnh.",
	procedure:
		"Đi từ đầu vào tới thao tác, dấu hiệu thành công và lỗi thường gặp.",
	story: "Theo lựa chọn của nhân vật và hệ quả.",
	mystery: "Đặt manh mối, kiểm tra giả thuyết rồi giải đáp.",
	product: "Đặt sản phẩm vào tình huống sử dụng, chỉ nêu lợi ích có căn cứ.",
	adaptive: "Chọn cách kể theo mục tiêu chính của người xem.",
};
export function topicRoute(packId: PackId, topic: string): TopicRoute {
	const text =
		" " +
		topic
			.normalize("NFC")
			.toLowerCase()
			.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
			.trim() +
		" ";
	const has = (terms: string[]) =>
		terms.some((term) => text.includes(` ${term} `));
	const hits = (Object.keys(domains) as (keyof typeof domains)[]).filter(
		(key) => has(domains[key]),
	);
	const narrative = has([
		"hướng dẫn",
		"cách làm",
		"cách dùng",
		"cách sử dụng",
		"cách lắp",
		"từng bước",
	])
		? "procedure"
		: has(["lịch sử", "ra đời", "quá trình phát triển", "tiểu sử"])
			? "timeline"
			: has(["vì sao", "tại sao", "nguyên lý", "là gì", "giải thích"])
				? "explain"
				: "adaptive";
	const byPack = {
		"auto@1": narrative,
		"knowledge@1": narrative === "adaptive" ? "explain" : narrative,
		"story@1": "story",
		"guide@1": "procedure",
		"explain@1": "explain",
		"mystery@1": "mystery",
		"product@1": "product",
	} as const;
	return {
		packId,
		revision: 1,
		domain: hits.length === 1 ? (hits[0] ?? "general") : "general",
		narrative: byPack[packId],
		formatId: packId === "knowledge@1" ? "knowledge@1" : "shots@1",
	};
}

export function topicGuidance(route: TopicRoute) {
	return `${[
		"Giữ đúng câu hỏi chính và phạm vi bằng chứng.",
		evidence[route.domain],
		telling[route.narrative],
		"Hook mở bằng một chi tiết có thể nhìn thấy, tạo câu hỏi mà phần kết thực sự giải đáp.",
		"Mỗi cảnh làm rõ một ý mới. Giữ nhận diện series, cho thấy thay đổi qua hành động cụ thể.",
		"Rà lại lời hứa mở đầu, căn cứ của kết luận và sự khớp nhau giữa lời với hình trước khi trả kết quả.",
	].join(" ")} `;
}
