import { test } from "node:test";
import assert from "node:assert/strict";
import { hookBrief } from "@ns/contracts";
import {
	hookRound,
	evaluateHookScript,
} from "../../apps/api/dist/modules/ai/hooks.js";
import { example, ballotFor } from "./what-if-preview.mjs";

test("What if applies across science, history, memory and daily decisions", () => {
	for (const topic of [
		"Nếu bóng đèn không tỏa nhiệt?",
		"Giả sử một bức thư đến trễ một ngày",
		"What if we all remember a different ending?",
		"Thử tưởng tượng bạn bỏ lỡ chuyến tàu",
	]) {
		assert.equal(hookBrief(topic).whatIf, true);
	}
	assert.equal(hookBrief("Vì sao ký ức thay đổi?").whatIf, false);
});
test("unreviewed evidence, an invented claim and hidden assumptions cannot reach a ballot", () => {
	const { research, set } = example();
	const run = () => hookRound(research, set, "writer");
	const review = research.pop();
	assert.equal(run().next, "REVIEW");
	assert.ok(!run().cards);
	research.push(review);
	assert.ok(
		hookRound(
			research,
			{ ...set, scenario: undefined },
			"writer",
		).issues.includes("missing-scenario"),
	);
	assert.ok(
		hookRound(
			research,
			{ ...set, payoff: "Xe B chắc chắn chạy nhanh hơn." },
			"writer",
		).issues.includes("unconditional-payoff"),
	);
	const changed = structuredClone(set);
	changed.scenario.change = "Bỏ tất cả trạm dừng của xe B.";
	assert.equal(hookRound(research, changed, "writer").next, "RESEARCH");
	set.claimIds.push("made-up");
	set.takes[1].opening = set.takes[0].opening;
	set.takes[2].opening = "Xe B chắc chắn nhanh hơn.";
	assert.deepEqual(run().issues.sort(), [
		"duplicate-opening",
		"evidence",
		"unmarked-assumption",
	]);
});
test("blind review rejects self-votes, stale cards, incomplete ballots, misleading visuals and ties", () => {
	const { research, set } = example();
	const round = hookRound(research, set, "writer");
	assert.deepEqual(Object.keys(round.cards[0]).sort(), [
		"card",
		"frame",
		"opening",
	]);
	const b = ballotFor(round, set);
	assert.equal(round.decide("writer", b).next, "REVIEW");
	assert.equal(
		round.decide("reader", ballotFor(hookRound(research, set, "writer"), set))
			.next,
		"REVIEW",
	);
	assert.equal(
		round.decide("reader", { ...b, votes: b.votes.slice(1) }).next,
		"REVIEW",
	);
	const winning = b.votes.find((v) => v.clearMuted);
	winning.honestFrame = false;
	assert.equal(round.decide("reader", b).next, "REVIEW");
	for (const v of b.votes) v.answerable = false;
	assert.equal(round.decide("reader", b).next, "HOOK");
});
test("selected hook locks the opening, first frame, answer and research snapshot", () => {
	const { research, set } = example();
	const round = hookRound(research, set, "writer");
	const selected = round.decide("reader", ballotFor(round, set));
	assert.equal(selected.next, "SCRIPT");
	assert.equal(selected.hooks[0].angle, "VISUAL");
	const winner = selected.hooks[0];
	const shots = [
		winner.opening,
		selected.clue,
		"Xe B tới trước năm phút.",
		selected.payoff,
	].map((narration, i) => ({
		chapter: "Bến xe",
		scene: i < 2 ? "Đồng hồ" : "Điểm đến",
		narration,
		visual: i === 0 ? winner.frame : `Bus angle ${i}`,
		motion: "Slow push",
	}));
	const body = {
		author: "writer",
		director: "director",
		revisionRounds: 0,
		payoff: 4,
		script: { mode: "topic", shots },
		beats: shots.map((s, i) => ({
			purpose: s.narration,
			answers: i === 3 ? ["arrival", "speed"] : [],
			claimIds: i === 3 ? ["times", "limits"] : [],
		})),
		reviews: [],
	};
	const decide = () => evaluateHookScript(research, selected, body);
	assert.equal(decide().next, "REVIEW");
	shots[0].visual = "Wrong opening";
	assert.equal(decide().next, "HOOK");
	shots[0].visual = winner.frame;
	shots[3].narration = "Xe B chạy nhanh hơn.";
	assert.equal(decide().next, "SCRIPT");
	research[0].revision++;
	assert.equal(decide().next, "RESEARCH");
});
