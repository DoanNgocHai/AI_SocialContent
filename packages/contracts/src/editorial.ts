import { z } from "zod";
import { TopicOutput } from "./sequence.js";

// Internal draft contract. Reviewer identity, retrieval status and revision come
// from the runner, never from a model's self-assessment.
const text = z.string().trim().min(1);
const ids = z.array(text);
const stage = z.enum(["RESEARCH", "HOOK", "SCRIPT", "DIRECT"]);
const reviewTypes = ["FACT", "VIEWER", "VISUAL"] as const;
const unique = (xs: string[]) => new Set(xs).size === xs.length;

const draftSchema = z.strictObject({
	revision: z.int().positive(),
	author: text,
	researcher: text,
	director: text,
	revisionRounds: z.int().nonnegative(),
	questions: ids.min(1),
	sources: z.array(
		z.strictObject({
			id: text,
			url: z.url({ protocol: /^https?$/ }),
			locator: text,
			excerpt: text,
			opened: z.boolean(),
			origin: text,
		}),
	),
	claims: z
		.array(
			z.strictObject({
				id: text,
				statement: text,
				evidence: ids,
				disputed: z.boolean(),
			}),
		)
		.min(1),
	hooks: z
		.array(
			z.strictObject({
				id: text,
				angle: text,
				opening: text,
				frame: text,
				promise: text,
				claimIds: ids.min(1),
			}),
		)
		.min(3),
	selected: text,
	payoff: z.int().positive(),
	script: TopicOutput,
	beats: z.array(
		z.strictObject({ purpose: text, claimIds: ids, answers: ids }),
	),
	reviews: z.array(
		z.strictObject({
			kind: z.enum(reviewTypes),
			reviewer: text,
			revision: z.int().positive(),
			issues: z.array(
				z.strictObject({
					at: text,
					problem: text,
					fix: text,
					route: stage,
					blocking: z.boolean(),
				}),
			),
		}),
	),
});
export const EditorialBody = draftSchema.omit({
	sources: true,
	claims: true,
	questions: true,
	researcher: true,
	revision: true,
});
export const EditorialDraft = draftSchema.refine(
	(d) =>
		unique(d.questions) &&
		unique(d.sources.map((s) => s.id)) &&
		unique(d.claims.map((c) => c.id)) &&
		unique(d.hooks.map((h) => h.id)) &&
		d.beats.length === d.script.shots.length &&
		d.payoff > 1 &&
		d.payoff <= d.beats.length,
);
export type EditorialDraft = z.infer<typeof EditorialDraft>;

export function editorialDecision(
	input: unknown,
	links?: ReadonlyMap<string, readonly string[]>,
) {
	const draft = EditorialDraft.parse(input);
	const hook = draft.hooks.find((h) => h.id === draft.selected);
	const sources = new Map(draft.sources.map((s) => [s.id, s]));
	const claims = new Map(draft.claims.map((c) => [c.id, c]));
	const problems = new Map<string, Set<string>>();
	function block(route: z.infer<typeof stage>, reason: string) {
		const reasons = problems.get(route) ?? new Set<string>();
		reasons.add(reason);
		problems.set(route, reasons);
	}
	const used = new Set([
		...draft.beats.flatMap((b) => b.claimIds),
		...(hook?.claimIds ?? []),
	]);
	for (const id of used) {
		const claim = claims.get(id);
		if (!claim) {
			block("RESEARCH", "unknown:" + id);
			continue;
		}
		const evidence = claim.evidence.map((key) => sources.get(key));
		if (!evidence.length || evidence.some((s) => !s?.opened))
			block("RESEARCH", "unverified:" + id);
		if (
			claim.disputed &&
			(new Set(evidence.map((s) => s?.origin)).size < 2 ||
				new Set(evidence.map((s) => s?.url)).size < 2)
		)
			block("RESEARCH", "corroborate:" + id);
	}
	const first = draft.script.shots[0];
	const normalized = (s: string) =>
		s
			.toLowerCase()
			.replace(/[^\p{L}\p{N}]+/gu, " ")
			.trim();
	if (
		!unique(draft.hooks.map((h) => normalized(h.angle))) ||
		!unique(draft.hooks.map((h) => normalized(h.opening))) ||
		!hook ||
		hook.opening !== first.narration ||
		hook.frame !== first.visual
	)
		block("HOOK", "opening");
	if (
		hook &&
		!hook.claimIds.every((id) =>
			draft.beats[draft.payoff - 1].claimIds.includes(id),
		)
	)
		block("SCRIPT", "promise");
	for (const question of draft.questions)
		if (!draft.beats.some((b) => b.answers.includes(question)))
			block("SCRIPT", "missing:" + question);
	if (links) {
		for (const [i, beat] of draft.beats.entries()) {
			for (const q of beat.answers) {
				if (!beat.claimIds.some((id) => links.get(id)?.includes(q)))
					block("SCRIPT", `answer:${i + 1}:${q}`);
			}
		}
	}
	const pending: string[] = [];
	for (const kind of reviewTypes) {
		const current = draft.reviews.filter(
			(r) => r.kind === kind && r.revision === draft.revision,
		);
		const author = kind === "VISUAL" ? draft.director : draft.author;
		if (
			current.length !== 1 ||
			current[0].reviewer === author ||
			(kind === "FACT" && current[0].reviewer === draft.researcher)
		) {
			pending.push(kind);
			continue;
		}
		for (const issue of current[0].issues)
			if (issue.blocking) block(issue.route, issue.at + " · " + issue.problem);
	}
	const route = stage.options.find((s) => problems.has(s));
	if (route)
		return {
			next: draft.revisionRounds >= 2 ? "WAITING_REVIEW" : route,
			route,
			issues: Object.fromEntries([...problems].map(([k, v]) => [k, [...v]])),
		};
	if (pending.length) return { next: "REVIEW", pending };
	return { next: "READY_FOR_PREVIEW" };
}
