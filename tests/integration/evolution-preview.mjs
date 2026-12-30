import { randomUUID, createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import {
	proposeSkill,
	visualFeedback,
} from "../../apps/api/dist/modules/ai/skill-evolution.js";
import { example, ballot } from "./direction-preview.mjs";
const hash = (s) => createHash("sha256").update(s).digest("hex");

export async function fixture() {
	const { prepare, research } = await example();
	const deck = prepare();
	const sample = ballot(deck);
	sample.findings[3].addsInformation = false;
	const decision = deck.reviewVisual(research, "external", sample);
	const { action, ...base } = JSON.parse(
		readFileSync("specs/fixtures/video-skill.json", "utf8"),
	);
	const scope = {
		workspaceId: "demo",
		channelId: "channel",
		domain: "practice",
		base,
	};
	const skill = { skillId: base.skillId, revision: base.revision };
	const code = visualFeedback(decision.findings[0].problem);
	const events = ["Làm bánh mì", "Pha cà phê"].map((topic) => ({
		workspaceId: scope.workspaceId,
		channelId: scope.channelId,
		domain: scope.domain,
		skill,
		runId: randomUUID(),
		itemId: randomUUID(),
		confirmed: true,
		topic,
		code,
	}));
	const cases = [
		[
			"Nấu cơm",
			"practice",
			"Cận nồi cơm rồi đổi góc nồi cơm.",
			"Nước sôi, hạt gạo nở, mặt cơm ráo.",
		],
		[
			"Lọc trà",
			"practice",
			"Hai góc cận ấm trà.",
			"Lá trà được giữ trên rây, nước trà chảy xuống ly.",
		],
		[
			"Lịch sử bến xe",
			"history",
			"Đối chiếu bến xe ở hai thời kỳ.",
			"Đối chiếu bến xe ở hai thời kỳ.",
		],
	];
	const config = {
		editor: "editor",
		model: "offline",
		settingsDigest: hash("fixture-v1"),
		minWins: 2,
		maxLosses: 0,
		cases: cases.map(([topic, domain]) => ({
			topic,
			domain,
			sourceDigest: hash(topic),
		})),
	};
	const generate = async ({ topic, instruction }) =>
		cases.find((row) => row[0] === topic)[instruction === base.shot ? 2 : 3];
	const ballotFor = (deck) => ({
		round: deck.round,
		votes: deck.cards.map(({ card, topic, A, B }) => ({
			card,
			choice:
				A === B
					? "TIE"
					: A === cases.find((c) => c[0] === topic)[3]
						? "A"
						: "B",
			critical: "NONE",
			reason:
				A === B ? "Hai bản giống nhau." : "Có hình ảnh cho thấy tiến triển.",
		})),
	});
	return { scope, events, config, generate, ballotFor, code };
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const f = await fixture();
	const proposal = proposeSkill(f.scope, f.events, f.code);
	console.log("Thử ngoại tuyến với đầu ra và phiếu mẫu. Không ghi thư viện.");
	console.log("Chỉ dẫn gốc", f.scope.base.shot);
	console.log("Đề xuất", proposal.proposal.candidate.shot);
	const round = await proposal.compare(f.config, f.generate);
	for (const c of round.cards) console.log(c.topic, c.A, c.B);
	const result = round.decide("reader", f.scope, f.ballotFor(round));
	console.log(
		result.next,
		"Thắng",
		result.wins,
		"Thua",
		result.losses,
		"Hòa trong nhóm",
		result.ties,
		"Giảm chất lượng ngoài nhóm",
		result.regression,
	);
}
