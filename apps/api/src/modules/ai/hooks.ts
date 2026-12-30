import { createHash, randomInt, randomUUID } from "node:crypto";
import { EditorialBody, HookSet, HookBallot, hookBrief } from "@ns/contracts";
import { evaluateResearchedDraft, inspectResearch } from "./research.js";

const key = (s: string) =>
	s
		.normalize("NFC")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

export function hookRound(
	research: Parameters<typeof inspectResearch>,
	input: unknown,
	writer: string,
) {
	const result = inspectResearch(...research);
	if (result.next !== "HOOK")
		return {
			next: result.next,
			issues: [...result.issues, ...result.pending],
		} as const;
	const { packet } = result;
	const set = HookSet.parse(input);
	const brief = hookBrief(packet.scope.topic);
	const issues: string[] = [];
	if (!key(writer)) throw Error("Missing writer");
	if (packet.questions[0].id !== set.questionId) issues.push("main-question");
	const claims = set.claimIds.map((id) =>
		packet.claims.find((c) => c.id === id),
	);
	if (
		claims.some((c) => !c) ||
		!claims.some((c) => c?.answers.includes(set.questionId))
	)
		issues.push("evidence");
	if (brief.whatIf && !set.scenario) issues.push("missing-scenario");
	if (set.scenario) {
		if (
			!packet.assumptions.includes(set.scenario.change) ||
			!packet.assumptions.includes(set.scenario.heldFixed)
		)
			return { next: "RESEARCH", issues: ["unreviewed-scenario"] } as const;
		if (key(set.scenario.change) === key(set.scenario.heldFixed))
			issues.push("no-change");
		if (set.takes.some((t) => !hookBrief(t.opening).whatIf))
			issues.push("unmarked-assumption");
		if (!hookBrief(set.payoff).whatIf) issues.push("unconditional-payoff");
	}
	for (const field of ["angle", "opening", "frame"] as const) {
		const seen = new Set(set.takes.map((t) => key(t[field])));
		if (seen.size !== set.takes.length || seen.has(""))
			issues.push(`duplicate-${field}`);
	}
	if (issues.length) return { next: "HOOK", issues } as const;
	const round = randomUUID();
	const rows = set.takes.map((t) => ({ ...t, card: randomUUID() }));
	for (let i = rows.length - 1; i > 0; i--) {
		const j = randomInt(i + 1);
		[rows[i], rows[j]] = [rows[j], rows[i]];
	}
	// Keep the author, source ids and preferred order out of the blind read.
	const cards = rows.map(({ card, opening, frame }) => ({
		card,
		opening,
		frame,
	}));
	function decide(reviewer: string, raw: unknown) {
		const ballot = HookBallot.parse(raw);
		const votes = new Map(ballot.votes.map((v) => [v.card, v]));
		if (
			!key(reviewer) ||
			key(reviewer) === key(writer) ||
			ballot.round !== round ||
			ballot.votes.length !== rows.length ||
			votes.size !== rows.length ||
			rows.some((r) => !votes.has(r.card))
		)
			return { next: "REVIEW" } as const;
		const ranked = rows
			.flatMap((t) => {
				const v = votes.get(t.card);
				if (!v?.factual || !v.honestFrame || !v.answerable) return [];
				return [
					{
						take: t,
						reason: v.reason,
						score: [v.clearMuted, v.clearAudio, v.naturalClue].filter(Boolean)
							.length,
					},
				];
			})
			.sort((a, b) => b.score - a.score);
		if (ranked.length < 3 || ranked[0].score === 0)
			return { next: "HOOK" } as const;
		if (ranked[1]?.score === ranked[0].score)
			return { next: "REVIEW" } as const;
		const winner = ranked[0];
		const decision = {
			next: "SCRIPT",
			digest: result.digest,
			selected: winner.take.card,
			reason: winner.reason,
			hooks: ranked.map(({ take }) => ({
				id: take.card,
				angle: take.angle,
				opening: take.opening,
				frame: take.frame,
				promise: set.promise,
				claimIds: set.claimIds,
			})),
			clue: winner.take.clue,
			payoff: set.payoff,
			scenario: set.scenario,
			questionId: set.questionId,
		} as const;
		return { ...decision, hookDigest: hookFingerprint(decision) } as const;
	}
	const checkAgainst = {
		promise: set.promise,
		payoff: set.payoff,
		scenario: set.scenario,
		claims,
		clues: rows.map(({ card, clue }) => ({ card, clue })),
	};
	return {
		next: "REVIEW",
		round,
		cards,
		checkAgainst: structuredClone(checkAgainst),
		decide,
	} as const;
}

function hookFingerprint(data: unknown) {
	return createHash("sha256")
		.update(JSON.stringify(["hook@1", data]))
		.digest("hex");
}

export function unchangedHook(selected: SelectedHook) {
	const { hookDigest, ...decision } = selected;
	return hookDigest === hookFingerprint(decision);
}

type Round = Extract<ReturnType<typeof hookRound>, { cards: unknown }>;
export type SelectedHook = Extract<
	ReturnType<Round["decide"]>,
	{ next: "SCRIPT" }
>;

export function evaluateHookScript(
	research: Parameters<typeof inspectResearch>,
	selected: SelectedHook,
	input: unknown,
) {
	const result = inspectResearch(...research);
	if (
		result.next !== "HOOK" ||
		result.digest !== selected.digest ||
		!research[3]
	)
		return { next: "RESEARCH" };
	if (!unchangedHook(selected)) return { next: "HOOK" };
	const draft = EditorialBody.omit({ hooks: true, selected: true }).parse(
		input,
	);
	const end = draft.payoff - 1;
	if (
		draft.script.shots[end]?.narration !== selected.payoff ||
		!draft.beats[end]?.answers.includes(selected.questionId)
	)
		return {
			next: draft.revisionRounds >= 2 ? "WAITING_REVIEW" : "SCRIPT",
			issues: { SCRIPT: ["hook-answer"] },
		};
	return evaluateResearchedDraft(
		research[0],
		research[1],
		research[2],
		research[3],
		{ ...draft, hooks: selected.hooks, selected: selected.selected },
	);
}
