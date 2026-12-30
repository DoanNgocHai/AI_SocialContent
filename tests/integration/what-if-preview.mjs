import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { inspectResearch } from "../../apps/api/dist/modules/ai/research.js";
import { hookRound } from "../../apps/api/dist/modules/ai/hooks.js";

export function example() {
	const { context, library, proposal } = JSON.parse(
		readFileSync("tests/fixtures/research-bus.json", "utf8"),
	);
	const set = JSON.parse(
		readFileSync("tests/fixtures/what-if-bus.json", "utf8"),
	);
	context.topic =
		"Nếu hai xe cùng xuất phát nhưng xe B vẫn tới trước năm phút, có biết xe nào chạy nhanh hơn không?";
	proposal.questions[0].question = context.topic;
	proposal.assumptions.push(set.scenario.change, set.scenario.heldFixed);
	const { digest } = inspectResearch(context, library, proposal);
	const review = {
		digest,
		reviewer: "checker",
		verdicts: proposal.claims.map((c) => ({
			id: c.id,
			verdict: "SUPPORTED",
			reason: "Đối chiếu với hai đoạn trong ví dụ.",
		})),
	};
	return { research: [context, library, proposal, review], set };
}
export function ballotFor(round, set) {
	return {
		round: round.round,
		votes: round.cards.map(({ card, opening }) => {
			const visual = opening === set.takes[3].opening;
			return {
				card,
				expectation: "Biết có đủ căn cứ so tốc độ không.",
				prediction: "Giải thích ảnh hưởng của thời gian dừng.",
				factual: true,
				honestFrame: true,
				answerable: true,
				clearAudio: true,
				clearMuted: visual,
				naturalClue: true,
				reason: visual
					? "Xe đứng yên cạnh đồng hồ đang chạy cho thấy điểm dễ nhầm."
					: "Cần nghe lời để hiểu giả định.",
			};
		}),
	};
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const { research, set } = example();
	const round = hookRound(research, set, "writer");
	if (!round.cards) throw Error(JSON.stringify(round));
	console.log("Ví dụ giả định · Phiếu đánh giá mẫu · Không đo lượt xem");
	for (const card of round.cards) console.log(card.opening, card.frame);
	const decision = round.decide("reader", ballotFor(round, set));
	if (decision.next !== "SCRIPT") throw Error(decision.next);
	console.log("Câu mở được chọn", decision.hooks[0].opening);
	console.log("Lý do", decision.reason);
	console.log("Manh mối", decision.clue);
	console.log("Câu chốt", decision.payoff);
}
