import { test } from "node:test";
import assert from "node:assert/strict";
import { sample } from "./script-preview.mjs";
import { reviewScript } from "../../apps/api/dist/modules/ai/script-review.js";
const run = ({ research, selected, team }) =>
	reviewScript(research, selected, team);

test("independent script reviews are isolated, bound to the copy and rerun after a targeted edit", async () => {
	const data = sample();
	const { viewer, fact } = data.team;
	const read = viewer.run,
		verify = fact.run;
	const seen = [];
	viewer.run = (job) => {
		seen.push(Object.keys(job).sort());
		return read(job);
	};
	fact.run = (job) => {
		assert.ok(job.sources.length);
		const reply = verify(job);
		job.copy[0].narration = "overwrite";
		return reply;
	};
	const result = await run(data);
	assert.equal(result.next, "DIRECT");
	assert.deepEqual(
		seen,
		Array.from({ length: 2 }, () => ["digest", "instruction", "narration"]),
	);
	const [initial, edited] = result.history;
	assert.notEqual(initial.digest, edited.digest);
	assert.equal(initial.fact.issues.length, 1);
	assert.equal(initial.viewer.issues.length, 1);
	assert.equal(initial.edits.length, 1);
	assert.deepEqual(
		initial.copy.flatMap((row, i) =>
			row.narration !== edited.copy[i].narration ? [i + 1] : [],
		),
		[4],
	);
	assert.equal(edited.copy[0].narration, data.selected.hooks[0].opening);
});

test("stale reviews, invalid identities and adapter failures cannot authorize direction", async () => {
	for (const scenario of [
		"self",
		"researcher",
		"stale",
		"timeout",
		"forged",
		"missing",
	]) {
		const data = sample();
		const { fact, viewer } = data.team;
		if (scenario === "self") viewer.id = " WRITER ";
		if (scenario === "researcher") fact.id = data.research[0].researcher;
		if (scenario === "timeout")
			viewer.run = async () => {
				throw Error("offline");
			};
		const verify = fact.run;
		let previous;
		fact.run = async (job) => {
			const reply = await verify(job);
			if (scenario === "stale") {
				previous ??= job.digest;
				reply.digest = previous;
			}
			if (scenario === "forged") reply.reviewer = "someone";
			if (scenario === "missing") delete reply.counterexample;
			return reply;
		};
		assert.equal((await run(data)).next, "REVIEW", scenario);
	}
});
test("two failed rewrites stop even when the reviewer keeps requesting edits", async () => {
	const data = sample();
	const { fact, writer } = data.team;
	const verify = fact.run,
		write = writer.run;
	fact.run = async (job) => ({ ...(await verify(job)), issues: [data.issue] });
	let attempts = 0;
	writer.run = async (job) => {
		const answer = await write(job);
		if (job.blocking) answer.edits[0].replacement.narration += ` ${++attempts}`;
		return answer;
	};
	const result = await run(data);
	assert.equal(result.next, "WAITING_REVIEW");
	assert.equal(result.history.length, 3);
	assert.equal(attempts, 2);
});
test("out-of-scope edits and stale edit commands stop the rewrite", async () => {
	for (const change of [
		(reply) => {
			reply.edits[0].line = 3;
		},
		(reply) => {
			reply.digest = "0".repeat(64);
		},
		(reply) => {
			reply.edits = [];
		},
	]) {
		const data = sample();
		const write = data.team.writer.run;
		data.team.writer.run = async (job) => {
			const answer = await write(job);
			if (job.blocking) change(answer);
			return answer;
		};
		assert.equal((await run(data)).next, "WAITING_REVIEW");
	}
});
test("bad sources outrank hook issues and a locked clue cannot be patched", async () => {
	for (const route of ["RESEARCH", "HOOK"]) {
		const data = sample();
		const verify = data.team.fact.run;
		data.team.fact.run = async (job) => ({
			...(await verify(job)),
			issues: [
				{ ...data.issue, line: 2 },
				...(route === "RESEARCH" ? [{ ...data.issue, route }] : []),
			],
		});
		const result = await run(data);
		assert.equal(result.next, route);
		assert.equal(result.history.length, 1);
	}
});
test("direction requires the approved copy and still needs an independent visual review", async () => {
	const data = sample();
	const result = await run(data);
	const script = {
		mode: "topic",
		shots: result.copy.map((row, i) => ({
			narration: row.narration,
			chapter: "Bến xe",
			scene: i < 3 ? "Giờ về" : "Đối chiếu",
			motion: "Push in",
			visual: i === 0 ? result.openingFrame : `Bus model ${i}`,
		})),
	};
	const check = () => result.checkDirection(data.research, "director", script);
	assert.deepEqual(check(), { next: "REVIEW", pending: ["VISUAL"] });
	script.shots[0].visual = "Other frame";
	assert.equal(check().next, "HOOK");
	script.shots[3].narration = "Đổi lời sau khi duyệt.";
	assert.equal(check().next, "SCRIPT");
	data.research[2].assumptions.push("Giả định mới");
	assert.equal(check().next, "RESEARCH");
	assert.equal((await run(data)).next, "RESEARCH");
});

test("a changed premise or approved closing must go back to hook selection before writing", async () => {
	for (const change of [
		(s) => {
			s.scenario.change = "Xe A xuất phát muộn hơn.";
		},
		(s) => {
			s.payoff = "Câu chốt mới chưa duyệt.";
		},
	]) {
		const data = sample();
		change(data.selected);
		let called = false;
		data.team.writer.run = async () => {
			called = true;
		};
		assert.equal((await run(data)).next, "HOOK");
		assert.equal(called, false);
	}
});
test("unknown evidence and missing answers stop before review", async () => {
	for (const next of ["RESEARCH", "SCRIPT"]) {
		const data = sample();
		const write = data.team.writer.run;
		data.team.writer.run = async (job) => {
			const draft = await write(job);
			if (next === "RESEARCH") draft[2].claimIds = ["invented"];
			else draft[2].answers = [];
			return draft;
		};
		assert.equal((await run(data)).next, next);
	}
});

test("sharing a reviewer needs explicit opt-in and cannot bypass authorship or research checks", async () => {
	const data = sample();
	const { team, research } = data;
	team.viewer.id = team.fact.id;
	assert.equal((await run(data)).reason, "independence");
	team.sharedReviewer = true;
	team.viewer.id = team.fact.id = research[0].researcher;
	assert.equal((await run(data)).reason, "independence");
	team.viewer.id = team.fact.id = team.writer.id;
	assert.equal((await run(data)).reason, "independence");
});
