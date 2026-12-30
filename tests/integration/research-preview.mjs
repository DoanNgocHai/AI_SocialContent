import { readFileSync } from "node:fs";
import {
	inspectResearch,
	researchPlan,
	searchLibrary,
} from "../../apps/api/dist/modules/ai/research.js";
const { context, library, proposal } = JSON.parse(
	readFileSync("tests/fixtures/research-bus.json", "utf8"),
);
const plan = researchPlan(context);
console.log("DỮ LIỆU GIẢ ĐỊNH · Không gọi AI, không truy cập mạng");
console.log(plan.brief.topic);
console.log(plan.focus);
for (const q of proposal.questions) {
	console.log(q.question, q.criterion);
	console.log(
		"Đoạn gợi ý",
		searchLibrary(library, q.question).map((hit) => hit.document),
	);
}
const partial = inspectResearch(context, library, {
	...proposal,
	claims: proposal.claims.slice(0, 1),
});
console.log("Chỉ có kết luận về giờ đến", partial.next, partial.issues);
const pending = inspectResearch(context, library, proposal);
console.log("Đã bổ sung giới hạn của bảng giờ", pending.next);
const checked = inspectResearch(context, library, proposal, {
	digest: pending.digest,
	reviewer: "fixture-checker",
	verdicts: [
		{ id: "times", verdict: "SUPPORTED", reason: "Hai ghi nhận khớp giờ đến." },
		{
			id: "limits",
			verdict: "SUPPORTED",
			reason: "Sổ không ghi tốc độ hoặc thời gian dừng.",
		},
	],
});
console.log("Sau phản biện giả lập", checked.next);
if (checked.next !== "HOOK") throw Error("Hồ sơ chưa đủ điều kiện");
for (const c of checked.packet.claims)
	console.log(c.statement, c.limits, c.evidence);
