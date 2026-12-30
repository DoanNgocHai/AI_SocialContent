import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { editorialDecision } from "@ns/contracts";

function fixture() {
	const script = JSON.parse(
		readFileSync("specs/fixtures/topic-output.json", "utf8"),
	);
	script.shots[0].narration = "Tại sao tôi luôn mang ly cà phê ra hiên?";
	return {
		revision: 2,
		revisionRounds: 1,
		researcher: "research",
		author: "writer",
		director: "director",
		questions: ["why"],
		sources: [
			{
				id: "s",
				url: "https://example.test/interview",
				locator: "00:12",
				excerpt: "Tôi thích đón nắng ở hiên.",
				origin: "interview",
				opened: true,
			},
		],
		claims: [
			{
				id: "c",
				statement: "Người kể thích đón nắng ở hiên.",
				evidence: ["s"],
				disputed: false,
			},
		],
		hooks: ["Câu hỏi", "Một hành động", "Đảo thời gian"].map((angle, i) => ({
			id: String(i),
			angle,
			opening: [
				script.shots[0].narration,
				"Cà phê vừa nhỏ giọt, tôi đã nhìn ra hiên.",
				"Nắng lên rồi, quay lại lúc tôi bắt đầu pha.",
			][i],
			frame: script.shots[0].visual,
			promise: "Lý do ra hiên",
			claimIds: ["c"],
		})),
		selected: "0",
		payoff: 4,
		script,
		beats: script.shots.map((s, i) => ({
			purpose: s.narration,
			claimIds: i === 3 ? ["c"] : [],
			answers: i === 3 ? ["why"] : [],
		})),
		reviews: ["FACT", "VIEWER", "VISUAL"].map((kind) => ({
			kind,
			reviewer: "editor-" + kind,
			revision: 2,
			issues: [],
		})),
	};
}
test("editorial decision only releases a preview", () => {
	assert.equal(editorialDecision(fixture()).next, "READY_FOR_PREVIEW");
	const d = fixture();
	d.reviews[0].reviewer = d.researcher;
	d.reviews[1].revision--;
	d.reviews[2].reviewer = d.director;
	assert.deepEqual(editorialDecision(d).pending, ["FACT", "VIEWER", "VISUAL"]);
});
test("unread sources and syndication cannot corroborate a disputed promise", () => {
	const d = fixture();
	d.sources[0].opened = false;
	assert.equal(editorialDecision(d).next, "RESEARCH");
	d.sources[0].opened = true;
	d.claims[0].disputed = true;
	d.claims[0].evidence.push("copy");
	d.sources.push({
		...d.sources[0],
		id: "copy",
		url: "https://example.test/copy",
	});
	assert.equal(editorialDecision(d).next, "RESEARCH");
	d.sources[1].origin = "independent";
	assert.equal(editorialDecision(d).next, "READY_FOR_PREVIEW");
});
test("review routes the smallest repair and stops after two rounds", () => {
	const d = fixture();
	d.reviews[2].issues.push({
		at: "shot 2",
		problem: "Repeated movement",
		fix: "Follow the drip",
		route: "DIRECT",
		blocking: true,
	});
	assert.equal(editorialDecision(d).next, "DIRECT");
	d.beats[3].answers = [];
	assert.equal(editorialDecision(d).next, "SCRIPT");
	d.hooks[1].opening = d.hooks[0].opening;
	assert.equal(editorialDecision(d).next, "HOOK");
	d.revisionRounds = 2;
	assert.equal(editorialDecision(d).next, "WAITING_REVIEW");
});
test("hook, first image and payoff must remain linked after edits", () => {
	const d = fixture();
	d.beats[3].claimIds = [];
	assert.equal(editorialDecision(d).next, "SCRIPT");
	d.script.shots[0].visual = "New frame";
	assert.equal(editorialDecision(d).next, "HOOK");
	d.payoff = 9;
	assert.throws(() => editorialDecision(d));
});
