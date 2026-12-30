import { createHash } from "node:crypto";
import {
	TopicOutput,
	FactCheck,
	ViewerCheck,
	ScriptCopy,
	ScriptRepair,
	scriptInstructions,
	type ScriptIssue,
} from "@ns/contracts";
import { prepareDirection, inspectVisual } from "./direction.js";
import { directionInstructions } from "@ns/contracts";
import { inspectResearch } from "./research.js";
import {
	evaluateHookScript,
	unchangedHook,
	type SelectedHook,
} from "./hooks.js";

type Research = Parameters<typeof inspectResearch>;
type Role = { id: string; run: (job: unknown) => Promise<unknown> };
type Team = {
	writer: Role;
	fact: Role;
	viewer: Role;
	sharedReviewer?: boolean;
};
type Round = {
	digest: string;
	round: number;
	copy: ScriptCopy;
	fact?: ReturnType<typeof FactCheck.parse>;
	viewer?: ReturnType<typeof ViewerCheck.parse>;
	edits?: ReturnType<typeof ScriptRepair.parse>["edits"];
};
const identity = (s: string) => s.normalize("NFC").toLowerCase().trim();
const digest = (data: unknown) =>
	createHash("sha256").update(JSON.stringify(data)).digest("hex");

async function ask(role: Role, job: unknown) {
	try {
		return await role.run(structuredClone(job));
	} catch {
		return undefined;
	}
}

// Local orchestration only. Adapters never choose their identity, role or revision.
export async function reviewScript(
	research: Research,
	selection: SelectedHook,
	team: Team,
) {
	const snapshot = structuredClone(research);
	const result = inspectResearch(...snapshot);
	if (result.next !== "HOOK" || result.digest !== selection.digest)
		return { next: "RESEARCH" } as const;
	const selected = structuredClone(selection);
	const hook = selected.hooks.find((h) => h.id === selected.selected);
	if (!hook || !unchangedHook(selected)) return { next: "HOOK" } as const;
	const { packet } = result;
	const roles = {
		writer: team.writer.id,
		fact: team.fact.id,
		viewer: team.viewer.id,
	};
	const people = Object.values(roles).map(identity);
	if (
		people.includes("") ||
		people[0] === people[1] ||
		people[0] === people[2] ||
		(people[1] === people[2] && !team.sharedReviewer) ||
		identity(roles.fact) === identity(packet.scope.researcher)
	)
		return { next: "REVIEW", reason: "independence" } as const;
	const { topic, audience, goal } = packet.scope;
	const brief = {
		topic,
		audience,
		goal,
		questions: packet.questions,
		claims: packet.claims,
		assumptions: packet.assumptions,
		misconception: packet.misconception,
		guidance: packet.guidance,
		opening: hook.opening,
		clue: selected.clue,
		promise: hook.promise,
		requiredClaims: hook.claimIds,
		mainQuestion: selected.questionId,
		payoff: selected.payoff,
		scenario: selected.scenario,
	};
	const history: Round[] = [];
	const draft = ScriptCopy.safeParse(
		await ask(team.writer, { instruction: scriptInstructions.writer, brief }),
	);
	if (!draft.success)
		return { next: "SCRIPT", reason: "invalid-copy", history } as const;
	const seed = digest(["script@1", result.digest, selected, roles]);
	let copy = draft.data;
	for (let round = 0; round <= 2; round++) {
		const hash = digest([seed, round, copy]);
		const record: Round = { digest: hash, round, copy };
		history.push(record);
		const end = copy[copy.length - 1];
		if (
			copy[0].narration !== hook.opening ||
			copy[1].narration !== selected.clue ||
			end.narration !== selected.payoff
		)
			return { next: "HOOK", history } as const;
		if (
			copy.some((row) =>
				row.claimIds.some((id) => !packet.claims.some((c) => c.id === id)),
			)
		)
			return { next: "RESEARCH", history } as const;
		if (
			!hook.claimIds.every((id) => end.claimIds.includes(id)) ||
			!end.answers.includes(selected.questionId) ||
			packet.questions.some(
				(q) => !copy.some((row) => row.answers.includes(q.id)),
			) ||
			copy.some((row) =>
				row.answers.some(
					(q) =>
						!packet.claims.some(
							(c) => row.claimIds.includes(c.id) && c.answers.includes(q),
						),
				),
			)
		)
			return { next: "SCRIPT", reason: "answer-links", history } as const;

		const [factRaw, viewerRaw] = await Promise.all([
			ask(team.fact, {
				instruction: scriptInstructions.fact,
				digest: hash,
				brief,
				sources: packet.sources,
				copy,
			}),
			ask(team.viewer, {
				instruction: scriptInstructions.viewer,
				digest: hash,
				narration: copy.map((x) => x.narration),
			}),
		]);
		const fact = FactCheck.safeParse(factRaw),
			viewer = ViewerCheck.safeParse(viewerRaw);
		if (
			!fact.success ||
			!viewer.success ||
			fact.data.digest !== hash ||
			viewer.data.digest !== hash
		)
			return {
				next: "REVIEW",
				reason: "stale-or-incomplete",
				history,
			} as const;
		record.fact = fact.data;
		record.viewer = viewer.data;
		const issues: ScriptIssue[] = [...fact.data.issues, ...viewer.data.issues];
		if (issues.some((i) => i.line > copy.length))
			return { next: "REVIEW", reason: "unknown-line", history } as const;
		const blocking = issues.filter((i) => i.blocking);
		if (!blocking.length) {
			const approved = structuredClone(copy);
			const revision = packet.scope.revision;
			const reviews = (
				[
					["FACT", roles.fact, fact.data.issues],
					["VIEWER", roles.viewer, viewer.data.issues],
				] as const
			).map(([kind, reviewer, notes]) => ({
				kind,
				reviewer,
				revision,
				issues: notes.map((i) => ({
					at: `line ${i.line}`,
					problem: i.problem,
					fix: i.fix,
					route: i.route,
					blocking: i.blocking,
				})),
			}));
			const author = roles.writer;
			function checkDirection(
				current: Research,
				director: string,
				input: unknown,
			) {
				const updated = inspectResearch(...current);
				if (updated.next !== "HOOK" || updated.digest !== result.digest)
					return { next: "RESEARCH" };
				const script = TopicOutput.parse(input);
				if (
					script.shots.length !== approved.length ||
					script.shots.some((s, i) => s.narration !== approved[i].narration)
				)
					return { next: "SCRIPT" };
				return evaluateHookScript(current, selected, {
					script,
					author,
					director,
					revisionRounds: round,
					payoff: approved.length,
					beats: approved.map(({ purpose, claimIds, answers }) => ({
						purpose,
						claimIds,
						answers,
					})),
					reviews,
				});
			}
			let latestPlan = 0;
			const storyboard = (
				current: Research,
				director: string,
				input: unknown,
				durations?: number[],
			) => {
				const now = inspectResearch(...current);
				if (now.next !== "HOOK" || now.digest !== result.digest)
					return { next: "RESEARCH" } as const;
				if (!identity(director))
					return { next: "DIRECT", issues: ["director"] } as const;
				const planNumber = ++latestPlan;
				const prepared = prepareDirection(
					approved,
					hook.frame,
					director,
					hash,
					!!selected.scenario,
					input,
					durations,
				);
				if (prepared.next !== "REVIEW") return prepared;
				const parsed = TopicOutput.safeParse(prepared.script);
				if (!parsed.success)
					return { next: "DIRECT", issues: ["scene-structure"] } as const;
				const guard = checkDirection(current, director, parsed.data);
				if (guard.next !== "REVIEW")
					return { next: guard.next, issues: ["script-check"] };
				const reviewVisual = (
					latest: Research,
					reviewer: string,
					report: unknown,
				) => {
					if (planNumber !== latestPlan)
						return {
							next: "REVIEW",
							pending: ["VISUAL"],
							reason: "superseded",
						} as const;
					const active = inspectResearch(...latest);
					if (active.next !== "HOOK" || active.digest !== result.digest)
						return { next: "RESEARCH" } as const;
					const issues = inspectVisual(
						prepared.digest,
						prepared.frames.length,
						director,
						reviewer,
						report,
					);
					if (!issues || identity(reviewer) === identity(author))
						return { next: "REVIEW", pending: ["VISUAL"] } as const;
					const decision = evaluateHookScript(latest, selected, {
						script: parsed.data,
						author,
						director,
						revisionRounds: round,
						payoff: approved.length,
						beats: approved.map(({ purpose, claimIds, answers }) => ({
							purpose,
							claimIds,
							answers,
						})),
						reviews: [
							...reviews,
							{ kind: "VISUAL", reviewer, revision, issues },
						],
					});
					if (decision.next !== "READY_FOR_PREVIEW")
						return { ...decision, findings: issues };
					return {
						next: "READY_FOR_PREVIEW",
						sequence: structuredClone(prepared.sequence),
						digest: prepared.digest,
					} as const;
				};
				return {
					next: "REVIEW" as const,
					digest: prepared.digest,
					frames: structuredClone(prepared.frames),
					series: structuredClone(prepared.sequence.series),
					instruction: directionInstructions.reviewer,
					sources: structuredClone(packet.sources),
					lines: structuredClone(approved),
					scenario: structuredClone(selected.scenario),
					claims: structuredClone(packet.claims),
					reviewVisual,
				};
			};
			return {
				next: "DIRECT",
				history,
				roles,
				copy,
				openingFrame: hook.frame,
				directionBrief: {
					instruction: directionInstructions.director,
					scenario: structuredClone(selected.scenario),
					lines: structuredClone(approved),
					opening: hook.frame,
				},
				digest: hash,
				revision,
				round,
				checkDirection,
				storyboard,
			} as const;
		}
		if (round === 2) return { next: "WAITING_REVIEW", history } as const;
		if (blocking.some((i) => i.route === "RESEARCH"))
			return { next: "RESEARCH", history } as const;
		if (
			blocking.some(
				(i) => i.route === "HOOK" || i.line <= 2 || i.line === copy.length,
			)
		)
			return { next: "HOOK", history } as const;
		const targets = new Set(blocking.map((i) => i.line));
		const repair = ScriptRepair.safeParse(
			await ask(team.writer, {
				instruction: scriptInstructions.repair,
				digest: hash,
				brief,
				copy,
				blocking,
			}),
		);
		if (
			!repair.success ||
			repair.data.digest !== hash ||
			repair.data.edits.length !== targets.size ||
			repair.data.edits.some(
				(e) =>
					!targets.delete(e.line) ||
					e.replacement.narration === copy[e.line - 1].narration,
			)
		)
			return {
				next: "WAITING_REVIEW",
				reason: "invalid-repair",
				history,
			} as const;
		record.edits = repair.data.edits;
		copy = copy.map(
			(row, i) =>
				repair.data.edits.find((e) => e.line === i + 1)?.replacement ?? row,
		);
	}
	throw Error("Unexpected review round");
}
