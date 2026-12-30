import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sample } from "./script-preview.mjs";
import { runReview } from "../../scripts/studio-review.mjs";
import {
	pipeProcess,
	nativeTransport,
	parseReply,
} from "../../scripts/studio-cli.mjs";

function fixture(t) {
	const dir = mkdtempSync(join(tmpdir(), "ns-cli-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const { research, selected, team } = sample();
	const request = { research, selected, actorId: "owner" };
	const calls = [];
	const host = {
		providers: ["claude", "codex", "gemini"],
		filename: join(dir, "test.sqlite"),
		authorize: (s) => s.actorId === "owner" && s.workspaceId === "fixture",
		async transport({ input, provider }) {
			const { job, schema } = JSON.parse(input);
			assert.ok(schema.type);
			calls.push(provider);
			if (provider === "claude")
				return JSON.stringify({
					type: "result",
					subtype: "success",
					is_error: false,
					result: JSON.stringify(await team.writer.run(job)),
				});
			if (provider === "codex")
				return `${JSON.stringify({
					type: "item.completed",
					item: {
						type: "agent_message",
						text: JSON.stringify(await team.fact.run(job)),
					},
				})}\n{"type":"turn.completed"}`;
			assert.equal(provider, "gemini");
			assert.equal(job.sources, undefined);
			return JSON.stringify({
				response: JSON.stringify(await team.viewer.run(job)),
			});
		},
	};
	return { calls, host, request };
}
test("pause, reopen, repair, replay without duplicate calls", async (t) => {
	const { calls, host, request } = fixture(t);
	const first = await runReview(request, { ...host, limit: 2 });
	assert.equal(first.next, "PAUSED");
	assert.equal(first.steps.length, 2);
	const end = await runReview(request, host);
	assert.equal(end.next, "DIRECT");
	assert.equal(end.round, 1);
	assert.equal(end.started, 4);
	assert.equal((await runReview(request, host)).started, 0);
	assert.deepEqual(calls, [
		"claude",
		"codex",
		"gemini",
		"claude",
		"codex",
		"gemini",
	]);
});
test("deny absent authority, absent transport, changed input and revoked access", async (t) => {
	const { calls, host, request } = fixture(t);
	assert.equal(
		(await runReview(request, { ...host, authorize: undefined })).next,
		"BLOCKED",
	);
	assert.equal(
		(await runReview(request, { ...host, transport: undefined })).next,
		"BLOCKED",
	);
	assert.equal(
		(await runReview({ ...request, selected: {} }, host)).next,
		"STALE",
	);
	assert.equal(calls.length, 0);
	let active = true;
	assert.equal(
		(
			await runReview(request, {
				...host,
				authorize: () => active,
				transport: (j) => {
					active = false;
					return host.transport(j);
				},
			})
		).next,
		"BLOCKED",
	);
	assert.equal((await runReview(request, host)).next, "BLOCKED");
	assert.equal(calls.length, 1);
});
test("malformed output is never replayed or retried automatically", async (t) => {
	const { request, host, calls } = fixture(t);
	const result = await runReview(request, {
		...host,
		transport: () => "invalid secret",
	});
	assert.equal(result.next, "FAILED");
	assert.ok(!JSON.stringify(result).includes("secret"));
	assert.equal((await runReview(request, host)).next, "FAILED");
	assert.equal(calls.length, 0);
});
test("concurrent callers do not share an unfinished response", async (t) => {
	const { request, host, calls } = fixture(t);
	const [a, b] = await Promise.all([
		runReview(request, host),
		runReview(request, host),
	]);
	assert.deepEqual([a.next, b.next].sort(), ["DIRECT", "RUNNING"]);
	assert.equal(calls.length, 6);
});
test("process bounds, literal stdin, no paid lease", async () => {
	const text = "ý tưởng & $(test)";
	assert.equal(
		await pipeProcess(
			[process.execPath, "-e", "process.stdin.pipe(process.stdout)"],
			text,
		),
		text,
	);
	await assert.rejects(
		pipeProcess([process.execPath, "-e", "setTimeout(()=>{},5000)"], "", {
			timeout: 100,
		}),
	);
	await assert.rejects(
		pipeProcess(
			[process.execPath, "-e", "process.stdout.write('a'.repeat(520000))"],
			"",
		),
	);
	await assert.rejects(
		nativeTransport(async () => ({ isolated: true, maxCharge: 1 }))({
			provider: "claude",
		}),
		/Blocked/,
	);
});

test("two providers keep separate briefs, repair and resume without Claude", async (t) => {
	const { request, host, calls } = fixture(t);
	const { team } = sample();
	delete host.providers;
	host.transport = async ({ provider, input }) => {
		const { job } = JSON.parse(input);
		calls.push(provider);
		if (provider === "codex") {
			const text = JSON.stringify(await team.writer.run(job));
			return [
				JSON.stringify({
					type: "item.completed",
					item: { type: "agent_message", text },
				}),
				'{"type":"turn.completed"}',
			].join("\n");
		}
		assert.equal(provider, "agy");
		if (job.narration) assert.equal(job.sources, undefined);
		const response = JSON.stringify(
			await team[job.narration ? "viewer" : "fact"].run(job),
		);
		return JSON.stringify({
			event: "result",
			result: { status: "SUCCESS", response },
		});
	};
	const result = await runReview(request, host);
	assert.equal(result.next, "DIRECT");
	assert.deepEqual(result.roles, {
		writer: "codex",
		fact: "agy",
		viewer: "agy",
	});
	assert.equal((await runReview(request, host)).started, 0);
	assert.deepEqual(calls, ["codex", "agy", "agy", "codex", "agy", "agy"]);
	assert.equal(
		(
			await runReview(request, {
				...host,
				providers: ["claude", "codex", "gemini"],
			})
		).next,
		"STALE",
	);
});
test("one provider cannot approve itself", async (t) => {
	const { host, request, calls } = fixture(t);
	for (const provider of ["codex", "agy"])
		assert.equal(
			(await runReview(request, { ...host, providers: [provider] })).next,
			"BLOCKED",
		);
	assert.equal(calls.length, 0);
});

test("Antigravity rejects ambiguous, partial and failed streams", () => {
	const ok = JSON.stringify({
		event: "result",
		result: { status: "SUCCESS", response: "{}" },
	});
	const fail = JSON.stringify({
		event: "result",
		result: { status: "ERROR", response: "{}" },
	});
	for (const raw of [
		fail,
		[ok, ok].join("\n"),
		'{"event":"init"}',
		`{"event":"tool_call"}\n${ok}`,
	])
		assert.throws(() => parseReply("agy", raw));
});
