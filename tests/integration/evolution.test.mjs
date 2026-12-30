import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture } from "./evolution-preview.mjs";
import {
	proposeSkill,
	feedbackRoute,
	visualFeedback,
} from "../../apps/api/dist/modules/ai/skill-evolution.js";
const propose = (f) => proposeSkill(f.scope, f.events, f.code);
const compare = (f) => propose(f).compare(f.config, f.generate);
test("service failures and preferences do not train a shared skill", async () => {
	const f = await fixture();
	assert.equal(f.code, "REPEATED_FRAME");
	assert.equal(visualFeedback("continuity:4"), "BROKEN_CONTINUITY");
	for (const code of [
		"WAITING_QUOTA",
		"UNAVAILABLE",
		"MODEL",
		"CHANNEL_STYLE",
		"PERSONAL",
		"UNKNOWN",
		"MISSING_SOURCE",
	]) {
		assert.notEqual(feedbackRoute(code), "SKILL");
		f.events[1].code = code;
		assert.equal(propose(f).next, "KEEP");
	}
	for (const code of ["RIGHTS", "FACT"]) {
		f.events[1].code = code;
		assert.equal(propose(f).next, "BLOCK");
	}
});
test("scope is limited to workspace, channel, domain and exact version", async () => {
	const f = await fixture();
	for (const patch of [
		{ workspaceId: "other" },
		{ channelId: "other" },
		{ domain: "history" },
		{ confirmed: false },
		{ skill: { ...f.events[1].skill, revision: 2 } },
		{ topic: `${f.events[0].topic.toUpperCase()}!` },
		{ itemId: f.events[0].itemId },
		{ runId: f.events[0].runId },
	]) {
		const events = [f.events[0], { ...f.events[1], ...patch }];
		assert.equal(propose({ ...f, events }).next, "KEEP");
	}
	assert.equal(
		propose({ ...f, events: [f.events[0], f.events[0]] }).next,
		"KEEP",
	);
});
test("one field changes and the current skill remains immutable", async () => {
	const f = await fixture();
	const original = structuredClone(f.scope.base);
	const { proposal } = propose(f);
	assert.deepEqual(
		{ ...proposal.candidate, shot: original.shot, revision: 1 },
		original,
	);
	assert.equal(proposal.candidate.revision, 2);
	assert.deepEqual(proposal.rollback, f.events[0].skill);
	assert.deepEqual(original, f.scope.base);
	f.scope.base.shot = proposal.candidate.shot;
	assert.equal(propose(f).reason, "already-present");
	f.scope.base.shot = "x".repeat(799);
	assert.equal(propose(f).reason, "instruction-limit");
});
test("reject training leakage and missing out-of-domain controls before generating", async () => {
	const f = await fixture();
	let calls = 0;
	f.generate = async () => {
		calls++;
		return "text";
	};
	f.config.cases[2].domain = "practice";
	assert.equal((await compare(f)).next, "KEEP");
	f.config.cases[2].domain = "history";
	f.config.cases[0].topic = f.events[0].topic;
	assert.equal((await compare(f)).next, "KEEP");
	assert.equal(calls, 0);
});
test("paired jobs share conditions and blind cards contain no internal metadata", async () => {
	const f = await fixture();
	const jobs = [];
	const deck = await propose(f).compare(f.config, (job) => {
		jobs.push(job);
		return f.generate(job);
	});
	assert.equal(jobs.length, 6);
	for (let i = 0; i < jobs.length; i += 2) {
		const { instruction, ...first } = jobs[i];
		const { instruction: other, ...second } = jobs[i + 1];
		assert.deepEqual(first, second);
		assert.notEqual(instruction, other);
	}
	for (const card of deck.cards)
		assert.deepEqual(Object.keys(card).sort(), ["A", "B", "card", "topic"]);
	const result = deck.decide("reader", f.scope, f.ballotFor(deck));
	assert.equal(result.next, "MANUAL_REVIEW");
	assert.equal(result.wins, 2);
	assert.equal(f.scope.base.revision, 1);
});
test("stale, incomplete, duplicate or self ballots cannot advance", async () => {
	const f = await fixture();
	const deck = await compare(f),
		vote = f.ballotFor(deck);
	assert.equal(deck.decide("EDITOR", f.scope, vote).next, "KEEP");
	for (const raw of [
		{ ...vote, round: randomUUID() },
		{ ...vote, votes: vote.votes.slice(1) },
		{ ...vote, votes: vote.votes.map(() => vote.votes[0]) },
	]) {
		assert.equal(deck.decide("reader", f.scope, raw).next, "KEEP");
	}
	f.scope.base.revision++;
	assert.equal(deck.decide("reader", f.scope, vote).next, "KEEP");
});
test("critical errors, ties and regressions block even a candidate with wins", async () => {
	const f = await fixture();
	const deck = await compare(f);
	const critical = f.ballotFor(deck);
	critical.votes[0].critical = critical.votes[0].choice;
	assert.equal(deck.decide("reader", f.scope, critical).next, "KEEP");
	const tie = f.ballotFor(deck);
	tie.votes[0].choice = "TIE";
	assert.equal(deck.decide("reader", f.scope, tie).next, "KEEP");
	const control = await propose(f).compare(f.config, (job) =>
		job.domain === "history"
			? Promise.resolve(
					job.instruction === f.scope.base.shot ? "original" : "regression",
				)
			: f.generate(job),
	);
	const b = f.ballotFor(control);
	b.votes[2].choice = control.cards[2].A === "original" ? "A" : "B";
	const result = control.decide("reader", f.scope, b);
	assert.equal(result.wins, 2);
	assert.equal(result.regression, true);
	assert.equal(result.next, "KEEP");
});
test("failed generation is not scored as a skill failure", async () => {
	const f = await fixture();
	f.generate = async () => {
		throw Error("offline");
	};
	assert.deepEqual(await compare(f), {
		next: "KEEP",
		reason: "generation-failed",
	});
});

test("modified cards and a different base prompt invalidate a vote", async () => {
	const f = await fixture();
	const deck = await compare(f);
	const vote = f.ballotFor(deck);
	const other = structuredClone(f.scope);
	other.base.shot = "Khung đầu là toàn cảnh.";
	assert.equal(deck.decide("reader", other, vote).next, "KEEP");
	deck.cards[0].A = "Nội dung bị thay đổi";
	assert.equal(deck.decide("reader", f.scope, vote).next, "KEEP");
});
test("confirmed script issues only change story, never the pinned production rules", async () => {
	const f = await fixture();
	for (const e of f.events) e.code = "UNSUPPORTED_INFERENCE";
	const result = proposeSkill(f.scope, f.events, "UNSUPPORTED_INFERENCE");
	assert.equal(result.proposal.field, "story");
	assert.equal(result.proposal.candidate.shot, f.scope.base.shot);
	assert.deepEqual(
		result.proposal.candidate.production,
		f.scope.base.production,
	);
	assert.equal(proposeSkill(f.scope, f.events, "MODEL").next, "KEEP");
});
