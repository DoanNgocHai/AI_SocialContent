import { pathToFileURL } from "node:url";
import { example, ballotFor } from "./what-if-preview.mjs";
import { hookRound } from "../../apps/api/dist/modules/ai/hooks.js";
import { reviewScript } from "../../apps/api/dist/modules/ai/script-review.js";

export function sample() {
	const { research, set } = example();
	const deck = hookRound(research, set, "writer");
	const selected = deck.decide("reader", ballotFor(deck, set));
	const issue = {
		line: 4,
		problem: "Kết luận tốc độ từ thời gian tới bến.",
		impact: "Người xem có thể nhầm thời gian dừng với thời gian xe chạy.",
		fix: "Chỉ so sánh tổng thời gian hành trình.",
		route: "SCRIPT",
		blocking: true,
	};
	const line = (narration, purpose, claimIds = [], answers = []) => ({
		narration,
		purpose,
		claimIds,
		answers,
	});
	const team = {
		writer: {
			id: "writer",
			async run(job) {
				if (job.blocking)
					return {
						digest: job.digest,
						edits: [
							{
								line: 4,
								replacement: line(
									"Năm phút ấy chỉ là chênh lệch tổng thời gian hành trình.",
									"Giới hạn kết luận",
									["times", "limits"],
								),
								reason: "Chưa đủ dữ kiện để so sánh tốc độ khi xe chạy.",
							},
						],
					};
				return [
					line(job.brief.opening, "Đặt giả định"),
					line(job.brief.clue, "Chỉ ra thời gian dừng", ["limits"]),
					line(
						"Giữ nguyên giờ đến, xe B về bến lúc tám giờ bốn mươi, sớm hơn xe A năm phút.",
						"Đối chiếu",
						["times"],
						["arrival"],
					),
					line("Vậy xe B chắc chắn đã chạy nhanh hơn.", "Diễn giải", ["times"]),
					line(
						"Thử hình dung xe A phải dừng đón khách lâu hơn. Khoảng chờ ấy cũng được cộng vào giờ đi đường.",
						"Phản ví dụ giả định",
						["limits"],
					),
					line(job.brief.payoff, "Trả lời", ["times", "limits"], ["speed"]),
				];
			},
		},
		fact: {
			id: "checker",
			async run({ copy, digest }) {
				return {
					digest,
					counterexample:
						"Xe A có thể dừng lâu hơn xe B dù hai xe chạy cùng tốc độ trên cùng quãng đường.",
					conclusion: "Giờ đến không tách được thời gian dừng.",
					issues: copy[3].narration.includes("chắc chắn") ? [issue] : [],
				};
			},
		},
		viewer: {
			id: "listener",
			async run({ digest, narration }) {
				return {
					digest,
					expectation: "Về trước có chứng minh chạy nhanh hơn không?",
					takeaway: "Đồng hồ tính cả thời gian dừng.",
					issues: narration[3].includes("chắc chắn")
						? [
								{
									...issue,
									problem: "Câu này trái với lời kết.",
									impact: "Không rõ nên tin kết luận nào.",
								},
							]
						: [],
				};
			},
		},
	};
	return { research, selected, team, issue };
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const { research, selected, team } = sample();
	const result = await reviewScript(research, selected, team);
	if (result.next !== "DIRECT") throw Error(result.next);
	console.log("Ví dụ ngoại tuyến · Phản biện mẫu");
	for (const round of result.history) {
		console.log("Bản", round.round + 1, round.copy[3].narration);
		for (const issue of [...round.fact.issues, ...round.viewer.issues])
			console.log(issue.problem, issue.fix);
	}
	console.log("Lời kể chuyển cho đạo diễn");
	for (const line of result.copy) console.log(line.narration);
}
