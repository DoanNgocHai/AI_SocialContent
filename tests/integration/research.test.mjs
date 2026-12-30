import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
	researchPlan,
	searchLibrary,
	inspectResearch,
	evaluateResearchedDraft,
} from "../../apps/api/dist/modules/ai/research.js";
const fixture = () =>
	JSON.parse(readFileSync("tests/fixtures/research-bus.json", "utf8"));
const inspect = (f, r) => inspectResearch(f.context, f.library, f.proposal, r);
function review(f) {
	return {
		digest: inspect(f).digest,
		reviewer: "checker",
		verdicts: f.proposal.claims.map((c) => ({
			id: c.id,
			verdict: "SUPPORTED",
			reason: "Đã so sánh với sổ giờ mẫu.",
		})),
	};
}
test("local search and planning keep excerpts separate from instructions", () => {
	const f = fixture();
	assert.match(
		researchPlan({ ...f.context, topic: "Vì sao trí nhớ thay đổi?" }).focus,
		/quan sát ai/,
	);
	assert.match(
		researchPlan({ ...f.context, topic: "Động cơ điện" }).focus,
		/cơ chế/,
	);
	assert.equal(searchLibrary(f.library, "08:45")[0].document, "station");
	assert.equal(inspect(f).next, "REVIEW");
	const checked = inspect(f, review(f));
	assert.equal(checked.next, "HOOK");
	assert.equal(checked.packet.sources.length, 2);
	assert.equal(
		checked.packet.sources[0].excerpt,
		f.library[0].passages[0].text,
	);
	assert.deepEqual(checked.packet.claims[1].answers, ["speed"]);
	f.library[0].kind = "SNIPPET";
	assert.equal(
		searchLibrary(f.library, "08:45").some((x) => x.document === "station"),
		false,
	);
	assert.equal(inspect(f, review(f)).next, "RESEARCH");
});
test("review is invalidated by changed scope, sources, or claims", () => {
	for (const edit of [
		(f) => {
			f.context.revision++;
		},
		(f) => {
			f.context.workspaceId = "other";
		},
		(f) => {
			f.context.packId = "guide@1";
		},
		(f) => {
			f.library[0].passages[0].text += " Correction";
		},
		(f) => {
			f.proposal.claims[0].statement = "Changed";
		},
	]) {
		const f = fixture(),
			r = review(f);
		edit(f);
		assert.equal(inspect(f, r).next, "REVIEW");
	}
	const f = fixture(),
		r = review(f);
	assert.equal(inspect(f, { ...r, reviewer: "ANALYST" }).next, "REVIEW");
	r.verdicts[0].verdict = "REJECTED";
	assert.equal(inspect(f, r).next, "RESEARCH");
});
test("disputes require independent evidence, a reconciliation and reviewer agreement", () => {
	const f = fixture(),
		c = f.proposal.claims[0];
	c.disputed = true;
	assert.equal(inspect(f, review(f)).next, "RESEARCH");
	c.reconciliation =
		"Sổ và quan sát thống nhất về giờ đến, chưa đủ để kết luận tốc độ.";
	assert.equal(inspect(f, review(f)).next, "HOOK");
	const r = review(f);
	r.verdicts[0].verdict = "DISPUTED";
	assert.equal(inspect(f, r).next, "RESEARCH");
	c.support[1].document = "reprint";
	assert.ok(inspect(f).issues.includes("corroborate:times"));
	f.library[2].origin = "other";
	f.library[2].url = `${f.library[0].url}?utm_source=mirror#copy`;
	assert.equal(inspect(f, review(f)).next, "RESEARCH");
	c.counter = [c.support[0]];
	assert.ok(inspect(f).issues.includes("conflicting-citation:times"));
});
test("unknown passages, missing answers and forged metadata are blocked", () => {
	const f = fixture();
	f.proposal.claims.pop();
	assert.ok(inspect(f).issues.includes("missing:speed"));
	f.proposal.claims[0].support[0].passage = "unknown";
	assert.ok(inspect(f).issues.includes("unverified:times:station:unknown"));
	f.proposal.claims[0].support[0].opened = true;
	assert.throws(() => inspect(f));
});
test("editorial review requires claims answering the actual question", () => {
	const f = fixture(),
		r = review(f);
	const script = JSON.parse(
		readFileSync("specs/fixtures/topic-output.json", "utf8"),
	);
	const body = {
		author: "a",
		director: "d",
		revisionRounds: 0,
		script,
		selected: "0",
		payoff: 2,
		hooks: [0, 1, 2].map((i) => ({
			id: String(i),
			angle: `Angle ${i}`,
			opening: script.shots[i].narration,
			frame: script.shots[i].visual,
			promise: "Answer",
			claimIds: ["times"],
		})),
		beats: script.shots.map((s, i) => ({
			purpose: s.narration,
			answers: i === 1 ? ["arrival", "speed"] : [],
			claimIds: i === 1 ? ["times"] : [],
		})),
		reviews: [],
	};
	const decide = () =>
		evaluateResearchedDraft(f.context, f.library, f.proposal, r, body);
	assert.deepEqual(decide().issues.SCRIPT, ["answer:2:speed"]);
	body.revisionRounds = 2;
	assert.equal(decide().next, "WAITING_REVIEW");
	body.revisionRounds = 0;
	body.beats[1].claimIds.push("limits");
	assert.equal(decide().next, "REVIEW");
	body.sources = [];
	assert.throws(decide);
});

test("a lead or a disputed verdict cannot sign off on its own research", () => {
	const f = fixture(),
		r = review(f);
	r.verdicts.pop();
	assert.ok(inspect(f, r).pending.includes("review:limits"));
	f.proposal.claims[1].support = [];
	assert.equal(inspect(f, review(f)).next, "RESEARCH");
	f.proposal.claims[1].support = [{ document: "station", passage: "p1" }];
	f.proposal.claims[1].counter = [{ document: "observer", passage: "p1" }];
	const result = inspect(f, review(f));
	assert.ok(result.issues.includes("corroborate:limits"));
	assert.ok(result.issues.includes("explain-difference:limits"));
});
