import { skySources, paired } from "./editorial-evidence.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { EditorialStart } from "@ns/contracts";
import { advance, sourcesFor } from "../../scripts/editorial-pipeline.mjs";
import { hasRoom, quotaIssue } from "../../scripts/editorial-host.mjs";
import { editorialFixture, reviewedScenes } from "./editorial-fixture.mjs";

const quote = "Ánh sáng xanh bị tán xạ mạnh hơn ánh sáng đỏ.";
const fixture = () =>
	editorialFixture(
		JSON.parse(readFileSync("tests/fixtures/sky-example.json", "utf8")),
	);
const input = () => ({
	start: EditorialStart.parse({
		research: "multi@1",
		runId: randomUUID(),
		revision: 0,
		consent: true,
		brief: {
			topic: "Vì sao bầu trời có màu xanh?",
			style: "",
			pace: 4,
			direction: "shot",
		},
		instruction: "story",
		packId: "knowledge@1",
	}),
	round: 0,
});
const search = async () => skySources(quote);
const pass = (p) => ({
	digest: p.digest,
	flow: reviewedScenes(p),
	answer: "Vì ánh sáng xanh bị tán xạ.",
	scores: [8, 6, 7],
	facts: "SUPPORTED",
	issues: [],
	comparison: "AGREE",
	evidence: paired(p, quote),
});
test("research limits query to fixed host, cleans search terms and ignores duplicate documents", async () => {
	const seen = [];
	const result = await sourcesFor("Nếu Trái Đất ngừng quay", async (url) => {
		seen.push(url);
		if (url.hostname !== "vi.wikipedia.org")
			return new Response(null, { status: 503 });
		assert.equal(url.origin, "https://vi.wikipedia.org");
		assert.equal(url.searchParams.get("gsrsearch").startsWith("Nếu"), false);
		return Response.json({
			query: {
				pages: [
					{
						pageid: 42,
						title: "Trái Đất ngừng quay",
						extract: `Trái Đất ngừng quay ${quote}`.repeat(4),
					},
				],
			},
		});
	});
	assert.equal(seen[0].searchParams.get("gsrsearch"), "Trái Đất ngừng quay");
	assert.equal(result.length, 1);
	assert.match(result[0].url, /curid=42$/);
});
test("single compact review asks for hook rewrite and rechecks new draft", async () => {
	const job = input(),
		calls = [];
	const ask = async (provider, p) => {
		calls.push(provider);
		if (provider === "codex") {
			const value = fixture();
			if (p.feedback) {
				assert.equal(p.feedback.issues[0].kind, "HOOK");
				value.editorial.hooks[0].opening = value.observe[0].narration =
					"Cùng một lớp không khí, sao trời xanh mà gần ta lại trong suốt?";
			}
			return value;
		}
		assert.equal(
			p.lines.some((x) => x.includes("Documentary")),
			false,
		);
		return job.round
			? pass(p)
			: {
					...pass(p),
					scores: [4, 8, 5],
					issues: [{ kind: "HOOK", line: 1, fix: "Nêu câu hỏi chính" }],
				};
	};
	for (const state of [
		"WRITING",
		"REVIEWING",
		"REVISING",
		"REVIEWING",
		"SUCCEEDED",
	])
		assert.equal(await advance(job, { search, ask }), state);
	assert.deepEqual(calls, ["codex", "agy", "codex", "agy"]);
	assert.equal(job.summary.round, 1);
	assert.equal(job.summary.corroboratingSources, 2);
	assert.equal(job.sources.length, 2);
	assert.equal(job.output.mode, "topic");
	assert.match(job.output.shots[0].narration, /Cùng một lớp/);
});
test("no source, incorrect digest, invented quotes, low score and invalid references stop approval", async () => {
	assert.equal(
		await advance(input(), { search: async () => [] }),
		"INSUFFICIENT",
	);
	for (const patch of [
		{ digest: "a".repeat(64) },
		{
			evidence: [
				{ source: 1, line: 1, quote: "Mặt trời luôn chiếu sáng màu tím." },
			],
		},
		{ issues: [{ kind: "FACT", line: 24, fix: "Xem lại dữ kiện" }] },
	]) {
		const job = { ...input(), sources: await search(), draft: fixture() };
		await assert.rejects(
			advance(job, { ask: async (_, p) => ({ ...pass(p), ...patch }) }),
		);
		assert.equal(job.output, undefined);
	}
	for (const patch of [
		{ facts: "FICTION" },
		{ scores: [6, 3, 5] },
		{ scores: [7, 8, 5] },
		{ facts: "REVISE" },
		{ facts: "INSUFFICIENT" },
		{ evidence: [] },
	]) {
		const job = {
			...input(),
			round: 2,
			sources: await search(),
			draft: fixture(),
		};
		assert.equal(
			await advance(job, { ask: async (_, p) => ({ ...pass(p), ...patch }) }),
			"DRAFT",
		);
		assert.ok(job.preview.output.shots.length > 0);
		assert.equal(job.output, undefined);
	}
});
test("missing quota, credit purchase path and reserve thresholds fail closed", () => {
	const report = {
		planType: "plus",
		credits: { hasCredits: false },
		primary: { usedPercent: 70 },
		secondary: { usedPercent: 30 },
	};
	const team = { ...report, planType: "team" };
	assert.ok(hasRoom("codex", team));
	assert.equal(
		quotaIssue("codex", { ...team, credits: undefined }),
		"CODEX_CREDITS",
	);
	assert.equal(
		quotaIssue("codex", { ...team, credits: { hasCredits: true } }),
		"CODEX_CREDITS",
	);
	assert.equal(
		quotaIssue("codex", { ...team, planType: "other" }),
		"CODEX_PLAN",
	);
	assert.equal(
		quotaIssue("codex", {
			...team,
			primary: { usedPercent: 95, windowDurationMins: 300 },
		}),
		"CODEX_SHORT",
	);
	assert.equal(
		quotaIssue("codex", {
			...team,
			secondary: { usedPercent: 99, windowDurationMins: 10080 },
		}),
		"CODEX_WEEK",
	);
	assert.equal(
		quotaIssue("codex", { ...team, secondary: null }),
		"CODEX_CHECK",
	);
	assert.ok(hasRoom("codex", report));
	for (const value of [
		undefined,
		{ ...report, primary: null },
		{ ...report, secondary: { usedPercent: 95 } },
		{ ...report, credits: { hasCredits: true } },
	])
		assert.equal(hasRoom("codex", value), false);
	const agy = (n) => ({
		status: "SUCCESS",
		command: {
			data: {
				groups: [{ buckets: [{ id: "gemini-weekly", remaining_fraction: n }] }],
			},
		},
	});
	assert.ok(hasRoom("agy", agy(0.9)));
	assert.equal(quotaIssue("agy", agy(0.09)), "AGY_WEEK");
	assert.equal(quotaIssue("agy", agy(null)), "AGY_CHECK");
	for (const n of [0, 0.08, undefined, NaN, 2])
		assert.equal(hasRoom("agy", agy(n)), false);
});
test("public adapters tolerate Wikipedia downtime and merge mirrored research", async () => {
	const urls = [];
	const memory =
		"Shared false memories have been observed for specific examples of the visual Mandela effect. Participants repeatedly selected a similar wrong version.";
	const cross = (title, DOI, abstract, publisher) => ({
		title: [title],
		DOI,
		abstract,
		publisher,
	});
	const data = await sourcesFor("Hiệu ứng Mandela", async (url, opts) => {
		urls.push([url.hostname, opts.redirect]);
		switch (url.hostname) {
			case "www.ebi.ac.uk":
				return Response.json({
					resultList: {
						result: [
							{
								journalTitle: "Psychology",
								source: "MED",
								id: "42",
								title: "The Mandela effect and memory",
								doi: "10.1234/AbC",
								abstractText: memory,
							},
							{
								journalTitle: "Withdrawn",
								source: "MED",
								id: "12",
								title: "The Mandela effect",
								isRetracted: "Y",
								abstractText: memory,
							},
						],
					},
				});
			case "api.crossref.org":
				return Response.json({
					message: {
						items: [
							cross(
								"Other title for the Mandela effect",
								"10.1234/abc",
								"An overview of the Mandela effect in icon recognition discusses a set of tasks involving changes in visual perception.",
								"B",
							),
							cross(
								"Understanding the Mandela effect",
								"10.2345/test",
								"The Mandela effect refers to systematic errors of recall. A separate sample was asked to reconstruct details of familiar logos.",
								"C",
							),
							cross(
								"Copies of the Mandela effect",
								"10.2345/copy",
								memory,
								"D",
							),
							cross(
								"A biography of Nelson Mandela",
								"10.2345/bio",
								"Nelson Mandela was a South African politician. This is a study about a historical life and political change.",
								"E",
							),
						],
					},
				});
			default:
				throw Error("offline");
		}
	});
	assert.deepEqual(urls.map(([host]) => host).sort(), [
		"api.crossref.org",
		"vi.wikipedia.org",
		"www.ebi.ac.uk",
	]);
	assert.ok(urls.every(([, r]) => r === "error"));
	assert.deepEqual(
		data.map((d) => d.url),
		["https://europepmc.org/article/MED/42", "https://doi.org/10.2345/test"],
	);
});
test("only trusted NASA URLs, relevant results and at most three documents", async () => {
	const data = await sourcesFor("Vì sao bầu trời có màu xanh?", async (url) => {
		if (url.hostname === "science.nasa.gov")
			return Response.json(
				[
					"https://science.nasa.gov.evil.test/path",
					"https://science.nasa.gov/earth/light/",
				].map((link) => ({
					link,
					title: { rendered: "Rayleigh scattering and the sky" },
					content: {
						rendered:
							"<p>Rayleigh scattering of sunlight gives us a blue sky on clear days. The colors change at twilight due to the longer atmospheric path.</p>",
					},
				})),
			);
		if (url.hostname === "api.crossref.org")
			return Response.json({
				message: {
					items: ["one", "two", "three"].map((word, i) => ({
						title: [`Rayleigh scattering ${word}`],
						DOI: `10.1234/${word}`,
						publisher: word,
						abstract: [
							"We observe Rayleigh scattering of blue wavelengths and analyze color variation under cloudless conditions over land.",
							"Rayleigh scattering in the sky is modeled by different groups studying the details of light interaction with gases.",
							"This paper on Rayleigh scattering describes the way the atmosphere changes how we see sunset colors on a clear evening.",
						][i],
					})),
				},
			});
		return new Response(null, { status: 503 });
	});
	assert.equal(data.length, 3);
	assert.equal(data[0].url, "https://science.nasa.gov/earth/light/");
	assert.ok(!data[0].text.includes("<p>"));
});
test("one source supports only a draft, conflicting or unrelated citations cannot approve", async () => {
	const docs = await search();
	for (const set of [
		[docs[0]],
		[docs[0], { ...docs[1], origin: docs[0].origin }],
		[
			{ ...docs[0], author: "Same" },
			{ ...docs[1], author: "Same" },
		],
	]) {
		const job = input();
		assert.equal(
			await advance(job, { search: async () => set, ask: assert.fail }),
			"WRITING",
		);
		assert.equal(
			await advance(job, {
				ask: async (provider) => {
					assert.equal(provider, "codex");
					return fixture();
				},
			}),
			"DRAFT",
		);
		assert.equal(job.output, undefined);
		assert.equal(job.preview.review.reason, "NO_SUPPORT");
		assert.ok(job.preview.output.shots.length > 0);
	}
	for (const [index, change] of [
		(v) => ({ ...v, comparison: "CONFLICT" }),
		(v) => ({ ...v, comparison: "DEPENDENT" }),
		(v) => ({ ...v, comparison: "UNCLEAR" }),
		(v) => ({ ...v, evidence: [v.evidence[0], v.evidence[0]] }),
		(v) => ({ ...v, evidence: [v.evidence[0], { ...v.evidence[1], line: 1 }] }),
	].entries()) {
		const job = { ...input(), sources: docs, draft: fixture() };
		if (index >= 3) {
			assert.equal(
				await advance(job, { ask: async (_, p) => change(pass(p)) }),
				"REVIEWING",
			);
			assert.equal(job.output, undefined);
		}
		assert.equal(
			await advance(job, { ask: async (_, p) => change(pass(p)) }),
			"DRAFT",
		);
		assert.ok(job.preview.output.shots.length > 0);
		assert.equal(job.output, undefined);
	}
});

test("topic routing resolves Vietnamese aliases and avoids irrelevant medical matches", async () => {
	const calls = [];
	const fake = async (url) => {
		calls.push(url);
		if (url.hostname === "vi.wikipedia.org")
			return Response.json({
				query: {
					pages: [
						{
							pageid: 5,
							title: "Hiệu ứng bươm bướm",
							langlinks: [{ title: "Butterfly effect" }],
							extract:
								"Hiệu ứng bươm bướm là cách gọi khác của hiệu ứng cánh bướm. Thay đổi nhỏ ở điều kiện ban đầu có thể gây ra khác biệt lớn.",
						},
					],
				},
			});
		return new Response(null, { status: 503 });
	};
	const docs = await sourcesFor("Hiệu ứng cánh bướm", fake);
	assert.equal(docs.length, 1);
	assert.equal(
		calls
			.find((u) => u.hostname === "api.crossref.org")
			.searchParams.get("query.title"),
		"Butterfly effect",
	);
	await sourcesFor("Lạm phát", fake);
	assert.ok(!calls.some((u) => u.hostname === "www.ebi.ac.uk"));
});

test("three documents but no support returns editable scenes immediately, without marking them verified", async () => {
	const sources = await search();
	sources.push({
		...sources[1],
		url: "https://doi.org/10.1234/extra",
		title: "Other context",
		origin: "Other",
	});
	const job = { ...input(), sources, draft: fixture() };
	const calls = [];
	const state = await advance(job, {
		ask: async (provider, p) => {
			calls.push(provider);
			return {
				...pass(p),
				facts: "INSUFFICIENT",
				comparison: "UNCLEAR",
				issues: [{ line: 2, kind: "FACT", fix: "Kiểm tra lời dẫn" }],
				evidence: [],
			};
		},
	});
	assert.equal(state, "DRAFT");
	assert.equal(job.output, undefined);
	assert.equal(job.preview.review.reason, "NO_SUPPORT");
	assert.equal(job.preview.review.focus, job.preview.output.shots[1].narration);
	assert.equal(job.sources.length, 3);
	assert.deepEqual(calls, ["agy"]);
});
test("an unchanged rewrite returns the last valid draft, never a successful verdict", async () => {
	const job = { ...input(), sources: await search(), draft: fixture() };
	assert.equal(
		await advance(job, {
			ask: async (_, p) => ({ ...pass(p), facts: "REVISE" }),
		}),
		"REVISING",
	);
	assert.equal(await advance(job, { ask: async () => fixture() }), "DRAFT");
	assert.equal(job.preview.review.reason, "UNCHANGED");
	assert.equal(job.output, undefined);
});
test("the reviewer can correct the line numbers without a second writer", async () => {
	const job = { ...input(), sources: await search(), draft: fixture() };
	const ask = async (provider, p) => {
		assert.equal(provider, "agy");
		assert.equal(p.evidenceTarget.line, p.editorial.payoff);
		assert.equal(p.evidenceTarget.narration, p.lines[p.editorial.payoff - 1]);
		return p.recheck
			? pass(p)
			: { ...pass(p), evidence: pass(p).evidence.slice(0, 1) };
	};
	assert.equal(await advance(job, { ask }), "REVIEWING");
	assert.equal(job.output, undefined);
	assert.equal(await advance(job, { ask }), "SUCCEEDED");
	assert.equal(job.summary.corroboratingSources, 2);
});
test("one citation recheck counts toward the two review limit", async () => {
	const job = { ...input(), sources: await search(), draft: fixture() };
	let reviews = 0;
	const ask = async (provider, p) => {
		if (provider === "codex") {
			const draft = fixture();
			draft.editorial.limits = "Đã giới hạn phạm vi trong bầu khí quyển.";
			return draft;
		}
		reviews++;
		return reviews === 1
			? { ...pass(p), evidence: [] }
			: { ...pass(p), scores: [4, 3, 2] };
	};
	for (const expected of ["REVIEWING", "DRAFT"])
		assert.equal(await advance(job, { ask }), expected);
	assert.equal(reviews, 2);
	assert.equal(job.stopReason, "HOOK");
	assert.equal(job.output, undefined);
});
test("search retries a missing index once and retains the explanatory passage", async () => {
	let indexCalls = 0;
	const wiki = [];
	const sentence =
		"Blue sky is explained by the Rayleigh scattering of sunlight in the atmosphere.";
	const items = await sourcesFor(
		"Tại sao bầu trời lại có màu xanh?",
		async (url) => {
			if (url.hostname === "vi.wikipedia.org") {
				wiki.push(url.searchParams.get("gsrsearch"));
				return Response.json({});
			}
			if (url.hostname === "science.nasa.gov")
				return Response.json([
					{
						title: { rendered: "Rayleigh scattering of light" },
						link: "https://science.nasa.gov/earth/light/",
						content: {
							rendered:
								"A photo of Rayleigh scattering and light. " +
								"This section details the origins of the photo. ".repeat(40) +
								sentence,
						},
					},
				]);
			indexCalls++;
			if (indexCalls === 1) return new Response(null, { status: 503 });
			return Response.json({
				message: {
					items: [
						{
							DOI: "10.1234/optics",
							publisher: "Optics",
							title: ["Rayleigh scattering"],
							abstract:
								"Optical effects include the blue hues of an afternoon sky. Molecular Rayleigh scattering affects different visible wavelengths to varying degrees.",
						},
					],
				},
			});
		},
	);
	assert.deepEqual(wiki, ["bầu trời lại có màu xanh", "Tán xạ Rayleigh"]);
	assert.equal(indexCalls, 2);
	assert.equal(items.length, 2);
	assert.ok(items[0].text.includes(sentence));
});

test("V04–05: three briefs use distinct story beats without bypassing the evidence gate", async () => {
	for (const [topic, packId, phrase] of [
		["Hiệu ứng Mandela", "knowledge@1", /hai khung đối chiếu/],
		["Nếu Trái Đất ngừng quay trong 5 giây", "knowledge@1", /hệ quy chiếu/],
		[
			"Truyện hư cấu · Một người nhận được cuộc gọi từ chính mình trong tương lai",
			"story@1",
			/trạng thái từng đạo cụ/,
		],
	]) {
		const job = input();
		job.start.brief.topic = topic;
		job.start.packId = packId;
		let lookups = 0;
		const stop = new Error("inspect only");
		const options = {
			search: async () => {
				lookups++;
				return search();
			},
			ask: async (provider, p) => {
				assert.equal(provider, "codex");
				assert.match(p.instruction, phrase);
				assert.match(p.instruction, /Insert shot/);
				assert.equal(p.sources.length, packId === "story@1" ? 0 : 2);
				throw stop;
			},
		};
		assert.equal(await advance(job, options), "WRITING");
		assert.equal(lookups, packId === "story@1" ? 0 : 1);
		await assert.rejects(advance(job, options), stop);
	}
	const job = input();
	job.start.packId = "story@1";
	job.start.brief.topic = "Nếu Trái Đất ngừng quay trong 5 giây";
	assert.equal(
		await advance(job, { search: async () => [], ask: assert.fail }),
		"INSUFFICIENT",
	);
});
test("V04: Earth as a size comparison cannot support a rotation claim", async () => {
	const seen = await sourcesFor(
		"Nếu Trái Đất ngừng quay trong 5 giây",
		async (url) => {
			if (url.hostname !== "science.nasa.gov")
				return new Response(null, { status: 503 });
			return Response.json(
				[
					[
						"Dwarf planet",
						"The dwarf planet has a rotation period of approximately four hours. Its width is only a fraction of the width of Earth.",
					],
					[
						"Earth rotation",
						"This study presents a summary of research activities in the field of Earth rotation and geodynamics in recent years.",
					],
					[
						"Opposite spin",
						"The direction of the winds is influenced by the Coriolis effect, in which Earth’s rotation deflects prevailing winds.",
					],
				].map(([title, content], i) => ({
					title: { rendered: title },
					content: { rendered: content },
					link: `https://science.nasa.gov/earth/test-${i}/`,
				})),
			);
		},
	);
	assert.deepEqual(
		seen.map((d) => d.title),
		["Opposite spin"],
	);
});

test("scene review repairs an unclear comparison even with correct evidence and a winning hook", async () => {
	const job = { ...input(), sources: await search(), draft: fixture() };
	const fix =
		"Nhìn qua lớp không khí mỏng trước lá, rồi nhìn lên khoảng trời xa hơn.";
	let reviews = 0;
	const ask = async (provider, p) => {
		if (provider === "codex") {
			assert.equal(p.feedback.issues[0].line, 2);
			assert.equal(p.feedback.issues[0].fix, fix);
			assert.match(p.feedback.sceneReview[0].example, /lá/);
			const draft = fixture();
			draft.observe[1].narration = fix;
			return draft;
		}
		const result = pass(p);
		assert.deepEqual(p.sceneRanges[0], { first: 1, last: 2 });
		assert.equal(p.schema.properties.flow.minItems, p.sceneRanges.length);
		if (!reviews++)
			Object.assign(result.flow[0], {
				line: 2,
				fix,
				example: "Chưa chỉ rõ cần nhìn chiếc lá hay bầu trời.",
			});
		else assert.equal(p.lines[1], fix);
		return result;
	};
	for (const state of ["REVISING", "REVIEWING", "SUCCEEDED"])
		assert.equal(await advance(job, { ask }), state);
	assert.equal(job.output.shots[1].narration, fix);
	assert.equal(reviews, 2);
});
test("V08 only sends the same correction once, preserving distinct fixes", async () => {
	const job = { ...input(), sources: await search(), draft: fixture() };
	const fix = "Đổi câu dẫn trước ví dụ chiếc cốc.";
	const ask = async (_, p) => {
		const r = pass(p);
		r.issues.push(
			{ kind: "SCRIPT", line: 2, fix },
			{ kind: "SCRIPT", line: 2, fix: "Giữ chiếc cốc ở bên trái khung hình." },
		);
		Object.assign(r.flow[0], { line: 2, fix: fix.replace("Đổi ", "Đổi  ") });
		return r;
	};
	assert.equal(await advance(job, { ask }), "REVISING");
	assert.equal(job.feedback.issues.length, 2);
	assert.equal(job.feedback.issues[0].fix, fix);
});
test("missing, duplicated, misplaced or unresolved scene checks retain a draft", async () => {
	for (const change of [
		(r) => r.flow.pop(),
		(r) => {
			r.flow[1].first = 1;
		},
		(r) => {
			r.flow[0].line = 3;
			r.flow[0].fix = "Không đúng cảnh.";
		},
		(r) => {
			r.flow[0].bridge = "";
		},
		(r) => {
			r.flow[0].line = 2;
			r.flow[0].fix = "Nêu rõ điều thay đổi trong ví dụ.";
		},
	]) {
		const job = {
			...input(),
			sources: await search(),
			draft: fixture(),
			round: 1,
		};
		const state = await advance(job, {
			ask: async (_, p) => {
				const r = pass(p);
				change(r);
				return r;
			},
		});
		assert.equal(state, "DRAFT");
		assert.equal(job.preview.review.reason, "SCRIPT");
		assert.equal(job.output, undefined);
	}
});
